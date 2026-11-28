import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Audio,
  Sequence,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useRemotionEnvironment,
  useVideoConfig,
} from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny';
import {
  DEFAULT_TTS_VOICE,
  TTS_MOODS,
  TTS_VOICES,
  buildTtsManifestKey,
  normalizeTtsRequest,
  resolveEffectiveTtsProvider,
  type AutoVoiceMood,
  type TtsClientConfig,
} from './shared';

export { DEFAULT_TTS_VOICE, TTS_MOODS, TTS_VOICES, type AutoVoiceMood, type TtsClientConfig };

export interface AutoVoiceProps {
  /** Dialogue text to synthesize with Edge TTS / Gemini / ElevenLabs. */
  text: string;
  /** Edge TTS voice ShortName or alias ('id-ID-ArdiNeural', 'id-ID-GadisNeural', 'male', 'female'). */
  voice?: string;
  /** Optional horror/narrative mood preset ('sleepy' | 'tense' | 'panic' | 'whisper'). */
  mood?: AutoVoiceMood;
  /** Frame in the current composition/Sequence at which speech playback starts. Default: 0. */
  startFrom?: number;
  /**
   * Optional duration in frames for the wrapping Sequence.
   * If omitted the Sequence auto-sizes to the actual audio duration (adjusted for playbackRate),
   * guaranteeing audio never gets clipped before it finishes.
   */
  durationInFrames?: number;
  /** Remotion <Audio> playback volume (0 to 1, or per-frame callback). Default: 1. */
  volume?: number | ((frame: number) => number);
  /**
   * Remotion <Audio> playbackRate multiplier. Default: 1.0.
   * Values > 1 speed the speech up; values < 1 slow it down.
   * The effective spoken duration = rawAudioDuration / playbackRate.
   */
  playbackRate?: number;
  /** Edge TTS prosody speaking rate (e.g. '+10%', '-15%', 'medium'). Overrides mood rate if set. */
  rate?: string | number;
  /** Edge TTS prosody pitch (e.g. '+5Hz', '-2st', 'default'). Overrides mood pitch if set. */
  pitch?: string;
  /** Edge TTS prosody volume (e.g. '+10%', 'loud'). */
  ttsVolume?: string | number;
  /** Optional audio trim offset in frames (passed to Remotion <Audio trimBefore>). */
  trimBefore?: number;
  /** Mute audio output without disabling synthesis. */
  muted?: boolean;
  /**
   * Called once the generated audio file has been loaded and its true duration is known.
   * `durationInSeconds` is the effective duration accounting for `playbackRate`,
   * i.e. rawDuration / playbackRate.
   * Use this to compute the exact `durationInFrames` for your Composition:
   *   durationInFrames = Math.ceil(durationInSeconds * fps)
   */
  onDurationLoaded?: (durationInSeconds: number) => void;
}

export interface UseAutoVoiceOptions {
  text: string;
  voice?: string;
  mood?: AutoVoiceMood;
  playbackRate?: number;
  rate?: string | number;
  pitch?: string;
  ttsVolume?: string | number;
  onDurationLoaded?: (durationInSeconds: number) => void;
}

export interface UseAutoVoiceResult {
  src: string | null;
  isLoading: boolean;
  error: string | null;
  /** Raw audio duration in seconds (before playbackRate), null while loading. */
  durationInSeconds: number | null;
  /** Effective spoken duration in seconds (raw / playbackRate), null while loading. */
  effectiveDurationInSeconds: number | null;
  /** Recommended frames covering the full effective audio duration (+1 safety frame), null while loading. */
  durationInFrames: number | null;
}

export interface AutoVoiceLineInput {
  text: string;
  voice?: string;
  mood?: AutoVoiceMood;
  playbackRate?: number;
  rate?: string | number;
  pitch?: string;
  ttsVolume?: string | number;
  volume?: number;
  /** Optional extra pause in seconds after this line finishes before the next line begins. */
  pauseAfterSeconds?: number;
}

export interface AutoVoiceTimelineItem extends AutoVoiceLineInput {
  index: number;
  src: string | null;
  playbackRate: number;
  volume: number;
  rawDurationInSeconds: number | null;
  durationInSeconds: number;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
  isReady: boolean;
  error: string | null;
}

export interface UseAutoVoiceTimelineOptions {
  /** Optional voice override applied to all lines (defaults to each line's voice or panel selection). */
  voice?: string;
  /** Frame where the first line begins. Default: 0. */
  startFrom?: number;
  /** Gap in seconds between consecutive lines. Default: 0.2. */
  gapInSeconds?: number;
  /** Extra tail padding in seconds after the final line. Default: 0.35. */
  tailInSeconds?: number;
  /** Estimated seconds per character while audio is still generating in preview. Default: 0.075. */
  fallbackSecondsPerChar?: number;
}

export interface UseAutoVoiceTimelineResult {
  items: AutoVoiceTimelineItem[];
  activeLineIndex: number;
  activeLine: AutoVoiceTimelineItem | null;
  /** Current line during speech, or the most recently spoken line during brief pauses. */
  displayLine: AutoVoiceTimelineItem | null;
  isSpeaking: boolean;
  totalDurationInFrames: number;
  totalDurationInSeconds: number;
  isReady: boolean;
}

interface WorkbenchTtsWindow extends Window {
  __WORKBENCH_TTS_MANIFEST__?: Record<string, string>;
  __WORKBENCH_TTS_DURATIONS__?: Record<string, number>;
  __WORKBENCH_API_ORIGIN__?: string;
  __WORKBENCH_TTS_CONFIG__?: TtsClientConfig;
}

interface TtsApiResponse {
  ok: boolean;
  url?: string;
  staticPath?: string;
  durationInSeconds?: number;
  message?: string;
}

const resolvedUrlCache = new Map<string, string>();
const manifestDurationCache = new Map<string, number>();
const inflightRequests = new Map<string, Promise<string>>();
let activeTtsConfig: TtsClientConfig = {};
const ttsConfigListeners = new Set<() => void>();

// Tracks active <AutoVoice> / timeline required end frames so Workbench can auto-sync composition duration.
const activeTrackEndFrames = new Map<string, number>();
const ttsRequiredFramesListeners = new Set<() => void>();
let cachedRequiredFrames: number | null = null;

function recomputeRequiredFrames(): void {
  let maxEnd = 0;
  for (const endFrame of activeTrackEndFrames.values()) {
    if (Number.isFinite(endFrame) && endFrame > maxEnd) {
      maxEnd = endFrame;
    }
  }
  const next = maxEnd > 0 ? Math.ceil(maxEnd) : null;
  if (next !== cachedRequiredFrames) {
    cachedRequiredFrames = next;
    for (const listener of ttsRequiredFramesListeners) {
      listener();
    }
  }
}

function setTrackRequiredEndFrame(trackId: string, endFrame: number | null): void {
  if (endFrame === null || !Number.isFinite(endFrame) || endFrame <= 0) {
    if (activeTrackEndFrames.delete(trackId)) {
      recomputeRequiredFrames();
    }
    return;
  }
  if (activeTrackEndFrames.get(trackId) !== endFrame) {
    activeTrackEndFrames.set(trackId, endFrame);
    recomputeRequiredFrames();
  }
}

export function getTtsRequiredFrames(): number | null {
  return cachedRequiredFrames;
}

export function subscribeTtsRequiredFrames(listener: () => void): () => void {
  ttsRequiredFramesListeners.add(listener);
  return () => {
    ttsRequiredFramesListeners.delete(listener);
  };
}

function getTtsWindow(): WorkbenchTtsWindow | undefined {
  return typeof window !== 'undefined' ? (window as WorkbenchTtsWindow) : undefined;
}

export function setTtsClientConfig(config: TtsClientConfig): void {
  activeTtsConfig = { ...config };
  const win = getTtsWindow();
  if (win) {
    win.__WORKBENCH_TTS_CONFIG__ = activeTtsConfig;
  }
  for (const listener of ttsConfigListeners) {
    listener();
  }
}

function getTtsClientConfigSnapshot(): TtsClientConfig {
  return getTtsWindow()?.__WORKBENCH_TTS_CONFIG__ ?? activeTtsConfig;
}

function subscribeTtsClientConfig(listener: () => void): () => void {
  ttsConfigListeners.add(listener);
  return () => {
    ttsConfigListeners.delete(listener);
  };
}

export function getTtsClientConfig(): TtsClientConfig {
  return getTtsClientConfigSnapshot();
}

export function useTtsClientConfig(): TtsClientConfig {
  return useSyncExternalStore(
    subscribeTtsClientConfig,
    getTtsClientConfigSnapshot,
    getTtsClientConfigSnapshot
  );
}

function getManifestStaticPath(key: string): string | undefined {
  return getTtsWindow()?.__WORKBENCH_TTS_MANIFEST__?.[key];
}

function getManifestDuration(key: string): number | undefined {
  const fromWindow = getTtsWindow()?.__WORKBENCH_TTS_DURATIONS__?.[key];
  if (typeof fromWindow === 'number' && Number.isFinite(fromWindow) && fromWindow > 0) {
    return fromWindow;
  }
  return manifestDurationCache.get(key);
}

function getApiBaseOrigin(): string {
  return getTtsWindow()?.__WORKBENCH_API_ORIGIN__ ?? '';
}

function normalizePositiveRate(rate?: number): number {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 1.0;
}

/**
 * Cache of already-probed audio durations so we don't re-probe on every render.
 * Key = resolved audio URL, value = raw duration in seconds.
 */
const audioDurationCache = new Map<string, number>();
const inflightDurations = new Map<string, Promise<number>>();

export function seedTtsCache(
  input:
    | Array<{ key: string; url: string; durationInSeconds?: number }>
    | Record<string, string>
    | {
        manifest?: Record<string, string>;
        durations?: Record<string, number>;
        items?: Array<{ key: string; url: string; durationInSeconds?: number }>;
      }
): void {
  if (Array.isArray(input)) {
    for (const item of input) {
      if (item?.key && item?.url) {
        resolvedUrlCache.set(item.key, item.url);
        if (
          typeof item.durationInSeconds === 'number' &&
          Number.isFinite(item.durationInSeconds) &&
          item.durationInSeconds > 0
        ) {
          audioDurationCache.set(item.url, item.durationInSeconds);
          manifestDurationCache.set(item.key, item.durationInSeconds);
        }
      }
    }
    return;
  }

  if (
    input &&
    typeof input === 'object' &&
    ('manifest' in input || 'durations' in input || 'items' in input)
  ) {
    const bundle = input as {
      manifest?: Record<string, string>;
      durations?: Record<string, number>;
      items?: Array<{ key: string; url: string; durationInSeconds?: number }>;
    };
    if (bundle.durations) {
      for (const [key, dur] of Object.entries(bundle.durations)) {
        if (key && typeof dur === 'number' && Number.isFinite(dur) && dur > 0) {
          manifestDurationCache.set(key, dur);
        }
      }
    }
    if (bundle.manifest) {
      for (const [key, staticPath] of Object.entries(bundle.manifest)) {
        if (key && staticPath) {
          const url = `/${staticPath.replace(/^\/+/, '')}`;
          resolvedUrlCache.set(key, url);
          const dur = manifestDurationCache.get(key);
          if (dur !== undefined) {
            audioDurationCache.set(url, dur);
          }
        }
      }
    }
    if (Array.isArray(bundle.items)) {
      seedTtsCache(bundle.items);
    }
    return;
  }

  for (const [key, staticPath] of Object.entries(input as Record<string, string>)) {
    if (key && staticPath) {
      resolvedUrlCache.set(key, `/${staticPath.replace(/^\/+/, '')}`);
    }
  }
}

async function fetchOrReuseTts(
  key: string,
  payload: ReturnType<typeof normalizeTtsRequest>,
  ttsConfig: TtsClientConfig,
  rawVoice: string | undefined,
  isRendering: boolean
): Promise<string> {
  const existing = resolvedUrlCache.get(key);
  if (existing) {
    return existing;
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    return inflight;
  }

  const origin = getApiBaseOrigin();
  const promise = (async () => {
    const res = await fetch(`${origin}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: payload.text,
        voice: rawVoice ?? payload.voice,
        mood: payload.mood,
        rate: payload.rate,
        pitch: payload.pitch,
        volume: payload.ttsVolume,
        provider: ttsConfig.provider,
        apiKey: ttsConfig.apiKey,
        providerVoice: ttsConfig.voice,
      }),
    });

    const data = (await res.json()) as TtsApiResponse;
    if (!res.ok || !data.ok || !data.url) {
      throw new Error(data.message || `TTS synthesis failed (HTTP ${res.status})`);
    }

    const finalUrl = isRendering && origin ? `${origin}${data.url}` : data.url;
    resolvedUrlCache.set(key, finalUrl);
    if (
      typeof data.durationInSeconds === 'number' &&
      Number.isFinite(data.durationInSeconds) &&
      data.durationInSeconds > 0
    ) {
      audioDurationCache.set(finalUrl, data.durationInSeconds);
      manifestDurationCache.set(key, data.durationInSeconds);
    }
    return finalUrl;
  })();

  inflightRequests.set(key, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(key);
  }
}

async function probeAudioDurationWithMediabunny(src: string): Promise<number> {
  let input: Input | null = null;
  try {
    input = new Input({
      formats: ALL_FORMATS,
      source: new UrlSource(src),
    });
    const dur = await input.computeDuration();
    if (!Number.isFinite(dur) || dur <= 0) {
      throw new Error(`Invalid audio duration (${dur}) for ${src}`);
    }
    return dur;
  } finally {
    input?.dispose();
  }
}

async function probeAudioDuration(src: string, manifestKey?: string): Promise<number> {
  const cached = audioDurationCache.get(src);
  if (cached !== undefined) return cached;

  if (manifestKey) {
    const fromManifest = getManifestDuration(manifestKey);
    if (fromManifest !== undefined) {
      audioDurationCache.set(src, fromManifest);
      return fromManifest;
    }
  }

  const inflight = inflightDurations.get(src);
  if (inflight) return inflight;

  const promise = (async () => {
    let dur: number | null = null;
    try {
      const probed = await getAudioDurationInSeconds(src);
      if (Number.isFinite(probed) && probed > 0) {
        dur = probed;
      }
    } catch {
      // Fallback below using Mediabunny metadata parser
    }

    if (dur === null) {
      dur = await probeAudioDurationWithMediabunny(src);
    }

    audioDurationCache.set(src, dur);
    if (manifestKey) {
      manifestDurationCache.set(manifestKey, dur);
    }
    return dur;
  })();

  inflightDurations.set(src, promise);
  try {
    return await promise;
  } finally {
    inflightDurations.delete(src);
  }
}

export function useAutoVoice(options: UseAutoVoiceOptions): UseAutoVoiceResult {
  const { isRendering } = useRemotionEnvironment();
  const { fps } = useVideoConfig();
  const ttsConfig = useSyncExternalStore(
    subscribeTtsClientConfig,
    getTtsClientConfigSnapshot,
    getTtsClientConfigSnapshot
  );

  const effectiveProvider = useMemo(
    () => resolveEffectiveTtsProvider(ttsConfig),
    [ttsConfig]
  );

  const normalized = useMemo(
    () =>
      normalizeTtsRequest({
        text: options.text ?? '',
        voice: options.voice,
        provider: effectiveProvider,
        preferredVoice: ttsConfig.voice,
        mood: options.mood,
        rate: options.rate,
        pitch: options.pitch,
        ttsVolume: options.ttsVolume,
      }),
    [
      options.text,
      options.voice,
      effectiveProvider,
      ttsConfig.voice,
      options.mood,
      options.rate,
      options.pitch,
      options.ttsVolume,
    ]
  );

  const manifestKey = useMemo(() => buildTtsManifestKey(normalized), [normalized]);

  const syncSrc = useMemo(() => {
    if (!normalized.text) return null;
    const manifestStaticPath = getManifestStaticPath(manifestKey);
    if (manifestStaticPath) {
      return staticFile(manifestStaticPath);
    }
    return resolvedUrlCache.get(manifestKey) ?? null;
  }, [manifestKey, normalized.text]);

  const [asyncState, setAsyncState] = useState<{
    key: string;
    src: string | null;
    error: string | null;
  }>({
    key: manifestKey,
    src: syncSrc,
    error: null,
  });

  const [probedDuration, setProbedDuration] = useState<{
    src: string;
    duration: number;
  } | null>(null);

  useEffect(() => {
    if (!normalized.text || syncSrc) {
      return;
    }

    let cancelled = false;
    let handleReleased = false;
    const handle = isRendering
      ? delayRender(`AutoVoice TTS: ${normalized.text.slice(0, 32)}`)
      : null;

    const releaseHandle = (err?: unknown) => {
      if (handle === null || handleReleased) return;
      handleReleased = true;
      if (err !== undefined) {
        cancelRender(err instanceof Error ? err : new Error(String(err)));
      } else {
        continueRender(handle);
      }
    };

    fetchOrReuseTts(manifestKey, normalized, ttsConfig, options.voice, isRendering)
      .then((url) => {
        if (!cancelled) {
          setAsyncState({ key: manifestKey, src: url, error: null });
        }
        releaseHandle();
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        if (!cancelled) {
          setAsyncState({ key: manifestKey, src: null, error: message });
        }
        releaseHandle(err);
      });

    return () => {
      cancelled = true;
      releaseHandle();
    };
  }, [manifestKey, normalized, syncSrc, isRendering, ttsConfig, options.voice]);

  const resolvedSrc = !normalized.text
    ? null
    : (syncSrc ?? (asyncState.key === manifestKey ? asyncState.src : null));

  const syncDuration = useMemo(() => {
    if (!resolvedSrc) return null;
    const fromUrlCache = audioDurationCache.get(resolvedSrc);
    if (fromUrlCache !== undefined) return fromUrlCache;
    const fromManifest = getManifestDuration(manifestKey);
    if (fromManifest !== undefined) {
      audioDurationCache.set(resolvedSrc, fromManifest);
      return fromManifest;
    }
    return null;
  }, [resolvedSrc, manifestKey]);

  useEffect(() => {
    if (!resolvedSrc || syncDuration !== null) {
      return;
    }

    let cancelled = false;
    let handleReleased = false;
    const handle = isRendering
      ? delayRender(`AutoVoice duration probe: ${resolvedSrc.slice(-40)}`)
      : null;

    const releaseHandle = (err?: unknown) => {
      if (handle === null || handleReleased) return;
      handleReleased = true;
      if (err !== undefined) {
        cancelRender(err instanceof Error ? err : new Error(String(err)));
      } else {
        continueRender(handle);
      }
    };

    probeAudioDuration(resolvedSrc, manifestKey)
      .then((dur) => {
        if (!cancelled) {
          setProbedDuration({ src: resolvedSrc, duration: dur });
        }
        releaseHandle();
      })
      .catch((probeErr) => {
        if (!cancelled) {
          console.warn(`[AutoVoice] Could not probe audio duration: ${probeErr}`);
          setProbedDuration(null);
        }
        if (isRendering) {
          releaseHandle(probeErr);
        } else {
          releaseHandle();
        }
      });

    return () => {
      cancelled = true;
      releaseHandle();
    };
  }, [resolvedSrc, syncDuration, manifestKey, isRendering]);

  const rawDurationSec = !resolvedSrc
    ? null
    : (syncDuration ?? (probedDuration?.src === resolvedSrc ? probedDuration.duration : null));

  const effectiveRate = normalizePositiveRate(options.playbackRate);
  const effectiveDurationInSeconds = rawDurationSec !== null ? rawDurationSec / effectiveRate : null;
  const durationInFrames =
    effectiveDurationInSeconds !== null ? Math.ceil(effectiveDurationInSeconds * fps) + 1 : null;

  const onDurationLoadedRef = useRef(options.onDurationLoaded);
  onDurationLoadedRef.current = options.onDurationLoaded;
  const prevReportedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!resolvedSrc || effectiveDurationInSeconds === null) return;
    const reportKey = `${resolvedSrc}|${effectiveRate}|${effectiveDurationInSeconds}`;
    if (prevReportedKeyRef.current !== reportKey) {
      prevReportedKeyRef.current = reportKey;
      onDurationLoadedRef.current?.(effectiveDurationInSeconds);
    }
  }, [resolvedSrc, effectiveRate, effectiveDurationInSeconds]);

  if (!normalized.text) {
    return {
      src: null,
      isLoading: false,
      error: null,
      durationInSeconds: null,
      effectiveDurationInSeconds: null,
      durationInFrames: null,
    };
  }

  if (syncSrc) {
    return {
      src: syncSrc,
      isLoading: false,
      error: null,
      durationInSeconds: rawDurationSec,
      effectiveDurationInSeconds,
      durationInFrames,
    };
  }

  const isCurrentKey = asyncState.key === manifestKey;
  return {
    src: isCurrentKey ? asyncState.src : null,
    isLoading: isCurrentKey ? asyncState.src === null && asyncState.error === null : true,
    error: isCurrentKey ? asyncState.error : null,
    durationInSeconds: isCurrentKey ? rawDurationSec : null,
    effectiveDurationInSeconds: isCurrentKey ? effectiveDurationInSeconds : null,
    durationInFrames: isCurrentKey ? durationInFrames : null,
  };
}

export const AutoVoice: React.FC<AutoVoiceProps> = ({
  text,
  voice = DEFAULT_TTS_VOICE,
  mood,
  startFrom = 0,
  durationInFrames: durationInFramesProp,
  volume = 1,
  playbackRate = 1.0,
  rate,
  pitch,
  ttsVolume,
  trimBefore,
  muted,
  onDurationLoaded,
}) => {
  const trackId = useId();
  const { fps } = useVideoConfig();
  const effectiveRate = normalizePositiveRate(playbackRate);

  const { src, error, durationInSeconds: rawDurationSec } = useAutoVoice({
    text,
    voice,
    mood,
    playbackRate: effectiveRate,
    rate,
    pitch,
    ttsVolume,
    onDurationLoaded,
  });

  const safeFrom = Number.isFinite(startFrom) ? Math.max(0, Math.round(startFrom)) : 0;
  const trimFrames =
    typeof trimBefore === 'number' && Number.isFinite(trimBefore) && trimBefore > 0
      ? Math.floor(trimBefore)
      : 0;

  // Auto-size the wrapping Sequence to the full spoken duration (adjusted for playbackRate)
  // unless caller explicitly provided durationInFrames, preventing premature clipping.
  let sequenceDuration = durationInFramesProp;
  if (sequenceDuration === undefined && rawDurationSec !== null) {
    const spokenSec = rawDurationSec / effectiveRate;
    sequenceDuration = Math.max(1, Math.ceil(spokenSec * fps) - trimFrames + 1);
  }

  useEffect(() => {
    if (error || !src || rawDurationSec === null) {
      setTrackRequiredEndFrame(trackId, null);
      return;
    }
    const spokenSec = rawDurationSec / effectiveRate;
    const neededFrames =
      durationInFramesProp !== undefined
        ? Math.max(1, Math.round(durationInFramesProp))
        : Math.max(1, Math.ceil(spokenSec * fps) - trimFrames + 1);
    setTrackRequiredEndFrame(trackId, safeFrom + neededFrames);
  }, [trackId, error, src, rawDurationSec, effectiveRate, durationInFramesProp, fps, trimFrames, safeFrom]);

  useEffect(() => {
    return () => {
      setTrackRequiredEndFrame(trackId, null);
    };
  }, [trackId]);

  if (error) {
    console.warn(`[AutoVoice] Failed to synthesize "${text.slice(0, 40)}": ${error}`);
    return null;
  }

  if (!src) {
    return null;
  }

  const audioNode = (
    <Audio
      key={src}
      src={src}
      volume={volume}
      playbackRate={effectiveRate}
      trimBefore={trimBefore}
      muted={muted}
    />
  );

  if (safeFrom === 0 && sequenceDuration === undefined) {
    return audioNode;
  }

  return (
    <Sequence
      from={safeFrom}
      durationInFrames={sequenceDuration}
      layout="none"
      name={`TTS: ${text.trim().slice(0, 28)}`}
    >
      {audioNode}
    </Sequence>
  );
};

interface ResolvedLineEntry {
  src: string | null;
  rawDuration: number | null;
  error: string | null;
}

/**
 * Synchronizes a sequence of spoken dialogue/narration lines so subtitles,
 * audio start frames, and total composition duration always stay aligned
 * with zero overlapping speech or clipped audio.
 */
export function useAutoVoiceTimeline(
  lines: AutoVoiceLineInput[],
  options: UseAutoVoiceTimelineOptions = {}
): UseAutoVoiceTimelineResult {
  const timelineId = useId();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isRendering } = useRemotionEnvironment();
  const ttsConfig = useSyncExternalStore(
    subscribeTtsClientConfig,
    getTtsClientConfigSnapshot,
    getTtsClientConfigSnapshot
  );
  const effectiveProvider = useMemo(
    () => resolveEffectiveTtsProvider(ttsConfig),
    [ttsConfig]
  );

  const startFrom = Number.isFinite(options.startFrom) ? Math.max(0, Math.round(options.startFrom!)) : 0;
  const gapInSeconds =
    typeof options.gapInSeconds === 'number' && Number.isFinite(options.gapInSeconds) && options.gapInSeconds >= 0
      ? options.gapInSeconds
      : 0.2;
  const tailInSeconds =
    typeof options.tailInSeconds === 'number' && Number.isFinite(options.tailInSeconds) && options.tailInSeconds >= 0
      ? options.tailInSeconds
      : 0.35;
  const fallbackSecPerChar =
    typeof options.fallbackSecondsPerChar === 'number' &&
    Number.isFinite(options.fallbackSecondsPerChar) &&
    options.fallbackSecondsPerChar > 0
      ? options.fallbackSecondsPerChar
      : 0.075;

  const preparedLines = useMemo(() => {
    return lines.map((line) => {
      const selectedVoice =
        typeof options.voice === 'string' && options.voice.trim() ? options.voice : line.voice;
      const normalized = normalizeTtsRequest({
        text: line.text ?? '',
        voice: selectedVoice,
        provider: effectiveProvider,
        preferredVoice: ttsConfig.voice,
        mood: line.mood,
        rate: line.rate,
        pitch: line.pitch,
        ttsVolume: line.ttsVolume,
      });
      const manifestKey = buildTtsManifestKey(normalized);
      const manifestStaticPath = normalized.text ? getManifestStaticPath(manifestKey) : undefined;
      const syncSrc = !normalized.text
        ? null
        : manifestStaticPath
          ? staticFile(manifestStaticPath)
          : (resolvedUrlCache.get(manifestKey) ?? null);
      const syncDuration = syncSrc
        ? (audioDurationCache.get(syncSrc) ?? getManifestDuration(manifestKey) ?? null)
        : (getManifestDuration(manifestKey) ?? null);
      if (syncSrc && syncDuration !== null) {
        audioDurationCache.set(syncSrc, syncDuration);
      }
      return {
        input: { ...line, voice: selectedVoice },
        normalized,
        manifestKey,
        syncSrc,
        syncDuration,
      };
    });
  }, [lines, options.voice, effectiveProvider, ttsConfig.voice]);

  const batchSignature = useMemo(
    () => preparedLines.map((l) => l.manifestKey).join('|'),
    [preparedLines]
  );

  const [resolvedMap, setResolvedMap] = useState<{
    signature: string;
    entries: Record<string, ResolvedLineEntry>;
  }>({
    signature: batchSignature,
    entries: {},
  });

  const missingCount = useMemo(
    () =>
      preparedLines.filter(
        (l) => l.normalized.text && (!l.syncSrc || l.syncDuration === null)
      ).length,
    [preparedLines]
  );

  useEffect(() => {
    if (missingCount === 0) {
      return;
    }

    let cancelled = false;
    let handleReleased = false;
    const handle = isRendering
      ? delayRender(`AutoVoiceTimeline (${preparedLines.length} lines)`)
      : null;

    const releaseHandle = (err?: unknown) => {
      if (handle === null || handleReleased) return;
      handleReleased = true;
      if (err !== undefined) {
        cancelRender(err instanceof Error ? err : new Error(String(err)));
      } else {
        continueRender(handle);
      }
    };

    (async () => {
      const nextEntries: Record<string, ResolvedLineEntry> = {};
      await Promise.all(
        preparedLines.map(async (line) => {
          if (!line.normalized.text) return;
          try {
            const src =
              line.syncSrc ??
              (await fetchOrReuseTts(
                line.manifestKey,
                line.normalized,
                ttsConfig,
                line.input.voice,
                isRendering
              ));
            const rawDuration =
              line.syncDuration ?? (await probeAudioDuration(src, line.manifestKey));
            nextEntries[line.manifestKey] = {
              src,
              rawDuration,
              error: null,
            };
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            nextEntries[line.manifestKey] = {
              src: line.syncSrc,
              rawDuration: line.syncDuration,
              error: message,
            };
            if (isRendering) {
              throw err;
            }
          }
        })
      );
      if (!cancelled) {
        setResolvedMap({ signature: batchSignature, entries: nextEntries });
      }
      releaseHandle();
    })().catch((err: unknown) => {
      releaseHandle(err);
    });

    return () => {
      cancelled = true;
      releaseHandle();
    };
  }, [missingCount, preparedLines, batchSignature, ttsConfig, isRendering]);

  const timeline = useMemo(() => {
    const entries = resolvedMap.signature === batchSignature ? resolvedMap.entries : {};
    const gapFrames = Math.max(0, Math.round(gapInSeconds * fps));
    const tailFrames = Math.max(0, Math.round(tailInSeconds * fps));

    let cursorFrame = startFrom;
    let allReady = true;
    const items: AutoVoiceTimelineItem[] = [];

    for (let i = 0; i < preparedLines.length; i++) {
      const line = preparedLines[i];
      const asyncEntry = entries[line.manifestKey];
      const src = line.syncSrc ?? asyncEntry?.src ?? null;
      const rawDuration = line.syncDuration ?? asyncEntry?.rawDuration ?? null;
      const error = asyncEntry?.error ?? null;
      const playbackRate = normalizePositiveRate(line.input.playbackRate);
      const volume =
        typeof line.input.volume === 'number' && Number.isFinite(line.input.volume)
          ? line.input.volume
          : 1;

      const isReady = Boolean(src && rawDuration !== null) || !line.normalized.text;
      if (!isReady) {
        allReady = false;
      }

      const estimatedRaw = Math.max(1.0, line.normalized.text.length * fallbackSecPerChar);
      const effectiveDuration = (rawDuration ?? estimatedRaw) / playbackRate;
      const durationInFrames = Math.max(1, Math.ceil(effectiveDuration * fps) + 1);
      const itemStart = cursorFrame;
      const itemEnd = itemStart + durationInFrames;
      const pauseFrames =
        typeof line.input.pauseAfterSeconds === 'number' &&
        Number.isFinite(line.input.pauseAfterSeconds) &&
        line.input.pauseAfterSeconds > 0
          ? Math.round(line.input.pauseAfterSeconds * fps)
          : 0;

      const hasSpecificPreferredVoice =
        typeof ttsConfig.voice === 'string' &&
        ttsConfig.voice.trim().length > 0 &&
        ttsConfig.voice.trim().toLowerCase() !== 'auto';

      items.push({
        ...line.input,
        voice: hasSpecificPreferredVoice ? line.normalized.voice : line.input.voice,
        index: i,
        src,
        playbackRate,
        volume,
        rawDurationInSeconds: rawDuration,
        durationInSeconds: effectiveDuration,
        startFrame: itemStart,
        durationInFrames,
        endFrame: itemEnd,
        isReady,
        error,
      });

      cursorFrame = itemEnd + pauseFrames + (i < preparedLines.length - 1 ? gapFrames : 0);
    }

    const totalDurationInFrames =
      items.length > 0 ? Math.max(1, cursorFrame + tailFrames) : Math.max(1, startFrom + tailFrames);

    return {
      items,
      totalDurationInFrames,
      totalDurationInSeconds: totalDurationInFrames / fps,
      isReady: allReady,
    };
  }, [
    resolvedMap,
    batchSignature,
    preparedLines,
    startFrom,
    gapInSeconds,
    tailInSeconds,
    fallbackSecPerChar,
    fps,
  ]);

  useEffect(() => {
    if (timeline.items.length === 0 || !timeline.isReady) {
      setTrackRequiredEndFrame(timelineId, null);
      return;
    }
    setTrackRequiredEndFrame(timelineId, timeline.totalDurationInFrames);
  }, [timelineId, timeline.items.length, timeline.isReady, timeline.totalDurationInFrames]);

  useEffect(() => {
    return () => {
      setTrackRequiredEndFrame(timelineId, null);
    };
  }, [timelineId]);

  const activeLineIndex = timeline.items.findIndex(
    (item) => frame >= item.startFrame && frame < item.endFrame
  );
  const activeLine = activeLineIndex >= 0 ? timeline.items[activeLineIndex] : null;

  let displayLine: AutoVoiceTimelineItem | null = activeLine;
  if (!displayLine && timeline.items.length > 0) {
    for (let i = timeline.items.length - 1; i >= 0; i--) {
      if (frame >= timeline.items[i].startFrame) {
        displayLine = timeline.items[i];
        break;
      }
    }
    if (!displayLine) {
      displayLine = timeline.items[0];
    }
  }

  return {
    items: timeline.items,
    activeLineIndex,
    activeLine,
    displayLine,
    isSpeaking: activeLineIndex !== -1,
    totalDurationInFrames: timeline.totalDurationInFrames,
    totalDurationInSeconds: timeline.totalDurationInSeconds,
    isReady: timeline.isReady,
  };
}

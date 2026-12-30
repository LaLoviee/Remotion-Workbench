import React, { useContext, useEffect, useId, useMemo, useRef } from 'react';
import { Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { useStore } from '../lib/store';
import { assetUrls, audioStore, registerCue, registerTotal } from '../audio/audioStore';
import { clipLength, lineKey } from '../audio/types';
import { RootFrameContext } from '../runtime/rootFrame';

/**
 * API yang sama dengan AutoVoice versi lama, tetapi suaranya berasal dari file VO yang diupload
 * di panel audio (dicocokkan lewat teks dialog). Selama belum ada file, dialog memakai durasi
 * perkiraan dan tidak berbunyi, jadi file .tsx lama tetap jalan tanpa diubah.
 */
export type AutoVoiceMood = 'sleepy' | 'tense' | 'panic' | 'whisper';

export const TTS_MOODS = {
  SLEEPY: 'sleepy',
  TENSE: 'tense',
  PANIC: 'panic',
  WHISPER: 'whisper',
} as const;
export const TTS_VOICES = {
  ARDI: 'id-ID-ArdiNeural',
  GADIS: 'id-ID-GadisNeural',
  MALE: 'id-ID-ArdiNeural',
  FEMALE: 'id-ID-GadisNeural',
} as const;
export const DEFAULT_TTS_VOICE: string = TTS_VOICES.ARDI;

interface VoiceOptions {
  text: string;
  voice?: string;
  mood?: AutoVoiceMood;
  playbackRate?: number;
  rate?: string | number;
  pitch?: string;
  ttsVolume?: string | number;
  onDurationLoaded?: (durationInSeconds: number) => void;
}

export interface AutoVoiceProps extends VoiceOptions {
  startFrom?: number;
  durationInFrames?: number;
  volume?: number | ((frame: number) => number);
  trimBefore?: number;
  muted?: boolean;
}
export type UseAutoVoiceOptions = VoiceOptions;

export interface UseAutoVoiceResult {
  src: string | null;
  isLoading: boolean;
  error: string | null;
  durationInSeconds: number | null;
  effectiveDurationInSeconds: number | null;
  durationInFrames: number | null;
}

export interface AutoVoiceLineInput extends Omit<VoiceOptions, 'onDurationLoaded'> {
  volume?: number;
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
  voice?: string;
  startFrom?: number;
  gapInSeconds?: number;
  tailInSeconds?: number;
  fallbackSecondsPerChar?: number;
}

export interface UseAutoVoiceTimelineResult {
  items: AutoVoiceTimelineItem[];
  activeLineIndex: number;
  activeLine: AutoVoiceTimelineItem | null;
  displayLine: AutoVoiceTimelineItem | null;
  isSpeaking: boolean;
  totalDurationInFrames: number;
  totalDurationInSeconds: number;
  isReady: boolean;
}

const positive = (v: number | undefined, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback;
const nonNegative = (v: number | undefined, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;

export const estimateSpeechSeconds = (text: string, perChar = 0.075): number =>
  Math.max(1, text.trim().length * perChar);

export interface ResolvedVoice {
  src: string;
  durationSec: number;
  trimStartSec: number;
  volume: number;
}

/** Cari file VO untuk sebuah teks dialog. */
export function useVoiceLookup(): (text: string) => ResolvedVoice | null {
  const audio = useStore(audioStore);
  const urls = useStore(assetUrls);
  return useMemo(
    () => (text: string) => {
      const line = audio.lines[lineKey(text ?? '')];
      const src = line ? urls[line.assetId] : undefined;
      if (!line || !src) return null;
      return { src, durationSec: clipLength(line), trimStartSec: line.trimStartSec, volume: line.volume };
    },
    [audio.lines, urls]
  );
}

/** Selisih antara frame lokal (di dalam Sequence) dan frame video. */
export function useTimelineOffset(): number {
  const root = useContext(RootFrameContext);
  const local = useCurrentFrame();
  return root === null ? 0 : root - local;
}

export function useAutoVoice(options: UseAutoVoiceOptions): UseAutoVoiceResult {
  const { fps } = useVideoConfig();
  const voice = useVoiceLookup()(options.text ?? '');
  const hasText = Boolean(options.text?.trim());
  const raw = hasText ? (voice?.durationSec ?? estimateSpeechSeconds(options.text)) : null;
  const effective = raw === null ? null : raw / positive(options.playbackRate, 1);

  const cb = useRef(options.onDurationLoaded);
  cb.current = options.onDurationLoaded;
  useEffect(() => {
    if (effective !== null) cb.current?.(effective);
  }, [effective]);

  return {
    src: voice?.src ?? null,
    isLoading: false,
    error: null,
    durationInSeconds: raw,
    effectiveDurationInSeconds: effective,
    durationInFrames: effective === null ? null : Math.ceil(effective * fps) + 1,
  };
}

export const AutoVoice: React.FC<AutoVoiceProps> = ({
  text,
  startFrom = 0,
  durationInFrames,
  volume = 1,
  playbackRate,
  trimBefore = 0,
  muted,
  onDurationLoaded,
}) => {
  const id = useId();
  const { fps } = useVideoConfig();
  const offset = useTimelineOffset();
  const rate = positive(playbackRate, 1);
  const voice = useVoiceLookup()(text ?? '');
  const info = useAutoVoice({ text, playbackRate: rate, onDurationLoaded });
  const from = Math.max(0, Math.round(Number.isFinite(startFrom) ? startFrom : 0));
  const length = Math.max(
    1,
    Math.round(durationInFrames ?? (info.durationInFrames ?? 1) - Math.floor(trimBefore))
  );

  useEffect(() => {
    if (!text?.trim()) return;
    registerCue({
      id,
      text: lineKey(text),
      startFrame: offset + from,
      endFrame: offset + from + length,
      hasVoice: Boolean(voice) && !muted,
      extendsDuration: true,
    });
  }, [id, text, offset, from, length, voice, muted]);

  if (!voice) return null;
  const gain = voice.volume;
  return (
    <Sequence from={from} durationInFrames={length} layout="none" name={`VO: ${text.slice(0, 28)}`}>
      <Audio
        src={voice.src}
        trimBefore={Math.round(voice.trimStartSec * fps) + Math.floor(trimBefore)}
        playbackRate={rate}
        muted={muted}
        volume={typeof volume === 'function' ? (f) => volume(f) * gain : volume * gain}
      />
    </Sequence>
  );
};

export function useAutoVoiceTimeline(
  lines: AutoVoiceLineInput[],
  options: UseAutoVoiceTimelineOptions = {}
): UseAutoVoiceTimelineResult {
  const id = useId();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const offset = useTimelineOffset();
  const lookup = useVoiceLookup();
  const start = Math.max(0, Math.round(options.startFrom ?? 0));
  const gap = Math.round(nonNegative(options.gapInSeconds, 0.2) * fps);
  const tail = Math.round(nonNegative(options.tailInSeconds, 0.35) * fps);
  const perChar = positive(options.fallbackSecondsPerChar, 0.075);

  const { items, total } = useMemo(() => {
    let cursor = start;
    const list = lines.map((line, index): AutoVoiceTimelineItem => {
      const voice = lookup(line.text ?? '');
      const rate = positive(line.playbackRate, 1);
      const seconds = (voice?.durationSec ?? estimateSpeechSeconds(line.text ?? '', perChar)) / rate;
      const durationInFrames = Math.max(1, Math.ceil(seconds * fps) + 1);
      const startFrame = cursor;
      cursor += durationInFrames + gap + Math.round(nonNegative(line.pauseAfterSeconds, 0) * fps);
      return {
        ...line,
        voice: options.voice ?? line.voice,
        index,
        src: voice?.src ?? null,
        playbackRate: rate,
        volume: nonNegative(line.volume, 1),
        rawDurationInSeconds: voice?.durationSec ?? null,
        durationInSeconds: seconds,
        startFrame,
        durationInFrames,
        endFrame: startFrame + durationInFrames,
        isReady: true,
        error: null,
      };
    });
    const last = list[list.length - 1];
    return { items: list, total: Math.max(1, (last?.endFrame ?? start) + tail) };
  }, [lines, lookup, start, gap, tail, perChar, fps, options.voice]);

  useEffect(() => {
    registerTotal(id, offset + total);
    items.forEach((it) => {
      if (!it.text?.trim()) return;
      // Kunci sama untuk hook & <AutoVoice> tidak masalah: panel mengelompokkan per teks.
      registerCue({
        id: `${id}-${it.index}`,
        text: lineKey(it.text),
        startFrame: offset + it.startFrame,
        endFrame: offset + it.endFrame,
        hasVoice: it.src !== null,
        extendsDuration: false,
      });
    });
  }, [id, offset, total, items]);

  const activeLineIndex = items.findIndex((it) => frame >= it.startFrame && frame < it.endFrame);
  const activeLine = activeLineIndex >= 0 ? items[activeLineIndex] : null;
  const displayLine = activeLine ?? [...items].reverse().find((it) => frame >= it.startFrame) ?? null;

  return {
    items,
    activeLineIndex,
    activeLine,
    displayLine,
    isSpeaking: activeLine !== null,
    totalDurationInFrames: total,
    totalDurationInSeconds: total / fps,
    isReady: true,
  };
}

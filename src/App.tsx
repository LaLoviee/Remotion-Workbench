import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CodeEditorPane, type EditorErrorInfo } from './components/CodeEditorPane';
import { PreviewStage } from './components/PreviewStage';
import {
  RESOLUTION_PRESETS,
  SettingsAndRenderDock,
  type RenderStatus,
} from './components/SettingsAndRenderDock';
import {
  evaluateCompiledJs,
  type CompositionCalculateMetadata,
} from './runtime/evaluateModule';
import { CODE_TEMPLATES, type CodeTemplate } from './templates';
import {
  getTtsRequiredFrames,
  seedTtsCache,
  setTtsClientConfig,
  subscribeTtsRequiredFrames,
} from './tts/AutoVoice';
import type { TtsClientConfig, TtsEngineProvider } from './tts/shared';

const TTS_STORAGE_KEYS = {
  provider: 'workbench.tts.provider',
  apiKeyPrefix: 'workbench.tts.apiKey.',
  voicePrefix: 'workbench.tts.voice.',
} as const;

function readStoredProvider(): TtsEngineProvider {
  if (typeof window === 'undefined') return 'gemini';
  const stored = window.localStorage.getItem(TTS_STORAGE_KEYS.provider);
  return stored === 'elevenlabs' ? 'elevenlabs' : 'gemini';
}

function readStoredApiKey(provider: TtsEngineProvider): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(`${TTS_STORAGE_KEYS.apiKeyPrefix}${provider}`) ?? '';
}

function readStoredVoice(provider: TtsEngineProvider): string {
  if (typeof window === 'undefined') return provider === 'gemini' ? 'Charon' : '';
  const stored = window.localStorage.getItem(`${TTS_STORAGE_KEYS.voicePrefix}${provider}`);
  if (stored !== null) return stored;
  return provider === 'gemini' ? 'Charon' : '';
}

interface CompiledState {
  component: React.ComponentType | null;
  calculateMetadata?: CompositionCalculateMetadata;
  revisionKey: string;
  appliedCode: string;
  durationMs: number | null;
}

export default function App() {
  const defaultTemplate = CODE_TEMPLATES[0];

  const [code, setCode] = useState<string>(defaultTemplate.code);
  const [compiled, setCompiled] = useState<CompiledState>({
    component: null,
    revisionKey: 'init',
    appliedCode: '',
    durationMs: null,
  });

  const [width, setWidth] = useState<number>(defaultTemplate.recommendedWidth);
  const [height, setHeight] = useState<number>(defaultTemplate.recommendedHeight);
  const [fps, setFps] = useState<number>(defaultTemplate.recommendedFps);
  const [durationInFrames, setDurationInFrames] = useState<number>(
    defaultTemplate.recommendedFrames
  );
  const [durationUnit, setDurationUnit] = useState<'seconds' | 'frames'>('seconds');
  const [autoSyncDuration, setAutoSyncDuration] = useState<boolean>(true);
  const ttsRequiredFrames = useSyncExternalStore(
    subscribeTtsRequiredFrames,
    getTtsRequiredFrames,
    getTtsRequiredFrames
  );

  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [editorError, setEditorError] = useState<EditorErrorInfo | null>(null);

  const [renderStatus, setRenderStatus] = useState<RenderStatus | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const [ttsProvider, setTtsProvider] = useState<TtsEngineProvider>(readStoredProvider);
  const [ttsApiKey, setTtsApiKey] = useState<string>(() => readStoredApiKey(readStoredProvider()));
  const [ttsVoice, setTtsVoice] = useState<string>(() => readStoredVoice(readStoredProvider()));
  const ttsConfigRef = useRef<TtsClientConfig>({
    provider: ttsProvider,
    apiKey: ttsApiKey,
    voice: ttsVoice,
  });

  useEffect(() => {
    const nextConfig: TtsClientConfig = {
      provider: ttsProvider,
      apiKey: ttsApiKey,
      voice: ttsVoice,
    };
    ttsConfigRef.current = nextConfig;
  }, [ttsProvider, ttsApiKey, ttsVoice]);

  useEffect(() => {
    setTtsClientConfig({
      provider: ttsProvider,
      apiKey: ttsApiKey,
      voice: ttsVoice,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Split pane width percentage
  const [leftPct, setLeftPct] = useState<number>(48);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const compileAndApply = useCallback(async (sourceCode: string) => {
    setIsCompiling(true);
    setEditorError(null);

    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sourceCode }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setEditorError({
          kind: 'syntax',
          message: data?.error?.message || 'Compilation failed',
          line: data?.error?.line ?? null,
          column: data?.error?.column ?? null,
          lineText: data?.error?.lineText ?? null,
        });
        return;
      }

      const evaluated = evaluateCompiledJs(data.js);
      if (!evaluated.ok) {
        setEditorError({
          kind: 'runtime',
          message: evaluated.message,
        });
        return;
      }

      if (/\b(AutoVoice|useAutoVoice)\b/.test(sourceCode)) {
        try {
          setTtsClientConfig(ttsConfigRef.current);
          const ttsRes = await fetch('/api/tts/prepare', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: sourceCode,
              ttsConfig: ttsConfigRef.current,
            }),
          });
          if (ttsRes.ok) {
            const ttsData = (await ttsRes.json()) as {
              ok?: boolean;
              manifest?: Record<string, string>;
              durations?: Record<string, number>;
              items?: Array<{ key: string; url: string; durationInSeconds?: number }>;
            };
            if (ttsData.ok) {
              seedTtsCache({
                manifest: ttsData.manifest,
                durations: ttsData.durations,
                items: ttsData.items,
              });
            }
          }
        } catch {
          // Non-fatal: AutoVoice component will retry on mount
        }
      }

      setCompiled({
        component: evaluated.component,
        calculateMetadata: evaluated.calculateMetadata,
        revisionKey: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        appliedCode: sourceCode,
        durationMs: data.durationMs ?? null,
      });
    } catch (err: unknown) {
      setEditorError({
        kind: 'runtime',
        message: err instanceof Error ? err.message : 'Failed to connect to compile server',
      });
    } finally {
      setIsCompiling(false);
    }
  }, []);

  useEffect(() => {
    void compileAndApply(defaultTemplate.code);
  }, [compileAndApply, defaultTemplate.code]);

  // Run user-exported calculateMetadata (if present) for live preview composition settings
  useEffect(() => {
    const calcMeta = compiled.calculateMetadata;
    if (!calcMeta) return;

    const controller = new AbortController();
    Promise.resolve(
      calcMeta({
        defaultProps: {},
        props: {},
        abortSignal: controller.signal,
        compositionId: 'WorkbenchComp',
      })
    )
      .then((meta) => {
        if (controller.signal.aborted || !meta || typeof meta !== 'object') return;
        if (typeof meta.width === 'number' && Number.isFinite(meta.width)) {
          setWidth(Math.max(64, Math.min(3840, Math.round(meta.width))));
        }
        if (typeof meta.height === 'number' && Number.isFinite(meta.height)) {
          setHeight(Math.max(64, Math.min(3840, Math.round(meta.height))));
        }
        if (typeof meta.fps === 'number' && Number.isFinite(meta.fps)) {
          setFps(Math.max(1, Math.min(120, Math.round(meta.fps))));
        }
        if (typeof meta.durationInFrames === 'number' && Number.isFinite(meta.durationInFrames)) {
          setDurationInFrames(Math.max(1, Math.min(18000, Math.round(meta.durationInFrames))));
        }
      })
      .catch(() => {
        // Non-fatal in preview; runtime errors surface via ErrorBoundary if needed
      });

    return () => controller.abort();
  }, [compiled.calculateMetadata, compiled.revisionKey]);

  // Auto-sync composition durationInFrames to active <AutoVoice> / timeline tracks
  useEffect(() => {
    if (compiled.calculateMetadata) return;
    if (!autoSyncDuration || ttsRequiredFrames === null) return;
    const clamped = Math.max(1, Math.min(18000, Math.round(ttsRequiredFrames)));
    setDurationInFrames((prev) => (prev === clamped ? prev : clamped));
  }, [autoSyncDuration, ttsRequiredFrames, compiled.calculateMetadata]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPct(Math.max(28, Math.min(72, rawPct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  const handleSelectTemplate = useCallback(
    (tpl: CodeTemplate) => {
      setCode(tpl.code);
      setWidth(tpl.recommendedWidth);
      setHeight(tpl.recommendedHeight);
      setFps(tpl.recommendedFps);
      setDurationInFrames(tpl.recommendedFrames);
      void compileAndApply(tpl.code);
    },
    [compileAndApply]
  );

  const handleResolutionPresetChange = (presetId: string) => {
    const found = RESOLUTION_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setWidth(found.width);
      setHeight(found.height);
    }
  };

  const handleWidthChange = (val: number) => {
    if (!Number.isFinite(val)) return;
    setWidth(Math.max(64, Math.min(3840, Math.round(val))));
  };

  const handleHeightChange = (val: number) => {
    if (!Number.isFinite(val)) return;
    setHeight(Math.max(64, Math.min(3840, Math.round(val))));
  };

  const handleFpsChange = (nextFps: number) => {
    const prevSeconds = durationInFrames / fps;
    setFps(nextFps);
    if (durationUnit === 'seconds') {
      setDurationInFrames(Math.max(1, Math.round(prevSeconds * nextFps)));
    }
  };

  const handleDurationValueChange = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) return;
    setAutoSyncDuration(false);
    if (durationUnit === 'seconds') {
      setDurationInFrames(Math.max(1, Math.min(18000, Math.round(val * fps))));
    } else {
      setDurationInFrames(Math.max(1, Math.min(18000, Math.round(val))));
    }
  };

  const handleToggleAutoSyncDuration = () => {
    setAutoSyncDuration((prev) => {
      const next = !prev;
      if (next && ttsRequiredFrames !== null) {
        setDurationInFrames(Math.max(1, Math.min(18000, Math.round(ttsRequiredFrames))));
      }
      return next;
    });
  };

  const handleTtsProviderChange = (nextProvider: TtsEngineProvider) => {
    const nextKey = readStoredApiKey(nextProvider);
    const nextVoice = readStoredVoice(nextProvider);
    window.localStorage.setItem(TTS_STORAGE_KEYS.provider, nextProvider);
    setTtsProvider(nextProvider);
    setTtsApiKey(nextKey);
    setTtsVoice(nextVoice);
    const nextConfig: TtsClientConfig = {
      provider: nextProvider,
      apiKey: nextKey,
      voice: nextVoice,
    };
    ttsConfigRef.current = nextConfig;
    setTtsClientConfig(nextConfig);
  };

  const handleTtsApiKeyChange = (nextKey: string) => {
    window.localStorage.setItem(`${TTS_STORAGE_KEYS.apiKeyPrefix}${ttsProvider}`, nextKey);
    setTtsApiKey(nextKey);
    ttsConfigRef.current = {
      provider: ttsProvider,
      apiKey: nextKey,
      voice: ttsVoice,
    };
  };

  const handleTtsApiKeyCommit = () => {
    setTtsClientConfig(ttsConfigRef.current);
  };

  const handleTtsVoiceChange = (nextVoice: string) => {
    window.localStorage.setItem(`${TTS_STORAGE_KEYS.voicePrefix}${ttsProvider}`, nextVoice);
    setTtsVoice(nextVoice);
    const nextConfig: TtsClientConfig = {
      provider: ttsProvider,
      apiKey: ttsApiKey,
      voice: nextVoice,
    };
    ttsConfigRef.current = nextConfig;
    if (ttsProvider === 'gemini') {
      setTtsClientConfig(nextConfig);
    }
  };

  const handleTtsVoiceCommit = () => {
    setTtsClientConfig(ttsConfigRef.current);
  };

  const handleRender = async () => {
    if (isRendering) return;

    eventSourceRef.current?.close();
    setIsRendering(true);
    setEditorError(null);
    setTtsClientConfig(ttsConfigRef.current);
    setRenderStatus({
      jobId: 'pending',
      stage: 'queued',
      progress: 0,
      message: 'Starting render job...',
    });

    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          width,
          height,
          fps,
          durationInFrames,
          autoSyncDuration,
          ttsConfig: ttsConfigRef.current,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setIsRendering(false);
        setRenderStatus({
          jobId: 'failed',
          stage: 'error',
          progress: 0,
          message: data?.message || 'Unable to start render job',
        });
        if (data?.message) {
          setEditorError({
            kind: 'syntax',
            message: data.message,
            line: data.line ?? null,
            column: data.column ?? null,
          });
        }
        return;
      }

      const es = new EventSource(`/api/render/${data.jobId}/events`);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as RenderStatus;
          setRenderStatus(payload);
          if (payload.stage === 'done' || payload.stage === 'error') {
            setIsRendering(false);
            es.close();
          }
        } catch {
          // Ignore malformed keepalive chunks
        }
      };

      es.onerror = () => {
        setIsRendering(false);
        es.close();
      };
    } catch (err: unknown) {
      setIsRendering(false);
      setRenderStatus({
        jobId: 'failed',
        stage: 'error',
        progress: 0,
        message: err instanceof Error ? err.message : 'Network error starting render',
      });
    }
  };

  const handleRuntimeError = useCallback((message: string) => {
    setEditorError({ kind: 'runtime', message });
  }, []);

  const isDirty = code !== compiled.appliedCode;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0C0E] text-[#ECEEF2]">
      {/* Minimal Workstation Top Bar */}
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-[#222630] bg-[#0B0C0E] px-4">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 bg-[#FF4D2E]" />
          <span className="font-mono-tech text-xs font-semibold tracking-[0.16em] text-[#ECEEF2] uppercase">
            Remotion Workbench
          </span>
          <span className="border border-[#242934] bg-[#13161C] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#7D8596]">
            LOCAL STUDIO
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[#7D8596]">
          <span>OUT: ./output/</span>
          <span className="text-[#2E3440]">•</span>
          <span>H.264 MP4</span>
        </div>
      </header>

      {/* Split Screen Body */}
      <main ref={containerRef} className="flex min-h-0 flex-1 flex-row overflow-hidden">
        {/* Left Pane: TSX Code Editor */}
        <section
          style={{ width: `${leftPct}%` }}
          className="h-full min-w-0 shrink-0 overflow-hidden"
        >
          <CodeEditorPane
            code={code}
            onChange={setCode}
            onApply={() => void compileAndApply(code)}
            onSelectTemplate={handleSelectTemplate}
            isDirty={isDirty}
            isCompiling={isCompiling}
            compileDurationMs={compiled.durationMs}
            error={editorError}
            onDismissError={() => setEditorError(null)}
          />
        </section>

        {/* Drag Divider */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => {
            draggingRef.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          className="w-1 shrink-0 cursor-col-resize bg-[#1E222B] transition-colors hover:bg-[#FF4D2E]"
        />

        {/* Right Pane: Live Player + Video Settings & Render */}
        <section className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
          <PreviewStage
            component={compiled.component}
            revisionKey={compiled.revisionKey}
            width={width}
            height={height}
            fps={fps}
            durationInFrames={durationInFrames}
            onRuntimeError={handleRuntimeError}
          />
          <SettingsAndRenderDock
            width={width}
            height={height}
            fps={fps}
            durationInFrames={durationInFrames}
            durationUnit={durationUnit}
            onResolutionPresetChange={handleResolutionPresetChange}
            onWidthChange={handleWidthChange}
            onHeightChange={handleHeightChange}
            onFpsChange={handleFpsChange}
            onDurationUnitChange={setDurationUnit}
            onDurationValueChange={handleDurationValueChange}
            autoSyncDuration={autoSyncDuration}
            ttsRequiredFrames={ttsRequiredFrames}
            onToggleAutoSyncDuration={handleToggleAutoSyncDuration}
            ttsProvider={ttsProvider}
            ttsApiKey={ttsApiKey}
            ttsVoice={ttsVoice}
            onTtsProviderChange={handleTtsProviderChange}
            onTtsApiKeyChange={handleTtsApiKeyChange}
            onTtsApiKeyCommit={handleTtsApiKeyCommit}
            onTtsVoiceChange={handleTtsVoiceChange}
            onTtsVoiceCommit={handleTtsVoiceCommit}
            onRender={() => void handleRender()}
            renderStatus={renderStatus}
            isRendering={isRendering}
            canRender={editorError?.kind !== 'syntax'}
          />
        </section>
      </main>
    </div>
  );
}

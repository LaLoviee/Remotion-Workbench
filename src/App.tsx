import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PlayerRef } from '@remotion/player';
import { FolderOpen, Save, Star, User } from 'lucide-react';
import { CodeEditorPane, type EditorErrorInfo } from './components/CodeEditorPane';
import { PreviewErrorBoundary } from './components/ErrorBoundary';
import { PreviewStage } from './components/PreviewStage';
import {
  RESOLUTION_PRESETS,
  SettingsAndRenderDock,
  type RenderStatus,
} from './components/SettingsAndRenderDock';
import { evaluateCompiledJs, type CompositionCalculateMetadata } from './runtime/evaluateModule';
import { WorkbenchRoot } from './runtime/WorkbenchRoot';
import { CODE_TEMPLATES, ROBLOX_JSON_CODE, type CodeTemplate } from './templates';
import {
  assetUrls,
  audioStore,
  cueStore,
  getRequiredFrames,
  resetRegistrations,
  totalsStore,
} from './audio/audioStore';
import { hydrateAssets } from './audio/assets';
import { playheadStore } from './audio/playhead';
import { scanDialogTexts } from './audio/scanDialog';
import { emptyAudio, type AudioProject } from './audio/types';
import { useStore } from './lib/store';
import { authStore, initSupabase } from './lib/supabase';
import {
  addRender,
  downloadAsset,
  normalizeAudio,
  saveItem,
  type VideoSettings,
  type WorkContent,
} from './lib/projects';
import { downloadBlob, renderMp4 } from './lib/renderMp4';
import { naskahStore, type Naskah } from './roblox/naskah';
import { AudioPanel } from './panels/AudioPanel';
import { KarakterPanel } from './panels/KarakterPanel';
import { LibraryDrawer, type DrawerTab } from './panels/LibraryDrawer';
import { NaskahPanel, parseNaskah } from './panels/NaskahPanel';

interface CompiledState {
  component: React.ComponentType | null;
  calculateMetadata?: CompositionCalculateMetadata;
  revisionKey: string;
  appliedCode: string;
  durationMs: number | null;
}

interface Draft extends WorkContent {
  name: string;
  projectId: string | null;
}

const DRAFT_KEY = 'workbench.draft.v2';
const MAX_FRAMES = 18000;
const clampFrames = (v: number): number => Math.max(1, Math.min(MAX_FRAMES, Math.round(v)));

const templateContent = (t: CodeTemplate): WorkContent => ({
  code: t.code,
  naskah: (t.naskah as Naskah | undefined) ?? null,
  settings: {
    width: t.recommendedWidth,
    height: t.recommendedHeight,
    fps: t.recommendedFps,
    durationInFrames: t.recommendedFrames,
    autoSyncDuration: true,
  },
  audio: emptyAudio(),
});

function readDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    const draft = raw ? (JSON.parse(raw) as Draft) : null;
    return draft?.code && draft.settings ? { ...draft, audio: normalizeAudio(draft.audio) } : null;
  } catch {
    return null;
  }
}

const hasAudio = (a: AudioProject): boolean =>
  a.backsound !== null || a.clips.length > 0 || Object.keys(a.lines).length > 0;

const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err));

type LeftTab = 'tsx' | 'naskah' | 'karakter';

export default function App() {
  const [initial] = useState<Draft>(
    () =>
      readDraft() ?? { ...templateContent(CODE_TEMPLATES[0]), name: CODE_TEMPLATES[0].label, projectId: null }
  );
  const auth = useStore(authStore);
  const audio = useStore(audioStore);
  const cues = useStore(cueStore);
  const totals = useStore(totalsStore);
  const naskah = useStore(naskahStore);

  const [code, setCode] = useState(initial.code);
  const [naskahText, setNaskahText] = useState('');
  const [name, setName] = useState(initial.name);
  const [projectId, setProjectId] = useState<string | null>(initial.projectId);
  const [settings, setSettings] = useState<VideoSettings>(initial.settings);
  const [durationUnit, setDurationUnit] = useState<'seconds' | 'frames'>('seconds');
  const [compiled, setCompiled] = useState<CompiledState>({
    component: null,
    revisionKey: 'init',
    appliedCode: '',
    durationMs: null,
  });
  const [isCompiling, setIsCompiling] = useState(false);
  const [editorError, setEditorError] = useState<EditorErrorInfo | null>(null);
  const [renderStatus, setRenderStatus] = useState<RenderStatus | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>('tsx');
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const playerRef = useRef<PlayerRef | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const compileSeq = useRef(0);
  /** Isi terakhir yang dimuat/disimpan, untuk tahu ada perubahan yang akan tertimpa. */
  const baseline = useRef(initial.code);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const { width, height, fps, durationInFrames, autoSyncDuration } = settings;

  const patchSettings = useCallback(
    (patch: Partial<VideoSettings>) =>
      setSettings((prev) =>
        Object.entries(patch).every(([k, v]) => prev[k as keyof VideoSettings] === v)
          ? prev
          : { ...prev, ...patch }
      ),
    []
  );

  const [leftPct, setLeftPct] = useState(48);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const compileAndApply = useCallback(async (sourceCode: string): Promise<React.ComponentType | null> => {
    const seq = ++compileSeq.current;
    setIsCompiling(true);
    setEditorError(null);
    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sourceCode }),
      });
      const data = await res.json();
      if (seq !== compileSeq.current) return null;
      if (!res.ok || !data.ok) {
        setEditorError({
          kind: 'syntax',
          message: data?.error?.message || 'Code gagal di-compile',
          line: data?.error?.line ?? null,
          column: data?.error?.column ?? null,
          lineText: data?.error?.lineText ?? null,
        });
        return null;
      }

      const evaluated = await evaluateCompiledJs(data.js);
      if (seq !== compileSeq.current) return null;
      if (!evaluated.ok) {
        const at = evaluated.specifier
          ? sourceCode.split('\n').findIndex((l) => l.includes(evaluated.specifier as string))
          : -1;
        setEditorError({ kind: 'runtime', message: evaluated.message, line: at >= 0 ? at + 1 : null });
        return null;
      }

      resetRegistrations();
      setCompiled({
        component: evaluated.component,
        calculateMetadata: evaluated.calculateMetadata,
        revisionKey: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        appliedCode: sourceCode,
        durationMs: data.durationMs ?? null,
      });
      return evaluated.component;
    } catch (err: unknown) {
      if (seq === compileSeq.current) {
        setEditorError({
          kind: 'runtime',
          message: `Tidak bisa menghubungi server compile: ${errorText(err)}. Cek koneksi, lalu coba lagi.`,
        });
      }
      return null;
    } finally {
      if (seq === compileSeq.current) setIsCompiling(false);
    }
  }, []);

  const loadContent = useCallback(
    async (content: WorkContent, nextName: string, nextId: string | null) => {
      baseline.current = content.code;
      setCode(content.code);
      setName(nextName);
      setProjectId(nextId);
      setSettings(content.settings);
      setNaskahText(content.naskah ? JSON.stringify(content.naskah, null, 2) : '');
      naskahStore.set(content.naskah);
      audioStore.set(content.audio);
      playheadStore.set(0);
      void compileAndApply(content.code);
      const missing = await hydrateAssets(
        content.audio.assets,
        authStore.get().user ? downloadAsset : undefined
      );
      if (missing.length > 0) {
        setNotice({ ok: false, text: `File suara tidak ditemukan: ${missing.join(', ')}. Upload ulang di panel audio.` });
      }
    },
    [compileAndApply]
  );

  useEffect(() => {
    void initSupabase().then(() => {
      // Draf yang memakai file di database baru bisa diunduh setelah login pulih.
      const a = audioStore.get();
      if (authStore.get().user && a.assets.some((x) => !assetUrls.get()[x.id])) {
        void hydrateAssets(a.assets, downloadAsset).then((missing) => missing.length === 0 && setNotice(null));
      }
    });
    void loadContent(initial, initial.name, initial.projectId);
  }, [initial, loadContent]);

  // Simpan draf otomatis di browser ini.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const draft: Draft = { name, projectId, code, naskah, settings, audio };
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // Penyimpanan penuh atau mode privat: draf dilewati.
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [name, projectId, code, naskah, settings, audio]);

  // calculateMetadata milik pengguna menentukan ukuran & durasi.
  useEffect(() => {
    const calcMeta = compiled.calculateMetadata;
    if (!calcMeta) return;
    const controller = new AbortController();
    Promise.resolve(
      calcMeta({ defaultProps: {}, props: {}, abortSignal: controller.signal, compositionId: 'WorkbenchComp' })
    )
      .then((meta) => {
        if (controller.signal.aborted || !meta || typeof meta !== 'object') return;
        const num = (v: unknown, lo: number, hi: number): number | undefined =>
          typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : undefined;
        const patch = {
          width: num(meta.width, 64, 3840),
          height: num(meta.height, 64, 3840),
          fps: num(meta.fps, 1, 120),
          durationInFrames: num(meta.durationInFrames, 1, MAX_FRAMES),
        };
        patchSettings(Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
      })
      .catch(() => {
        // Tidak fatal di preview.
      });
    return () => controller.abort();
  }, [compiled.calculateMetadata, compiled.revisionKey, patchSettings]);

  // AUTO: durasi video mengikuti VO, dialog, dan total adegan.
  const requiredFrames = getRequiredFrames(audio, cues, totals, fps);
  useEffect(() => {
    if (compiled.calculateMetadata || !autoSyncDuration || requiredFrames === null) return;
    patchSettings({ durationInFrames: clampFrames(requiredFrames) });
  }, [autoSyncDuration, requiredFrames, compiled.calculateMetadata, patchSettings]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setLeftPct(Math.max(28, Math.min(72, ((e.clientX - rect.left) / rect.width) * 100)));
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
    if (!isRendering) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isRendering]);

  useEffect(() => {
    if (!notice?.ok) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const confirmReplace = (): boolean =>
    (code === baseline.current && !hasAudio(audioStore.get())) ||
    window.confirm('Code dan audio yang sedang dibuka akan diganti. Lanjutkan?');

  const handleSelectTemplate = (tpl: CodeTemplate) => {
    if (!confirmReplace()) return;
    void loadContent(templateContent(tpl), tpl.label, null);
  };

  const handleReplaceCode = useCallback(
    (value: string) => {
      setCode(value);
      void compileAndApply(value);
    },
    [compileAndApply]
  );

  const handleApplyNaskah = (next: Naskah) => {
    naskahStore.set(next);
    // Kalau code belum membaca naskah dari tab ini, pakai komposisi roblox-hd dari JSON.
    if (/<RobloxScene\s*\/>/.test(code)) {
      void compileAndApply(code);
    } else if (
      window.confirm('Code TSX saat ini belum memakai naskah JSON. Ganti dengan komposisi "Roblox-HD dari Naskah JSON"?')
    ) {
      baseline.current = ROBLOX_JSON_CODE;
      handleReplaceCode(ROBLOX_JSON_CODE);
    }
  };

  const handleInsertCharacter = (who: string, data: Record<string, unknown>): string | null => {
    let base: Naskah = { karakter: {}, adegan: [] };
    if (naskahText.trim()) {
      try {
        base = JSON.parse(naskahText) as Naskah;
      } catch {
        return 'Naskah JSON masih salah tulis. Perbaiki dulu di tab Naskah JSON.';
      }
    }
    const next: Naskah = { ...base, karakter: { ...(base.karakter ?? {}), [who]: data } };
    if (!next.adegan?.length) {
      next.adegan = [
        { durasi: 2.5, lokasi: 'desa', tempat: 'rumah_mc', kamera: { tipe: 'depan', jarak: 13, tinggi: 2 }, aktor: [{ nama: who }] },
      ];
    }
    const text = JSON.stringify(next, null, 2);
    setNaskahText(text);
    const { naskah: valid } = parseNaskah(text);
    if (valid) naskahStore.set(valid);
    return null;
  };

  const save = async (table: 'projects' | 'templates') => {
    if (!auth.user) {
      setDrawer('projects');
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const { id, audio: stored } = await saveItem(table, table === 'projects' ? projectId : null, name, {
        code,
        naskah: naskahStore.get(),
        settings,
        audio: audioStore.get(),
      });
      const paths = new Map(stored.assets.map((a) => [a.id, a.storagePath]));
      audioStore.set((a) => ({
        ...a,
        assets: a.assets.map((x) => (paths.has(x.id) ? { ...x, storagePath: paths.get(x.id) } : x)),
      }));
      if (table === 'projects') {
        setProjectId(id);
        baseline.current = code;
      }
      setNotice({ ok: true, text: table === 'projects' ? 'Project tersimpan.' : 'Template tersimpan.' });
    } catch (err) {
      setNotice({ ok: false, text: `Belum tersimpan: ${errorText(err)}` });
    } finally {
      setSaving(false);
    }
  };

  const recordRender = async (row: { file_name: string; status: 'done' | 'error'; error: string | null; size_bytes: number | null; elapsed_ms: number }, s: VideoSettings) => {
    if (!authStore.get().user) return;
    try {
      await addRender({
        ...row,
        project_id: projectId,
        width: s.width,
        height: s.height,
        fps: s.fps,
        duration_in_frames: s.durationInFrames,
      });
    } catch {
      setNotice({ ok: false, text: 'Video sudah jadi, tetapi riwayat render gagal dicatat.' });
    }
  };

  const handleRender = async () => {
    if (isRendering) return;
    setIsRendering(true);
    setRenderStatus({ stage: 'rendering', progress: 0, message: 'Menyiapkan render...' });
    playerRef.current?.pause();
    const started = Date.now();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video';
    const fileName = `${slug}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.mp4`;
    const controller = new AbortController();
    abortRef.current = controller;
    let used = settingsRef.current;
    try {
      let component = compiled.component;
      if (code !== compiled.appliedCode) {
        component = await compileAndApply(code);
        // Beri waktu preview mendaftarkan durasi & dialog yang baru.
        await new Promise((r) => setTimeout(r, 800));
      }
      if (!component) throw new Error('Perbaiki error di editor dulu.');
      const missing = audioStore.get().assets.filter((a) => {
        const inUse = JSON.stringify([audioStore.get().backsound, audioStore.get().clips, audioStore.get().lines]);
        return inUse.includes(a.id) && !assetUrls.get()[a.id];
      });
      if (missing.length > 0) {
        throw new Error(`File suara belum tersedia: ${missing.map((m) => m.name).join(', ')}. Upload ulang dulu.`);
      }
      used = settingsRef.current;
      const Comp = component;
      const RenderComp: React.FC = () => (
        <WorkbenchRoot>
          <Comp />
        </WorkbenchRoot>
      );
      const blob = await renderMp4(
        { component: RenderComp, ...used },
        {
          signal: controller.signal,
          onProgress: (progress, frames) =>
            setRenderStatus({
              stage: 'rendering',
              progress: Math.min(99, Math.round(progress * 100)),
              message: `Frame ${frames} / ${used.durationInFrames}. Biarkan tab ini tetap terbuka.`,
            }),
        }
      );
      const downloadUrl = downloadBlob(blob, fileName);
      setRenderStatus({
        stage: 'done',
        progress: 100,
        message: `Selesai, ${(blob.size / 1024 / 1024).toFixed(1)} MB`,
        fileName,
        downloadUrl,
      });
      await recordRender({ file_name: fileName, status: 'done', error: null, size_bytes: blob.size, elapsed_ms: Date.now() - started }, used);
    } catch (err) {
      if (controller.signal.aborted) {
        setRenderStatus(null);
      } else {
        const message = errorText(err);
        setRenderStatus({ stage: 'error', progress: 0, message });
        await recordRender({ file_name: fileName, status: 'error', error: message.slice(0, 500), size_bytes: null, elapsed_ms: Date.now() - started }, used);
      }
    } finally {
      abortRef.current = null;
      setIsRendering(false);
    }
  };

  const handleRuntimeError = useCallback((message: string) => {
    setEditorError({ kind: 'runtime', message });
  }, []);

  const PreviewComponent = useMemo(() => {
    const Comp = compiled.component;
    if (!Comp) return null;
    const Guarded: React.FC = () => (
      <WorkbenchRoot>
        <PreviewErrorBoundary resetKey={compiled.revisionKey} onError={handleRuntimeError}>
          <Comp />
        </PreviewErrorBoundary>
      </WorkbenchRoot>
    );
    return Guarded;
  }, [compiled.component, compiled.revisionKey, handleRuntimeError]);

  const scannedDialog = useMemo(() => scanDialogTexts(compiled.appliedCode), [compiled.appliedCode]);
  const isDirty = code !== compiled.appliedCode;
  const setSize = (key: 'width' | 'height') => (val: number) => {
    if (Number.isFinite(val)) patchSettings({ [key]: Math.max(64, Math.min(3840, Math.round(val))) });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0C0E] text-[#ECEEF2]">
      <header className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-[#222630] bg-[#0B0C0E] px-4 py-1.5">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 bg-[#FF4D2E]" />
          <h1 className="text-sm font-semibold">Remotion Workbench</h1>
        </div>
        <input
          aria-label="Nama project"
          className="wb-input w-56"
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="button" className="wb-btn" disabled={saving} onClick={() => void save('projects')}>
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
        <button type="button" className="wb-btn" disabled={saving} onClick={() => void save('templates')}>
          <Star className="h-3.5 w-3.5" />
          Jadikan template
        </button>
        {notice && (
          <span role="status" className={`min-w-0 truncate text-xs ${notice.ok ? 'text-emerald-300' : 'text-red-300'}`} title={notice.text}>
            {notice.text}
          </span>
        )}
        <span className="flex-1" />
        <button type="button" className="wb-btn" onClick={() => setDrawer('projects')}>
          {auth.user ? <FolderOpen className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
          {auth.user ? 'Project saya' : 'Masuk'}
        </button>
      </header>

      <main ref={containerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <section
          style={{ '--left': `${leftPct}%` } as React.CSSProperties}
          className="flex h-[45%] min-w-0 shrink-0 flex-col overflow-hidden lg:h-full lg:w-[var(--left)]"
        >
          <div role="tablist" className="flex h-9 shrink-0 border-b border-[#222630] bg-[#0B0C0E]">
            {(
              [
                ['tsx', 'Code TSX'],
                ['naskah', 'Naskah JSON'],
                ['karakter', 'Karakter'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={leftTab === id}
                onClick={() => setLeftTab(id)}
                className={`px-4 text-xs ${leftTab === id ? 'border-b-2 border-[#FF4D2E] text-white' : 'text-[#A1A7B3] hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">
            {leftTab === 'tsx' && (
              <CodeEditorPane
                code={code}
                onChange={setCode}
                onApply={() => void compileAndApply(code)}
                onReplace={handleReplaceCode}
                onSelectTemplate={handleSelectTemplate}
                isDirty={isDirty}
                isCompiling={isCompiling}
                compileDurationMs={compiled.durationMs}
                error={editorError}
                onDismissError={() => setEditorError(null)}
              />
            )}
            {leftTab === 'naskah' && (
              <NaskahPanel value={naskahText} onChange={setNaskahText} onApply={handleApplyNaskah} />
            )}
            {leftTab === 'karakter' && <KarakterPanel onInsert={handleInsertCharacter} />}
          </div>
        </section>

        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => {
            draggingRef.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          className="hidden w-1 shrink-0 cursor-col-resize bg-[#1E222B] transition-colors hover:bg-[#FF4D2E] lg:block"
        />

        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <PreviewStage
            component={PreviewComponent}
            revisionKey={compiled.revisionKey}
            width={width}
            height={height}
            fps={fps}
            durationInFrames={durationInFrames}
            playerRef={playerRef}
          />
          <SettingsAndRenderDock
            width={width}
            height={height}
            fps={fps}
            durationInFrames={durationInFrames}
            durationUnit={durationUnit}
            onResolutionPresetChange={(id) => {
              const found = RESOLUTION_PRESETS.find((p) => p.id === id);
              if (found) patchSettings({ width: found.width, height: found.height });
            }}
            onWidthChange={setSize('width')}
            onHeightChange={setSize('height')}
            onFpsChange={(next) =>
              patchSettings({
                fps: next,
                ...(durationUnit === 'seconds'
                  ? { durationInFrames: clampFrames((durationInFrames / fps) * next) }
                  : {}),
              })
            }
            onDurationUnitChange={setDurationUnit}
            onDurationValueChange={(val) => {
              if (!Number.isFinite(val) || val <= 0) return;
              patchSettings({
                autoSyncDuration: false,
                durationInFrames: clampFrames(durationUnit === 'seconds' ? val * fps : val),
              });
            }}
            autoSyncDuration={autoSyncDuration}
            requiredFrames={requiredFrames}
            onToggleAutoSyncDuration={() => patchSettings({ autoSyncDuration: !autoSyncDuration })}
            onRender={() => void handleRender()}
            onCancelRender={() => abortRef.current?.abort()}
            renderStatus={renderStatus}
            isRendering={isRendering}
            canRender={compiled.component !== null && editorError === null}
          />
        </section>
      </main>

      <AudioPanel
        fps={fps}
        durationInFrames={durationInFrames}
        scannedDialog={scannedDialog}
        onSeek={(frame) => {
          const f = Math.max(0, Math.min(durationInFrames - 1, frame));
          playheadStore.set(f);
          playerRef.current?.seekTo(f);
        }}
      />

      {drawer && (
        <LibraryDrawer
          tab={drawer}
          onTab={setDrawer}
          onClose={() => setDrawer(null)}
          currentId={projectId}
          onDeleted={(id) => {
            if (id === projectId) setProjectId(null);
          }}
          onOpen={(kind, item) => {
            if (!confirmReplace()) return;
            void loadContent(item, item.name, kind === 'projects' ? item.id : null);
          }}
        />
      )}
    </div>
  );
}

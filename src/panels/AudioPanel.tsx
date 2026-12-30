import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Mic, Music, Plus, Trash2, Upload, Volume2 } from 'lucide-react';
import { uid, useStore } from '../lib/store';
import { assetUrls, audioStore, cueStore, resolveSource, sceneStore } from '../audio/audioStore';
import { importAudioFile } from '../audio/assets';
import { BACKSOUNDS, SFX, type LibraryItem } from '../audio/library';
import { playheadStore } from '../audio/playhead';
import {
  clipLength,
  type AudioAsset,
  type AudioClip,
  type AudioProject,
  type Backsound,
  type LineVoice,
} from '../audio/types';

type Selection =
  | { type: 'backsound' }
  | { type: 'clip'; id: string }
  | { type: 'line'; text: string }
  | null;

interface AudioPanelProps {
  fps: number;
  durationInFrames: number;
  /** Teks dialog hasil pembacaan code, termasuk yang belum terdaftar lewat preview. */
  scannedDialog: string[];
  onSeek: (frame: number) => void;
}

const update = (fn: (a: AudioProject) => AudioProject): void => audioStore.set(fn);
const patchClip = (id: string, patch: Partial<AudioClip>): void =>
  update((a) => ({ ...a, clips: a.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
const patchBacksound = (patch: Partial<Backsound>): void =>
  update((a) => (a.backsound ? { ...a, backsound: { ...a.backsound, ...patch } } : a));
const addAsset = (a: AudioProject, asset: AudioAsset): AudioAsset[] => [...a.assets, asset];
const round = (v: number, step = 0.01): number => Number((Math.round(v / step) * step).toFixed(3));
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const Playhead: React.FC<{ totalFrames: number }> = ({ totalFrames }) => {
  const frame = useStore(playheadStore);
  return (
    <div
      className="pointer-events-none absolute top-0 bottom-0 z-20 w-px bg-[#FF4D2E]"
      style={{ left: `${clamp((frame / Math.max(1, totalFrames)) * 100, 0, 100)}%` }}
    />
  );
};

const NumberField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
}> = ({ label, value, min = 0, max = 600, step = 0.1, onChange }) => (
  <label className="flex flex-col gap-1">
    <span className="wb-label">{label}</span>
    <input
      type="number"
      className="wb-input font-mono-tech w-20"
      value={round(value)}
      min={min}
      max={round(max)}
      step={step}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(clamp(v, min, max));
      }}
    />
  </label>
);

const VolumeField: React.FC<{ value: number; onChange: (v: number) => void; label?: string }> = ({
  value,
  onChange,
  label = 'Volume',
}) => (
  <label className="flex flex-col gap-1">
    <span className="wb-label">
      {label} {Math.round(value * 100)}%
    </span>
    <input
      type="range"
      min={0}
      max={1}
      step={0.01}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-7 w-28"
    />
  </label>
);

/** Tombol upload; input file disembunyikan tapi tetap bisa difokus lewat label. */
const UploadButton: React.FC<{ label: string; onFile: (f: File) => void; primary?: boolean }> = ({
  label,
  onFile,
  primary,
}) => {
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <>
      <button
        type="button"
        className={`wb-btn ${primary ? 'wb-btn-primary' : ''}`}
        onClick={() => ref.current?.click()}
      >
        <Upload className="h-3.5 w-3.5" />
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg"
        hidden
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = '';
        }}
      />
    </>
  );
};

const LibrarySelect: React.FC<{
  label: string;
  placeholder: string;
  items: LibraryItem[];
  onPick: (item: LibraryItem) => void;
}> = ({ label, placeholder, items, onPick }) => (
  <select
    aria-label={label}
    className="wb-input"
    value=""
    onChange={(e) => {
      const item = items.find((i) => i.path === e.target.value);
      if (item) onPick(item);
    }}
  >
    <option value="" disabled>
      {placeholder}
    </option>
    {items.map((i) => (
      <option key={i.path} value={i.path}>
        {i.label}
      </option>
    ))}
  </select>
);

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex h-8 border-b border-[#1A1E27]">
    <div className="flex w-24 shrink-0 items-center border-r border-[#1E222B] px-2 text-[11px] text-[#8E95A3]">
      {label}
    </div>
    <div className="relative min-w-0 flex-1 overflow-hidden">{children}</div>
  </div>
);

export const AudioPanel: React.FC<AudioPanelProps> = ({
  fps,
  durationInFrames,
  scannedDialog,
  onSeek,
}) => {
  const audio = useStore(audioStore);
  const urls = useStore(assetUrls);
  const cues = useStore(cueStore);
  const scenes = useStore(sceneStore);
  const [open, setOpen] = useState(true);
  const [selection, setSelection] = useState<Selection>(null);
  const [error, setError] = useState<string | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const total = durationInFrames / fps;
  const pct = (sec: number): string => `${(sec / Math.max(0.01, total)) * 100}%`;

  /** Satu entri per teks dialog: dari preview yang berjalan, ditambah hasil pembacaan code. */
  const lines = useMemo(() => {
    const map = new Map<string, { speaker?: string; start: number | null; end: number }>();
    for (const c of Object.values(cues)) {
      const prev = map.get(c.text);
      if (!prev || prev.start === null || c.startFrame < prev.start) {
        map.set(c.text, { speaker: c.speaker, start: c.startFrame, end: c.endFrame });
      }
    }
    for (const text of scannedDialog) if (!map.has(text)) map.set(text, { start: null, end: 0 });
    return [...map.entries()]
      .map(([text, v]) => ({ text, ...v }))
      .sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity));
  }, [cues, scannedDialog]);

  const withFile = async (file: File, use: (asset: AudioAsset) => void): Promise<void> => {
    setError(null);
    try {
      use(await importAudioFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const now = (): number => round(Math.min(playheadStore.get() / fps, Math.max(0, total - 0.1)));

  const setBacksound = (name: string, source: Backsound['source'], fileDurationSec: number, asset?: AudioAsset) => {
    update((a) => ({
      ...a,
      assets: asset ? addAsset(a, asset) : a.assets,
      backsound: {
        volume: a.backsound?.volume ?? 0.4,
        loop: a.backsound?.loop ?? true,
        fadeInSec: a.backsound?.fadeInSec ?? 0.5,
        fadeOutSec: a.backsound?.fadeOutSec ?? 1,
        name,
        source,
        fileDurationSec,
      },
    }));
    setSelection({ type: 'backsound' });
  };

  const addClip = (
    track: AudioClip['track'],
    name: string,
    source: AudioClip['source'],
    fileDurationSec: number,
    asset?: AudioAsset
  ) => {
    const clip: AudioClip = {
      id: uid(),
      track,
      name,
      source,
      fileDurationSec,
      startSec: now(),
      trimStartSec: 0,
      trimEndSec: fileDurationSec,
      volume: 1,
      ...(track === 'vo' ? { speaker: '', subtitle: '' } : {}),
    };
    update((a) => ({
      ...a,
      assets: asset ? addAsset(a, asset) : a.assets,
      clips: [...a.clips, clip],
    }));
    setSelection({ type: 'clip', id: clip.id });
  };

  const attachLine = (text: string, asset: AudioAsset) => {
    const voice: LineVoice = {
      assetId: asset.id,
      name: asset.name,
      fileDurationSec: asset.durationSec,
      trimStartSec: 0,
      trimEndSec: asset.durationSec,
      volume: audio.lines[text]?.volume ?? 1,
    };
    update((a) => ({ ...a, assets: addAsset(a, asset), lines: { ...a.lines, [text]: voice } }));
  };
  const patchLine = (text: string, patch: Partial<LineVoice>) =>
    update((a) => ({ ...a, lines: { ...a.lines, [text]: { ...a.lines[text], ...patch } } }));

  const startDrag = (e: React.PointerEvent, clip: AudioClip, mode: 'move' | 'start' | 'end') => {
    e.preventDefault();
    e.stopPropagation();
    setSelection({ type: 'clip', id: clip.id });
    const width = trackRef.current?.getBoundingClientRect().width ?? 1;
    const originX = e.clientX;
    const move = (ev: PointerEvent) => {
      const d = ((ev.clientX - originX) / width) * total;
      if (mode === 'move') {
        patchClip(clip.id, { startSec: round(clamp(clip.startSec + d, 0, Math.max(0, total - 0.1))) });
      } else if (mode === 'start') {
        const shift = clamp(
          d,
          Math.max(-clip.startSec, clip.source ? -clip.trimStartSec : -clip.startSec),
          clipLength(clip) - 0.1
        );
        patchClip(clip.id, {
          startSec: round(clip.startSec + shift),
          trimStartSec: clip.source ? round(clip.trimStartSec + shift) : 0,
          trimEndSec: clip.source ? clip.trimEndSec : round(clip.trimEndSec - shift),
        });
      } else {
        patchClip(clip.id, {
          trimEndSec: round(
            clamp(clip.trimEndSec + d, clip.trimStartSec + 0.1, clip.source ? clip.fileDurationSec : 600)
          ),
        });
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const removeSelected = () => {
    if (!selection) return;
    update((a) => {
      if (selection.type === 'backsound') return { ...a, backsound: null };
      if (selection.type === 'clip') return { ...a, clips: a.clips.filter((c) => c.id !== selection.id) };
      const rest = { ...a.lines };
      delete rest[selection.text];
      return { ...a, lines: rest };
    });
    if (selection.type !== 'line') setSelection(null);
  };

  const renderClip = (clip: AudioClip) => {
    const active = selection?.type === 'clip' && selection.id === clip.id;
    const missing = clip.source !== null && !resolveSource(clip.source, urls);
    const tone = missing
      ? 'border-red-500/70 bg-red-500/20 text-red-200'
      : clip.track === 'vo'
        ? 'border-sky-400/60 bg-sky-400/20 text-sky-100'
        : 'border-amber-400/60 bg-amber-400/20 text-amber-100';
    return (
      <div
        key={clip.id}
        role="button"
        tabIndex={0}
        aria-label={`${clip.name}, mulai ${clip.startSec} detik. Panah kiri/kanan untuk menggeser.`}
        title={missing ? `${clip.name}: file tidak ada di browser ini` : clip.name}
        onPointerDown={(e) => startDrag(e, clip, 'move')}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            const d = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.5 : 0.05);
            patchClip(clip.id, { startSec: round(clamp(clip.startSec + d, 0, total)) });
          } else if (e.key === 'Enter') setSelection({ type: 'clip', id: clip.id });
          else if (e.key === 'Delete') removeSelected();
        }}
        onFocus={() => setSelection({ type: 'clip', id: clip.id })}
        className={`absolute top-1 bottom-1 cursor-grab touch-none overflow-hidden border px-2 text-[11px] leading-[22px] whitespace-nowrap select-none ${tone} ${active ? 'z-10 ring-1 ring-white' : ''}`}
        style={{ left: pct(clip.startSec), width: pct(clipLength(clip)), minWidth: 10 }}
      >
        <span
          className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize bg-white/30"
          onPointerDown={(e) => startDrag(e, clip, 'start')}
        />
        {clip.subtitle || clip.name}
        <span
          className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize bg-white/30"
          onPointerDown={(e) => startDrag(e, clip, 'end')}
        />
      </div>
    );
  };

  const trimFields = (
    v: { trimStartSec: number; trimEndSec: number; fileDurationSec: number },
    patch: (p: { trimStartSec?: number; trimEndSec?: number }) => void
  ) => (
    <>
      <NumberField
        label="Potong awal (dtk)"
        value={v.trimStartSec}
        max={Math.max(0, v.trimEndSec - 0.1)}
        onChange={(n) => patch({ trimStartSec: n })}
      />
      <NumberField
        label="Potong akhir (dtk)"
        value={v.trimEndSec}
        min={v.trimStartSec + 0.1}
        max={v.fileDurationSec}
        onChange={(n) => patch({ trimEndSec: n })}
      />
    </>
  );

  const deleteButton = (label: string) => (
    <button type="button" className="wb-btn" onClick={removeSelected}>
      <Trash2 className="h-3.5 w-3.5" />
      {label}
    </button>
  );

  const inspector = (() => {
    if (selection?.type === 'backsound' && audio.backsound) {
      const b = audio.backsound;
      return (
        <>
          <span className="max-w-40 truncate pb-1.5 text-xs text-[#ECEEF2]">{b.name}</span>
          <VolumeField value={b.volume} onChange={(volume) => patchBacksound({ volume })} />
          <NumberField label="Fade in (dtk)" value={b.fadeInSec} max={20} onChange={(fadeInSec) => patchBacksound({ fadeInSec })} />
          <NumberField label="Fade out (dtk)" value={b.fadeOutSec} max={20} onChange={(fadeOutSec) => patchBacksound({ fadeOutSec })} />
          <label className="flex h-7 items-center gap-1.5 text-xs text-[#C7CCD6]">
            <input type="checkbox" checked={b.loop} onChange={(e) => patchBacksound({ loop: e.target.checked })} />
            Ulangi (loop)
          </label>
          {deleteButton('Hapus')}
        </>
      );
    }
    if (selection?.type === 'clip') {
      const c = audio.clips.find((x) => x.id === selection.id);
      if (!c) return null;
      return (
        <>
          <NumberField label="Mulai (dtk)" value={c.startSec} max={Math.max(0, total)} onChange={(startSec) => patchClip(c.id, { startSec })} />
          {c.source ? (
            trimFields(c, (p) => patchClip(c.id, p))
          ) : (
            <NumberField label="Lama (dtk)" value={clipLength(c)} min={0.2} onChange={(n) => patchClip(c.id, { trimStartSec: 0, trimEndSec: n })} />
          )}
          {c.source && <VolumeField value={c.volume} onChange={(volume) => patchClip(c.id, { volume })} />}
          {c.track === 'vo' && (
            <>
              <label className="flex flex-col gap-1">
                <span className="wb-label">Nama pembicara</span>
                <input className="wb-input w-28" value={c.speaker ?? ''} onChange={(e) => patchClip(c.id, { speaker: e.target.value })} />
              </label>
              <label className="flex min-w-48 flex-1 flex-col gap-1">
                <span className="wb-label">Subtitle (tampil selama klip)</span>
                <input className="wb-input w-full" value={c.subtitle ?? ''} placeholder="Tulis subtitle" onChange={(e) => patchClip(c.id, { subtitle: e.target.value })} />
              </label>
              {!c.source && (
                <UploadButton
                  label="Isi file VO"
                  onFile={(f) =>
                    void withFile(f, (asset) => {
                      update((a) => ({ ...a, assets: addAsset(a, asset) }));
                      patchClip(c.id, {
                        name: asset.name,
                        source: { type: 'upload', assetId: asset.id },
                        fileDurationSec: asset.durationSec,
                        trimStartSec: 0,
                        trimEndSec: asset.durationSec,
                      });
                    })
                  }
                />
              )}
            </>
          )}
          {deleteButton('Hapus')}
        </>
      );
    }
    if (selection?.type === 'line') {
      const v = audio.lines[selection.text];
      return (
        <>
          <span className="max-w-64 truncate pb-1.5 text-xs text-[#ECEEF2]" title={selection.text}>
            “{selection.text}”
          </span>
          <UploadButton
            primary={!v}
            label={v ? 'Ganti file VO' : 'Upload VO dialog ini'}
            onFile={(f) => void withFile(f, (asset) => attachLine(selection.text, asset))}
          />
          {v && (
            <>
              {trimFields(v, (p) => patchLine(selection.text, p))}
              <VolumeField value={v.volume} onChange={(volume) => patchLine(selection.text, { volume })} />
              {deleteButton('Lepas VO')}
            </>
          )}
        </>
      );
    }
    return (
      <span className="pb-1.5 text-xs text-[#8E95A3]">
        Pilih dialog, klip, atau backsound untuk mengaturnya. Suara baru masuk di posisi garis merah.
      </span>
    );
  })();

  return (
    <section aria-label="Panel audio" className="shrink-0 border-t border-[#222630] bg-[#0E1014]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1E222B] px-3 py-1.5">
        <button type="button" className="flex items-center gap-1.5 text-xs font-medium text-[#ECEEF2]" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          Audio
        </button>
        <span className="mx-1 h-4 w-px bg-[#282D38]" />
        <Music className="h-3.5 w-3.5 text-emerald-400" />
        <LibrarySelect
          label="Pilih backsound"
          placeholder="Backsound..."
          items={BACKSOUNDS}
          onPick={(i) => setBacksound(i.label, { type: 'builtin', path: i.path }, i.durationSec)}
        />
        <UploadButton label="Upload" onFile={(f) => void withFile(f, (a) => setBacksound(a.name, { type: 'upload', assetId: a.id }, a.durationSec, a))} />
        <span className="mx-1 h-4 w-px bg-[#282D38]" />
        <Volume2 className="h-3.5 w-3.5 text-amber-400" />
        <LibrarySelect
          label="Tambah sound effect"
          placeholder="Sound effect..."
          items={SFX}
          onPick={(i) => addClip('sfx', i.label, { type: 'builtin', path: i.path }, i.durationSec)}
        />
        <UploadButton label="Upload" onFile={(f) => void withFile(f, (a) => addClip('sfx', a.name, { type: 'upload', assetId: a.id }, a.durationSec, a))} />
        <span className="mx-1 h-4 w-px bg-[#282D38]" />
        <Mic className="h-3.5 w-3.5 text-sky-400" />
        <UploadButton label="Voice over" onFile={(f) => void withFile(f, (a) => addClip('vo', a.name, { type: 'upload', assetId: a.id }, a.durationSec, a))} />
        <button type="button" className="wb-btn" onClick={() => addClip('vo', 'Subtitle', null, 2)}>
          <Plus className="h-3.5 w-3.5" />
          Subtitle saja
        </button>
        <span className="flex-1" />
        <label className="flex items-center gap-1.5 text-xs text-[#C7CCD6]" title="Backsound otomatis mengecil saat ada voice over">
          <input
            type="checkbox"
            checked={audio.ducking.enabled}
            onChange={(e) => update((a) => ({ ...a, ducking: { ...a.ducking, enabled: e.target.checked } }))}
          />
          Kecilkan backsound saat VO
        </label>
        {audio.ducking.enabled && (
          <select
            aria-label="Volume backsound saat VO"
            className="wb-input"
            value={audio.ducking.level}
            onChange={(e) => update((a) => ({ ...a, ducking: { ...a.ducking, level: Number(e.target.value) } }))}
          >
            {[0, 0.1, 0.25, 0.4, 0.6].map((v) => (
              <option key={v} value={v}>
                jadi {v * 100}%
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-1.5 text-xs text-[#C7CCD6]">
          <input
            type="checkbox"
            checked={audio.showSubtitles}
            onChange={(e) => update((a) => ({ ...a, showSubtitles: e.target.checked }))}
          />
          Subtitle VO
        </label>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between border-b border-red-500/30 bg-[#170F12] px-3 py-1.5 text-xs text-red-200">
          {error}
          <button type="button" className="underline" onClick={() => setError(null)}>
            Tutup
          </button>
        </div>
      )}

      {open && (
        <>
          <div className="relative max-h-52 overflow-y-auto">
            <div className="flex h-6 border-b border-[#1E222B]">
              <div className="w-24 shrink-0 border-r border-[#1E222B]" />
              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label="Posisi video"
                aria-valuemin={0}
                aria-valuemax={round(total)}
                aria-valuenow={0}
                className="relative min-w-0 flex-1 cursor-pointer"
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onSeek(Math.round(((e.clientX - r.left) / r.width) * durationInFrames));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') onSeek(playheadStore.get() - 1);
                  if (e.key === 'ArrowRight') onSeek(playheadStore.get() + 1);
                }}
              >
                {Array.from({ length: Math.floor(total / Math.ceil(total / 20)) + 1 }, (_, i) => i * Math.ceil(total / 20)).map((s) => (
                  <span key={s} className="font-mono-tech absolute top-1 border-l border-[#2E3440] pl-1 text-[10px] text-[#7D8596]" style={{ left: pct(s) }}>
                    {s}s
                  </span>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 right-0 left-24 z-20">
                <Playhead totalFrames={durationInFrames} />
              </div>
              {scenes.length > 0 && (
                <Row label="Adegan">
                  {scenes.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      title={`${s.label}: klik untuk ke awal adegan`}
                      onClick={() => onSeek(s.startFrame)}
                      className="absolute top-1 bottom-1 overflow-hidden border border-[#323947] bg-[#1A1E27] px-1.5 text-left text-[11px] whitespace-nowrap text-[#C7CCD6] hover:bg-[#232936]"
                      style={{ left: pct(s.startFrame / fps), width: pct((s.endFrame - s.startFrame) / fps) }}
                    >
                      {s.label}
                    </button>
                  ))}
                </Row>
              )}
              {lines.length > 0 && (
                <Row label="Dialog">
                  {lines
                    .filter((l) => l.start !== null)
                    .map((l) => {
                      const has = Boolean(audio.lines[l.text]);
                      const active = selection?.type === 'line' && selection.text === l.text;
                      return (
                        <button
                          key={l.text}
                          type="button"
                          title={`${l.speaker ? `${l.speaker}: ` : ''}${l.text}`}
                          onClick={() => setSelection({ type: 'line', text: l.text })}
                          className={`absolute top-1 bottom-1 overflow-hidden border px-1.5 text-left text-[11px] whitespace-nowrap ${has ? 'border-sky-400/60 bg-sky-400/25 text-sky-50' : 'border-dashed border-[#4A5263] text-[#A1A7B3]'} ${active ? 'ring-1 ring-white' : ''}`}
                          style={{ left: pct((l.start ?? 0) / fps), width: pct((l.end - (l.start ?? 0)) / fps), minWidth: 14 }}
                        >
                          {has ? '' : '+ VO '}
                          {l.text}
                        </button>
                      );
                    })}
                </Row>
              )}
              <Row label="Voice over">{audio.clips.filter((c) => c.track === 'vo').map(renderClip)}</Row>
              <Row label="Sound effect">{audio.clips.filter((c) => c.track === 'sfx').map(renderClip)}</Row>
              <Row label="Backsound">
                {audio.backsound && (
                  <button
                    type="button"
                    onClick={() => setSelection({ type: 'backsound' })}
                    className={`absolute top-1 bottom-1 left-0 overflow-hidden border border-emerald-400/50 bg-emerald-400/15 px-2 text-left text-[11px] whitespace-nowrap text-emerald-100 ${selection?.type === 'backsound' ? 'ring-1 ring-white' : ''}`}
                    style={{ width: audio.backsound.loop ? '100%' : pct(Math.min(total, audio.backsound.fileDurationSec)) }}
                  >
                    {audio.backsound.name}
                    {audio.backsound.loop ? ' (loop)' : ''}
                  </button>
                )}
              </Row>
            </div>
          </div>
          {lines.some((l) => l.start === null) && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1E222B] px-3 py-1.5">
              <span className="wb-label">Dialog lain di code:</span>
              {lines
                .filter((l) => l.start === null)
                .slice(0, 12)
                .map((l) => (
                  <button key={l.text} type="button" className="wb-btn max-w-56 !justify-start overflow-hidden" title={l.text} onClick={() => setSelection({ type: 'line', text: l.text })}>
                    {audio.lines[l.text] ? '' : '+ VO '}
                    {l.text}
                  </button>
                ))}
            </div>
          )}
          <div className="flex min-h-14 flex-wrap items-end gap-3 border-t border-[#1E222B] px-3 py-2">{inspector}</div>
        </>
      )}
    </section>
  );
};

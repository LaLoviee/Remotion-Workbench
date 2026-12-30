import React, { useMemo, useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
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

interface AudioPanelProps {
  fps: number;
  durationInFrames: number;
  /** Teks dialog hasil pembacaan code, termasuk yang belum terdaftar lewat preview. */
  scannedDialog: string[];
}

const update = (fn: (a: AudioProject) => AudioProject): void => audioStore.set(fn);
const patchClip = (id: string, patch: Partial<AudioClip>): void =>
  update((a) => ({ ...a, clips: a.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
const patchBacksound = (patch: Partial<Backsound>): void =>
  update((a) => (a.backsound ? { ...a, backsound: { ...a.backsound, ...patch } } : a));
const patchLine = (text: string, patch: Partial<LineVoice>): void =>
  update((a) => ({ ...a, lines: { ...a.lines, [text]: { ...a.lines[text], ...patch } } }));
const round = (v: number): number => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const NumberField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}> = ({ label, value, min = 0, max = 600, onChange }) => (
  <label className="flex flex-col gap-1">
    <span className="wb-label">{label}</span>
    <input
      type="number"
      className="wb-input w-[4.5rem]"
      value={round(value)}
      min={round(min)}
      max={round(max)}
      step={0.1}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(clamp(v, min, max));
      }}
    />
  </label>
);

const VolumeField: React.FC<{ value: number; onChange: (v: number) => void }> = ({ value, onChange }) => (
  <label className="flex flex-col gap-1">
    <span className="wb-label">Volume {Math.round(value * 100)}%</span>
    <input
      type="range"
      min={0}
      max={1}
      step={0.01}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-7 w-24"
    />
  </label>
);

const UploadButton: React.FC<{ label: string; name?: string; onFile: (f: File) => void }> = ({
  label,
  name = label,
  onFile,
}) => {
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <>
      <button type="button" className="wb-btn" onClick={() => ref.current?.click()}>
        <Upload className="h-3.5 w-3.5" />
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg"
        hidden
        aria-label={name}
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

const Section: React.FC<{ title: string; actions?: React.ReactNode; children?: React.ReactNode }> = ({
  title,
  actions,
  children,
}) => (
  <section className="border-b border-[#1E222B] px-4 py-3.5">
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="mr-auto text-sm font-semibold">{title}</h2>
      {actions}
    </div>
    {children}
  </section>
);

const RemoveButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button type="button" className="wb-btn" aria-label={label} title={label} onClick={onClick}>
    <Trash2 className="h-3.5 w-3.5" />
  </button>
);

export const AudioPanel: React.FC<AudioPanelProps> = ({ fps, durationInFrames, scannedDialog }) => {
  const audio = useStore(audioStore);
  const urls = useStore(assetUrls);
  const cues = useStore(cueStore);
  const scenes = useStore(sceneStore);
  const [target, setTarget] = useState('kini');
  const [error, setError] = useState<string | null>(null);
  const total = durationInFrames / fps;

  /** Satu entri per teks dialog: dari preview yang berjalan, ditambah hasil pembacaan code. */
  const lines = useMemo(() => {
    const map = new Map<string, { speaker?: string; start: number }>();
    for (const c of Object.values(cues)) {
      const prev = map.get(c.text);
      if (!prev || c.startFrame < prev.start) map.set(c.text, { speaker: c.speaker, start: c.startFrame });
    }
    for (const text of scannedDialog) if (!map.has(text)) map.set(text, { start: Infinity });
    return [...map.entries()].map(([text, v]) => ({ text, ...v })).sort((a, b) => a.start - b.start);
  }, [cues, scannedDialog]);

  const withFile = async (file: File, use: (asset: AudioAsset) => void): Promise<void> => {
    setError(null);
    try {
      const asset = await importAudioFile(file);
      update((a) => ({ ...a, assets: [...a.assets, asset] }));
      use(asset);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const uploaded = (a: AudioAsset) => ({ type: 'upload' as const, assetId: a.id });
  const now = (): number => round(clamp(playheadStore.get() / fps, 0, Math.max(0, total - 0.1)));

  const setBacksound = (name: string, source: Backsound['source'], fileDurationSec: number) =>
    update((a) => ({
      ...a,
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

  const addClip = (track: AudioClip['track'], name: string, source: AudioClip['source'], length: number) => {
    const scene = target === 'kini' ? undefined : scenes[Number(target)];
    const clip: AudioClip = {
      id: uid(),
      track,
      name,
      source,
      fileDurationSec: length,
      startSec: scene ? round(scene.startFrame / fps) : now(),
      trimStartSec: 0,
      trimEndSec: length,
      volume: 1,
      ...(track === 'vo' ? { speaker: '', subtitle: '' } : {}),
    };
    update((a) => ({ ...a, clips: [...a.clips, clip] }));
  };
  const removeClip = (id: string) => update((a) => ({ ...a, clips: a.clips.filter((c) => c.id !== id) }));

  const attachLine = (text: string, asset: AudioAsset) =>
    update((a) => ({
      ...a,
      lines: {
        ...a.lines,
        [text]: {
          assetId: asset.id,
          name: asset.name,
          fileDurationSec: asset.durationSec,
          trimStartSec: 0,
          trimEndSec: asset.durationSec,
          volume: a.lines[text]?.volume ?? 1,
        },
      },
    }));

  const trimFields = (
    v: { trimStartSec: number; trimEndSec: number; fileDurationSec: number },
    patch: (p: { trimStartSec?: number; trimEndSec?: number }) => void
  ) => (
    <>
      <NumberField label="Potong awal" value={v.trimStartSec} max={Math.max(0, v.trimEndSec - 0.1)} onChange={(n) => patch({ trimStartSec: n })} />
      <NumberField label="Potong akhir" value={v.trimEndSec} min={v.trimStartSec + 0.1} max={v.fileDurationSec} onChange={(n) => patch({ trimEndSec: n })} />
    </>
  );

  const clipRow = (c: AudioClip) => (
    <li key={c.id} className="flex flex-col gap-2 border-t border-[#1E222B] py-3">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs" title={c.name}>
          {c.name}
          {c.source && !resolveSource(c.source, urls) && <span className="ml-2 text-red-300">file tidak ditemukan</span>}
        </span>
        <button type="button" className="wb-btn" onClick={() => patchClip(c.id, { startSec: now() })}>
          Pindah ke posisi video
        </button>
        <RemoveButton label={`Hapus ${c.name}`} onClick={() => removeClip(c.id)} />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <NumberField label="Mulai (dtk)" value={c.startSec} onChange={(startSec) => patchClip(c.id, { startSec })} />
        {c.source ? (
          trimFields(c, (p) => patchClip(c.id, p))
        ) : (
          <NumberField label="Lama (dtk)" value={clipLength(c)} min={0.2} onChange={(n) => patchClip(c.id, { trimStartSec: 0, trimEndSec: n })} />
        )}
        {c.source && <VolumeField value={c.volume} onChange={(volume) => patchClip(c.id, { volume })} />}
      </div>
      {c.track === 'vo' && (
        <div className="flex gap-2">
          <input className="wb-input w-28" aria-label="Nama pembicara" placeholder="Pembicara" value={c.speaker ?? ''} onChange={(e) => patchClip(c.id, { speaker: e.target.value })} />
          <input className="wb-input flex-1" aria-label="Subtitle" placeholder="Subtitle (boleh kosong)" value={c.subtitle ?? ''} onChange={(e) => patchClip(c.id, { subtitle: e.target.value })} />
        </div>
      )}
    </li>
  );

  const b = audio.backsound;
  const vo = audio.clips.filter((c) => c.track === 'vo');
  const sfx = audio.clips.filter((c) => c.track === 'sfx');
  const placement = (
    <select aria-label="Taruh suara di" className="wb-input" value={scenes[Number(target)] ? target : 'kini'} onChange={(e) => setTarget(e.target.value)}>
      <option value="kini">di posisi video</option>
      {scenes.map((s, i) => (
        <option key={i} value={i}>
          di adegan {s.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="h-full overflow-y-auto bg-[#0E1014]">
      {error && (
        <p role="alert" className="border-b border-red-500/30 bg-[#170F12] px-4 py-2 text-xs text-red-200">
          {error}
        </p>
      )}

      <Section
        title="Backsound"
        actions={
          <>
            <LibrarySelect label="Pilih backsound" placeholder="Pilih..." items={BACKSOUNDS} onPick={(i) => setBacksound(i.label, { type: 'builtin', path: i.path }, i.durationSec)} />
            <UploadButton label="Upload" name="Upload backsound" onFile={(f) => void withFile(f, (a) => setBacksound(a.name, uploaded(a), a.durationSec))} />
          </>
        }
      >
        {b && (
          <>
            <div className="mt-3 flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs">{b.name}</span>
              <RemoveButton label="Hapus backsound" onClick={() => update((a) => ({ ...a, backsound: null }))} />
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <VolumeField value={b.volume} onChange={(volume) => patchBacksound({ volume })} />
              <NumberField label="Fade in" value={b.fadeInSec} max={20} onChange={(fadeInSec) => patchBacksound({ fadeInSec })} />
              <NumberField label="Fade out" value={b.fadeOutSec} max={20} onChange={(fadeOutSec) => patchBacksound({ fadeOutSec })} />
              <label className="flex h-7 items-center gap-1.5 text-xs">
                <input type="checkbox" checked={b.loop} onChange={(e) => patchBacksound({ loop: e.target.checked })} />
                Ulangi
              </label>
              <label className="flex flex-col gap-1">
                <span className="wb-label">Saat ada suara VO</span>
                <select
                  className="wb-input"
                  value={audio.ducking.enabled ? audio.ducking.level : 1}
                  onChange={(e) => {
                    const level = Number(e.target.value);
                    update((a) => ({ ...a, ducking: level === 1 ? { ...a.ducking, enabled: false } : { enabled: true, level } }));
                  }}
                >
                  <option value={1}>tetap</option>
                  {[0.6, 0.4, 0.25, 0.1, 0].map((v) => (
                    <option key={v} value={v}>
                      kecilkan ke {v * 100}%
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
      </Section>

      {lines.length > 0 && (
        <Section title="Suara dialog">
          <ul className="mt-2">
            {lines.map((l) => {
              const v = audio.lines[l.text];
              return (
                <li key={l.text} className="flex flex-col gap-2 border-t border-[#1E222B] py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-xs leading-relaxed">
                      {l.speaker && <span className="mr-1.5 font-semibold text-[#FFB067]">{l.speaker}</span>}
                      {l.text}
                    </span>
                    <UploadButton label={v ? 'Ganti' : 'Upload suara'} name={`Suara untuk: ${l.text}`} onFile={(f) => void withFile(f, (a) => attachLine(l.text, a))} />
                    {v && (
                      <RemoveButton
                        label="Lepas suara"
                        onClick={() =>
                          update((a) => {
                            const rest = { ...a.lines };
                            delete rest[l.text];
                            return { ...a, lines: rest };
                          })
                        }
                      />
                    )}
                  </div>
                  {v && (
                    <div className="flex flex-wrap items-end gap-3">
                      <span className="max-w-32 truncate pb-1.5 text-xs text-emerald-300" title={v.name}>
                        {v.name}
                      </span>
                      {trimFields(v, (p) => patchLine(l.text, p))}
                      <VolumeField value={v.volume} onChange={(volume) => patchLine(l.text, { volume })} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section
        title="Sound effect"
        actions={
          <>
            <LibrarySelect label="Tambah sound effect" placeholder="Tambah..." items={SFX} onPick={(i) => addClip('sfx', i.label, { type: 'builtin', path: i.path }, i.durationSec)} />
            {placement}
            <UploadButton label="Upload" name="Upload sound effect" onFile={(f) => void withFile(f, (a) => addClip('sfx', a.name, uploaded(a), a.durationSec))} />
          </>
        }
      >
        {sfx.length > 0 && <ul className="mt-3">{sfx.map(clipRow)}</ul>}
      </Section>

      <Section
        title="Narasi & subtitle"
        actions={
          <>
            <button type="button" className="wb-btn" onClick={() => addClip('vo', 'Subtitle tanpa suara', null, 2)}>
              Subtitle saja
            </button>
            {placement}
            <UploadButton label="Upload" name="Upload narasi" onFile={(f) => void withFile(f, (a) => addClip('vo', a.name, uploaded(a), a.durationSec))} />
          </>
        }
      >
        {vo.length > 0 && (
          <>
            <label className="mt-3 flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={audio.showSubtitles} onChange={(e) => update((a) => ({ ...a, showSubtitles: e.target.checked }))} />
              Tampilkan subtitle di video
            </label>
            <ul className="mt-2">{vo.map(clipRow)}</ul>
          </>
        )}
      </Section>
    </div>
  );
};

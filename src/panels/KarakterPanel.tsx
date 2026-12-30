import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { authStore } from '../lib/supabase';
import { deleteCharacter, listCharacters, saveCharacter, type CharacterRow } from '../lib/projects';
import { AKSESORI, GAYA_BAJU, PALET, PRESETS, RAMBUT, SERAGAM, WAJAH } from '../roblox/naskah';

type Form = Record<string, string>;
const SELECTS: Array<[key: string, label: string, options: string[]]> = [
  ['gender', 'Gender', ['cewek', 'cowok']],
  ['preset', 'Dasar', PRESETS],
  ['rambut', 'Rambut', RAMBUT],
  ['warna_rambut', 'Warna rambut', PALET],
  ['gaya_baju', 'Gaya baju', GAYA_BAJU],
  ['baju', 'Warna baju', PALET],
  ['aksen', 'Warna aksen', PALET],
  ['celana', 'Warna celana', PALET],
  ['aksesori', 'Aksesori', AKSESORI],
  ['wajah', 'Wajah', WAJAH],
  ['seragam', 'Seragam', SERAGAM],
];

function toData(form: Form): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key] of SELECTS) {
    if (form[key]) out[key] = key === 'aksesori' ? [form[key]] : form[key];
  }
  return out;
}

export const KarakterPanel: React.FC<{
  onInsert: (name: string, data: Record<string, unknown>) => string | null;
}> = ({ onInsert }) => {
  const { user } = useStore(authStore);
  const [rows, setRows] = useState<CharacterRow[]>([]);
  const [name, setName] = useState('');
  const [form, setForm] = useState<Form>({ gender: 'cowok' });
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const run = useCallback(async (task: () => Promise<void>, done?: string) => {
    try {
      await task();
      if (done) setNote({ ok: true, text: done });
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : String(err) });
    }
  }, []);
  const refresh = useCallback(async () => setRows(await listCharacters()), []);

  useEffect(() => {
    if (user) void run(refresh);
    else setRows([]);
  }, [user, run, refresh]);

  const insert = (who: string, data: Record<string, unknown>) => {
    if (!who.trim()) return setNote({ ok: false, text: 'Isi nama karakter dulu.' });
    const problem = onInsert(who.trim(), data);
    setNote(problem ? { ok: false, text: problem } : { ok: true, text: `${who.trim()} masuk ke naskah JSON.` });
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0E1014] p-4">
      <div className="grid max-w-2xl grid-cols-2 gap-3 md:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="wb-label">Nama</span>
          <input className="wb-input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        {SELECTS.map(([key, label, options]) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="wb-label">{label}</span>
            <select className="wb-input" value={form[key] ?? ''} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}>
              <option value="">otomatis</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="wb-btn wb-btn-primary" onClick={() => insert(name, toData(form))}>
          Masukkan ke naskah
        </button>
        <button
          type="button"
          className="wb-btn"
          disabled={!user || !name.trim()}
          onClick={() =>
            void run(async () => {
              await saveCharacter(name.trim(), toData(form));
              await refresh();
            }, `${name.trim()} tersimpan.`)
          }
        >
          Simpan karakter
        </button>
        {!user && <span className="wb-label">Masuk dulu untuk menyimpan karakter.</span>}
      </div>
      {note && (
        <p role="status" className={`mt-2 text-xs ${note.ok ? 'text-emerald-300' : 'text-red-300'}`}>
          {note.text}
        </p>
      )}
      {rows.length > 0 && (
        <ul className="mt-5 max-w-2xl divide-y divide-[#1E222B] border-y border-[#1E222B]">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 truncate text-sm">{r.name}</span>
              <button
                type="button"
                className="wb-btn"
                onClick={() => {
                  setName(r.name);
                  const next: Form = {};
                  for (const [k, v] of Object.entries(r.data)) next[k] = Array.isArray(v) ? String(v[0] ?? '') : String(v);
                  setForm(next);
                }}
              >
                Ubah
              </button>
              <button type="button" className="wb-btn" onClick={() => insert(r.name, r.data)}>
                Masukkan
              </button>
              <button
                type="button"
                className="wb-btn"
                aria-label={`Hapus ${r.name}`}
                onClick={() => {
                  if (window.confirm(`Hapus karakter "${r.name}"?`)) {
                    void run(async () => {
                      await deleteCharacter(r.id);
                      await refresh();
                    });
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

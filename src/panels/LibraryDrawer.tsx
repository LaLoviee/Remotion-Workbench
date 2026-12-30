import React, { useCallback, useEffect, useState } from 'react';
import { Copy, FolderOpen, Trash2, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { authStore, signIn, signOut, signUp } from '../lib/supabase';
import {
  deleteItem,
  deleteRender,
  duplicateProject,
  listItems,
  listRenders,
  openItem,
  type ItemMeta,
  type RenderRow,
  type SavedItem,
} from '../lib/projects';

export type DrawerTab = 'projects' | 'templates' | 'renders';
const TABS: Array<[DrawerTab, string]> = [
  ['projects', 'Project'],
  ['templates', 'Template saya'],
  ['renders', 'Riwayat render'],
];

interface LibraryDrawerProps {
  tab: DrawerTab;
  onTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onOpen: (kind: 'projects' | 'templates', item: SavedItem) => void;
  onDeleted: (id: string) => void;
  currentId: string | null;
}

const when = (iso: string): string =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const SignInForm: React.FC = () => {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      if (mode === 'in') await signIn(email, password);
      else if (!(await signUp(email, password))) {
        setNote({ ok: true, text: 'Akun dibuat. Buka link konfirmasi di email kamu, lalu masuk.' });
        setMode('in');
      }
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 p-4">
      <p className="text-sm text-[#C7CCD6]">Masuk untuk menyimpan project, karakter, template, dan riwayat render.</p>
      <label className="flex flex-col gap-1">
        <span className="wb-label">Email</span>
        <input className="wb-input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="wb-label">Password</span>
        <input className="wb-input" type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <button type="submit" className="wb-btn wb-btn-primary" disabled={busy}>
        {mode === 'in' ? 'Masuk' : 'Buat akun'}
      </button>
      <button type="button" className="text-left text-xs text-[#C7CCD6] underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
        {mode === 'in' ? 'Belum punya akun? Buat akun' : 'Sudah punya akun? Masuk'}
      </button>
      {note && (
        <p role="status" className={`text-xs ${note.ok ? 'text-emerald-300' : 'text-red-300'}`}>
          {note.text}
        </p>
      )}
    </form>
  );
};

export const LibraryDrawer: React.FC<LibraryDrawerProps> = ({ tab, onTab, onClose, onOpen, onDeleted, currentId }) => {
  const auth = useStore(authStore);
  const [items, setItems] = useState<ItemMeta[] | null>(null);
  const [renders, setRenders] = useState<RenderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (task: () => Promise<unknown>) => {
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);
  const load = useCallback(async () => {
    if (tab === 'renders') setRenders(await listRenders());
    else setItems(await listItems(tab));
  }, [tab]);

  useEffect(() => {
    if (!auth.user) return;
    setItems(null);
    setRenders(null);
    void run(load);
  }, [auth.user, load, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const empty = (text: string) => <p className="p-4 text-sm text-[#8E95A3]">{text}</p>;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Simpanan saya" className="flex h-full w-full max-w-md flex-col border-l border-[#282D38] bg-[#111317]" onClick={(e) => e.stopPropagation()}>
        <div className="flex h-11 shrink-0 items-center border-b border-[#222630]">
          {auth.user ? (
            <div role="tablist" className="flex h-full flex-1">
              {TABS.map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => onTab(id)} className={`px-3.5 text-xs ${tab === id ? 'border-b-2 border-[#FF4D2E] text-white' : 'text-[#A1A7B3] hover:text-white'}`}>
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <span className="flex-1 px-4 text-xs font-medium">Akun</span>
          )}
          <button type="button" aria-label="Tutup" className="p-3 text-[#A1A7B3] hover:text-white" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && <p role="alert" className="border-b border-red-500/30 bg-[#170F12] px-4 py-2 text-xs text-red-200">{error}</p>}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {auth.status === 'loading' && empty('Memuat...')}
          {auth.status === 'off' &&
            empty('Database belum dihubungkan ke situs ini. Editor, preview, audio, dan render tetap bisa dipakai, dan draf terakhir tersimpan di browser ini.')}
          {auth.status === 'ready' && !auth.user && <SignInForm />}
          {auth.user && tab !== 'renders' && (
            <>
              {items === null && !error && empty('Memuat...')}
              {items?.length === 0 &&
                empty(tab === 'projects' ? 'Belum ada project. Klik Simpan di atas untuk membuat yang pertama.' : 'Belum ada template. Klik "Jadikan template" di atas untuk menyimpan komposisi ini sebagai titik mulai.')}
              <ul className="divide-y divide-[#1E222B]">
                {items?.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">
                        {item.name}
                        {item.id === currentId && <span className="ml-2 text-xs text-emerald-300">sedang dibuka</span>}
                      </div>
                      <div className="font-mono-tech text-[11px] text-[#7D8596]">{when(item.updated_at ?? item.created_at)}</div>
                    </div>
                    <button
                      type="button"
                      className="wb-btn"
                      onClick={() =>
                        void run(async () => {
                          onOpen(tab, await openItem(tab, item.id));
                          onClose();
                        })
                      }
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      {tab === 'projects' ? 'Buka' : 'Pakai'}
                    </button>
                    {tab === 'projects' && (
                      <button
                        type="button"
                        className="wb-btn"
                        title="Duplikat"
                        aria-label={`Duplikat ${item.name}`}
                        onClick={() =>
                          void run(async () => {
                            await duplicateProject(item.id);
                            await load();
                          })
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="wb-btn"
                      title="Hapus"
                      aria-label={`Hapus ${item.name}`}
                      onClick={() => {
                        if (!window.confirm(`Hapus "${item.name}"? Ini tidak bisa dibatalkan.`)) return;
                        void run(async () => {
                          await deleteItem(tab, item.id);
                          onDeleted(item.id);
                          await load();
                        });
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {auth.user && tab === 'renders' && (
            <>
              {renders === null && !error && empty('Memuat...')}
              {renders?.length === 0 && empty('Belum ada render.')}
              <ul className="divide-y divide-[#1E222B]">
                {renders?.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{r.file_name}</div>
                      <div className="font-mono-tech text-[11px] text-[#7D8596]">
                        {when(r.created_at)} · {r.width}×{r.height} · {(r.duration_in_frames / r.fps).toFixed(1)}s
                        {r.size_bytes ? ` · ${(r.size_bytes / 1024 / 1024).toFixed(1)} MB` : ''}
                      </div>
                      {r.status === 'error' && <div className="mt-0.5 text-xs text-red-300">Gagal: {r.error}</div>}
                    </div>
                    <button
                      type="button"
                      className="wb-btn"
                      aria-label={`Hapus riwayat ${r.file_name}`}
                      onClick={() =>
                        void run(async () => {
                          await deleteRender(r.id);
                          await load();
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              {renders && renders.length > 0 && empty('File MP4 langsung diunduh ke komputermu dan tidak disimpan di server.')}
            </>
          )}
        </div>
        {auth.user && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#222630] px-4 py-2.5 text-xs text-[#A1A7B3]">
            <span className="truncate">{auth.user.email}</span>
            <button type="button" className="wb-btn" onClick={() => void signOut()}>
              Keluar
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};

import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { uid } from '../lib/store';
import { assetUrls } from './audioStore';
import type { AudioAsset } from './types';

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

// File upload disimpan di IndexedDB supaya tidak hilang saat halaman dimuat ulang.
const DB_NAME = 'remotion-workbench';
const STORE = 'audio';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function getAssetBlob(id: string): Promise<Blob | null> {
  try {
    return ((await idb('readonly', (s) => s.get(id))) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function putAssetBlob(id: string, blob: Blob): Promise<void> {
  assetUrls.set((prev) => (prev[id] ? prev : { ...prev, [id]: URL.createObjectURL(blob) }));
  try {
    await idb('readwrite', (s) => s.put(blob, id));
  } catch {
    // Mode privat: file tetap bisa dipakai selama tab terbuka.
  }
}

async function readDuration(blob: Blob): Promise<number> {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
}

export async function importAudioFile(file: File): Promise<AudioAsset> {
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error(`"${file.name}" terlalu besar. Maksimal ${MAX_AUDIO_BYTES / 1024 / 1024} MB.`);
  }
  let durationSec = 0;
  try {
    durationSec = await readDuration(file);
  } catch {
    durationSec = 0;
  }
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(`"${file.name}" tidak bisa dibaca. Pakai file suara MP3 atau WAV.`);
  }
  const asset: AudioAsset = {
    id: uid(),
    name: file.name,
    mime: file.type || 'audio/mpeg',
    durationSec,
    sizeBytes: file.size,
  };
  await putAssetBlob(asset.id, file);
  return asset;
}

/** Siapkan URL untuk semua asset; yang tidak ada di browser ini diunduh lewat `download`. */
export async function hydrateAssets(
  assets: AudioAsset[],
  download?: (path: string) => Promise<Blob>
): Promise<string[]> {
  const missing: string[] = [];
  await Promise.all(
    assets.map(async (a) => {
      if (assetUrls.get()[a.id]) return;
      try {
        const blob =
          (await getAssetBlob(a.id)) ??
          (a.storagePath && download ? await download(a.storagePath) : null);
        if (blob) await putAssetBlob(a.id, blob);
        else missing.push(a.name);
      } catch {
        missing.push(a.name);
      }
    })
  );
  return missing;
}

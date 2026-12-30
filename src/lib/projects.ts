import { getAssetBlob } from '../audio/assets';
import { emptyAudio, type AudioAsset, type AudioProject } from '../audio/types';
import type { Naskah } from '../roblox/naskah';
import { db, requireUser } from './supabase';

export interface VideoSettings {
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  autoSyncDuration: boolean;
}

export interface WorkContent {
  code: string;
  naskah: Naskah | null;
  settings: VideoSettings;
  audio: AudioProject;
}

export interface SavedItem extends WorkContent {
  id: string;
  name: string;
  updated_at?: string;
  created_at: string;
}
export type ItemMeta = Pick<SavedItem, 'id' | 'name' | 'updated_at' | 'created_at'>;

export interface CharacterRow {
  id: string;
  name: string;
  data: Record<string, unknown>;
}

export interface RenderRow {
  id: string;
  file_name: string;
  status: 'done' | 'error';
  error: string | null;
  width: number;
  height: number;
  fps: number;
  duration_in_frames: number;
  size_bytes: number | null;
  elapsed_ms: number | null;
  created_at: string;
}

type Table = 'projects' | 'templates';

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function usedAssetIds(audio: AudioProject): Set<string> {
  const ids = new Set<string>();
  if (audio.backsound?.source.type === 'upload') ids.add(audio.backsound.source.assetId);
  for (const c of audio.clips) if (c.source?.type === 'upload') ids.add(c.source.assetId);
  for (const l of Object.values(audio.lines)) ids.add(l.assetId);
  return ids;
}

export function normalizeAudio(raw: unknown): AudioProject {
  return { ...emptyAudio(), ...((raw as Partial<AudioProject> | null) ?? {}) };
}

/** Upload file suara yang belum tersimpan, lalu kembalikan audio dengan storagePath terisi. */
async function uploadAssets(audio: AudioProject): Promise<AudioProject> {
  const user = requireUser();
  const used = usedAssetIds(audio);
  const assets: AudioAsset[] = [];
  for (const asset of audio.assets) {
    if (!used.has(asset.id)) continue;
    if (asset.storagePath) {
      assets.push(asset);
      continue;
    }
    const blob = await getAssetBlob(asset.id);
    if (!blob) throw new Error(`File "${asset.name}" tidak ada lagi di browser ini. Upload ulang dulu.`);
    const storagePath = `${user.id}/${asset.id}`;
    const { error } = await db()
      .storage.from('audio')
      .upload(storagePath, blob, { contentType: asset.mime, upsert: true });
    if (error) throw new Error(`Gagal menyimpan "${asset.name}": ${error.message}`);
    check(
      await db().from('audio_assets').upsert({
        id: asset.id,
        name: asset.name,
        mime: asset.mime,
        duration_sec: asset.durationSec,
        size_bytes: asset.sizeBytes,
        storage_path: storagePath,
      })
    );
    assets.push({ ...asset, storagePath });
  }
  return { ...audio, assets };
}

export async function downloadAsset(path: string): Promise<Blob> {
  const { data, error } = await db().storage.from('audio').download(path);
  if (error || !data) throw new Error(error?.message ?? 'File tidak ditemukan');
  return data;
}

export async function saveItem(
  table: Table,
  id: string | null,
  name: string,
  content: WorkContent
): Promise<{ id: string; audio: AudioProject }> {
  requireUser();
  const audio = await uploadAssets(content.audio);
  const row = {
    name: name.trim() || 'Tanpa judul',
    code: content.code,
    naskah: content.naskah,
    settings: content.settings,
    audio,
  };
  const query = id
    ? db().from(table).update(row).eq('id', id).select('id').single()
    : db().from(table).insert(row).select('id').single();
  return { id: check<{ id: string }>(await query).id, audio };
}

export async function listItems(table: Table): Promise<ItemMeta[]> {
  const stamp = table === 'projects' ? 'updated_at' : 'created_at';
  const columns = table === 'projects' ? 'id,name,created_at,updated_at' : 'id,name,created_at';
  return check(
    await db().from(table).select(columns).order(stamp, { ascending: false }).limit(200)
  ) as unknown as ItemMeta[];
}

export async function openItem(table: Table, id: string): Promise<SavedItem> {
  const row = check(await db().from(table).select('*').eq('id', id).single()) as SavedItem;
  return { ...row, audio: normalizeAudio(row.audio) };
}

export async function duplicateProject(id: string): Promise<void> {
  const p = await openItem('projects', id);
  check(
    await db().from('projects').insert({
      name: `${p.name} (salinan)`.slice(0, 120),
      code: p.code,
      naskah: p.naskah,
      settings: p.settings,
      audio: p.audio,
    })
  );
}

/** Hapus project/template, lalu file suara yang tidak dipakai lagi di tempat lain. */
export async function deleteItem(table: Table, id: string): Promise<void> {
  const item = await openItem(table, id);
  check(await db().from(table).delete().eq('id', id));
  if (item.audio.assets.length === 0) return;
  const rest = await Promise.all(
    (['projects', 'templates'] as const).map(
      async (t) => check(await db().from(t).select('audio')) as Array<{ audio: AudioProject }>
    )
  );
  const stillUsed = new Set(rest.flat().flatMap((r) => (r.audio?.assets ?? []).map((a) => a.id)));
  const orphan = item.audio.assets.filter((a) => a.storagePath && !stillUsed.has(a.id));
  if (orphan.length === 0) return;
  await db().storage.from('audio').remove(orphan.map((a) => a.storagePath as string));
  check(await db().from('audio_assets').delete().in('id', orphan.map((a) => a.id)));
}

export async function listCharacters(): Promise<CharacterRow[]> {
  return check(await db().from('characters').select('id,name,data').order('name')) as CharacterRow[];
}
export async function saveCharacter(name: string, data: Record<string, unknown>): Promise<void> {
  const user = requireUser();
  check(
    await db()
      .from('characters')
      .upsert({ user_id: user.id, name, data }, { onConflict: 'user_id,name' })
  );
}
export async function deleteCharacter(id: string): Promise<void> {
  check(await db().from('characters').delete().eq('id', id));
}

export async function listRenders(): Promise<RenderRow[]> {
  return check(
    await db().from('render_history').select('*').order('created_at', { ascending: false }).limit(100)
  ) as RenderRow[];
}
export async function addRender(
  row: Omit<RenderRow, 'id' | 'created_at'> & { project_id: string | null }
): Promise<void> {
  check(await db().from('render_history').insert(row));
}
export async function deleteRender(id: string): Promise<void> {
  check(await db().from('render_history').delete().eq('id', id));
}

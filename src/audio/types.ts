/** Sumber suara: file bawaan (public/audio) atau file yang diupload pengguna. */
export type AudioSource = { type: 'builtin'; path: string } | { type: 'upload'; assetId: string };

export interface AudioAsset {
  id: string;
  name: string;
  mime: string;
  durationSec: number;
  sizeBytes: number;
  /** Terisi setelah file tersimpan di Supabase Storage. */
  storagePath?: string;
}

export interface AudioClip {
  id: string;
  track: 'vo' | 'sfx';
  name: string;
  /** null = hanya subtitle, belum ada file suara. */
  source: AudioSource | null;
  /** Panjang asli file (detik). */
  fileDurationSec: number;
  startSec: number;
  trimStartSec: number;
  trimEndSec: number;
  volume: number;
  speaker?: string;
  subtitle?: string;
}

export interface Backsound {
  name: string;
  source: AudioSource;
  fileDurationSec: number;
  volume: number;
  loop: boolean;
  fadeInSec: number;
  fadeOutSec: number;
}

/** File VO yang ditempel ke satu dialog di TSX / naskah JSON (kunci = teks dialog). */
export interface LineVoice {
  assetId: string;
  name: string;
  fileDurationSec: number;
  trimStartSec: number;
  trimEndSec: number;
  volume: number;
}

export interface AudioProject {
  backsound: Backsound | null;
  clips: AudioClip[];
  lines: Record<string, LineVoice>;
  assets: AudioAsset[];
  ducking: { enabled: boolean; level: number };
  showSubtitles: boolean;
}

export const emptyAudio = (): AudioProject => ({
  backsound: null,
  clips: [],
  lines: {},
  assets: [],
  ducking: { enabled: true, level: 0.25 },
  showSubtitles: true,
});

export const lineKey = (text: string): string => text.trim().replace(/\s+/g, ' ');
export const clipLength = (c: { trimStartSec: number; trimEndSec: number }): number =>
  Math.max(0.05, c.trimEndSec - c.trimStartSec);

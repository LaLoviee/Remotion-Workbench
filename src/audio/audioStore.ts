import { createStore } from '../lib/store';
import { clipLength, emptyAudio, type AudioProject, type AudioSource } from './types';

export const audioStore = createStore<AudioProject>(emptyAudio());

/** assetId -> blob URL yang siap diputar. */
export const assetUrls = createStore<Record<string, string>>({});

export function resolveSource(
  source: AudioSource | null,
  urls: Record<string, string>
): string | null {
  if (!source) return null;
  return source.type === 'builtin' ? source.path : (urls[source.assetId] ?? null);
}

/** Dialog yang sedang terdaftar dari TSX / naskah, dengan posisi absolut di video. */
export interface VoiceCue {
  id: string;
  text: string;
  speaker?: string;
  startFrame: number;
  endFrame: number;
  hasVoice: boolean;
  /** Ikut menentukan durasi AUTO. */
  extendsDuration: boolean;
}

export interface SceneMark {
  label: string;
  startFrame: number;
  endFrame: number;
}

export const cueStore = createStore<Record<string, VoiceCue>>({});
export const sceneStore = createStore<SceneMark[]>([]);
/** Total durasi yang diminta komponen (mis. useAutoVoiceTimeline, RobloxScene). */
export const totalsStore = createStore<Record<string, number>>({});

export function registerCue(cue: VoiceCue): void {
  cueStore.set((prev) => {
    const old = prev[cue.id];
    if (
      old &&
      old.text === cue.text &&
      old.speaker === cue.speaker &&
      old.startFrame === cue.startFrame &&
      old.endFrame === cue.endFrame &&
      old.hasVoice === cue.hasVoice &&
      old.extendsDuration === cue.extendsDuration
    ) {
      return prev;
    }
    return { ...prev, [cue.id]: cue };
  });
}

export function registerTotal(id: string, frames: number): void {
  totalsStore.set((prev) => (prev[id] === frames ? prev : { ...prev, [id]: frames }));
}

export function registerScenes(scenes: SceneMark[]): void {
  sceneStore.set((prev) => (JSON.stringify(prev) === JSON.stringify(scenes) ? prev : scenes));
}

/** Dipanggil setiap kali code baru diterapkan. */
export function resetRegistrations(): void {
  cueStore.set({});
  totalsStore.set({});
  sceneStore.set([]);
}

export function getRequiredFrames(
  audio: AudioProject,
  cues: Record<string, VoiceCue>,
  totals: Record<string, number>,
  fps: number
): number | null {
  let max = 0;
  for (const c of Object.values(cues)) if (c.extendsDuration) max = Math.max(max, c.endFrame);
  for (const t of Object.values(totals)) max = Math.max(max, t);
  for (const c of audio.clips) {
    if (c.track === 'vo') max = Math.max(max, Math.ceil((c.startSec + clipLength(c) + 0.4) * fps));
  }
  return max > 0 ? Math.ceil(max) : null;
}

const ATTACK_SEC = 0.2;
const RELEASE_SEC = 0.5;

/** Pengali volume backsound (1 = normal, `level` = saat ada VO). */
export function duckGain(
  frame: number,
  fps: number,
  intervals: Array<[number, number]>,
  level: number
): number {
  let amount = 0;
  for (const [start, end] of intervals) {
    const before = 1 - (start - frame) / (ATTACK_SEC * fps);
    const after = 1 - (frame - end) / (RELEASE_SEC * fps);
    amount = Math.max(amount, Math.min(1, Math.max(0, Math.min(before, after))));
  }
  return 1 - amount * (1 - level);
}

export function voiceIntervals(
  audio: AudioProject,
  cues: Record<string, VoiceCue>,
  fps: number
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const c of audio.clips) {
    if (c.track === 'vo' && c.source && c.volume > 0) {
      out.push([c.startSec * fps, (c.startSec + clipLength(c)) * fps]);
    }
  }
  for (const c of Object.values(cues)) if (c.hasVoice) out.push([c.startFrame, c.endFrame]);
  return out;
}

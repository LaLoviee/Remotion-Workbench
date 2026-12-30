import { createStore } from '../lib/store';

/** Frame yang sedang ditampilkan player. Dipisah dari App supaya tidak me-render ulang semuanya. */
export const playheadStore = createStore(0);

/** Mutu gambar preview roblox-hd. MP4 selalu dirender dengan mutu penuh. */
export type PreviewQuality = 'cepat' | 'tajam';
const KEY = 'workbench.preview';
const saved = (): PreviewQuality => {
  try {
    return window.localStorage.getItem(KEY) === 'tajam' ? 'tajam' : 'cepat';
  } catch {
    return 'cepat';
  }
};
export const qualityStore = createStore<PreviewQuality>(saved());
export function setQuality(q: PreviewQuality): void {
  qualityStore.set(q);
  try {
    window.localStorage.setItem(KEY, q);
  } catch {
    // Mode privat: pilihan berlaku selama tab terbuka.
  }
}

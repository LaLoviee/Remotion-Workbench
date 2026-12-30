import { createStore } from '../lib/store';
import { cari, lengkapiDialog, pakaiPeta, PUSTAKA, siapkanPeta } from './dunia';

export interface Dialog {
  mulai: number;
  selesai: number;
  teks: string;
  /** Nomor kalimat dari daftar `dialog` milik karakter, pengganti `teks`. */
  kata?: number;
  nama?: string;
  warna?: string;
}
export interface Adegan {
  durasi?: number;
  lokasi?: string;
  tempat?: string;
  waktu?: string;
  cuaca?: string;
  kamera?: Record<string, unknown>;
  aktor?: Array<Record<string, unknown>>;
  dialog?: Array<Partial<Dialog> & Pick<Dialog, 'mulai' | 'selesai'>>;
  [key: string]: unknown;
}
export interface Naskah {
  judul?: string;
  karakter?: Record<string, Record<string, unknown>>;
  adegan: Adegan[];
  [key: string]: unknown;
}

/** Naskah JSON milik project yang sedang dibuka (dipakai <RobloxScene /> tanpa prop). */
export const naskahStore = createStore<Naskah | null>(null);

export const PRESETS = Object.keys(PUSTAKA);
export const GAYA_BAJU = ['kaos', 'kemeja', 'hoodie', 'overall', 'kardigan', 'tunik', 'rompi'];
export const AKSESORI = [
  'caping', 'peci', 'topi', 'bando', 'pita', 'bunga', 'headphone', 'celemek', 'selempang', 'ikat_kepala',
];
export const PALET = [
  'bata', 'kunyit', 'daun', 'nila', 'terakota', 'krem', 'manggis', 'toska', 'langit', 'melati', 'arang',
  'jambu', 'kopi', 'abu',
];
export const RAMBUT = [
  'bob', 'ponytail', 'twin_tail', 'ombak', 'kepang', 'cepol', 'pixie', 'hime', 'hijab', 'acak',
  'undercut', 'ikal', 'cepak', 'man_bun', 'belah_tengah', 'gondrong', 'jabrik',
];
export const WAJAH = [
  'SARI', 'DEWI', 'YUNA', 'RINI', 'TARI', 'MIRA', 'OMA', 'NANDA', 'BUDI', 'REZA', 'AGUS', 'HADI',
  'JOKO', 'KEVIN', 'KAKEK', 'DODI',
];
export const SERAGAM = ['sd', 'smp', 'sma', 'pramuka'];
export const LOKASI = ['desa', 'sawah', 'kota', 'kelas', 'studio'];
const KENDARAAN = ['matic_retro', 'matic_sport', 'matic_bulat', 'bebek', 'speda', 'mobil', 'angkot', 'bus'];
const TANPA_PENGENDARA = ['mobil', 'angkot', 'bus'];

/** Kesalahan yang membuat engine crash atau hasilnya diam-diam salah (setelah lengkapiDialog). */
function periksaIsi(input: unknown): string[] {
  const errors: string[] = [];
  const n = input as Naskah;
  const cast = n.karakter ?? {};
  for (const [name, c] of Object.entries(cast)) {
    if (c?.preset !== undefined && !cari(PUSTAKA, c.preset)) {
      errors.push(`Karakter "${name}": preset "${String(c.preset)}" tidak ada. Pilih ${PRESETS.join(', ')}.`);
    }
  }
  n.adegan.forEach((a, i) => {
    const at = `Adegan ${i + 1}`;
    const dur = a.durasi ?? 2;
    if (typeof dur !== 'number' || !(dur > 0)) errors.push(`${at}: "durasi" harus angka lebih dari 0.`);
    if (a.lokasi !== undefined && !LOKASI.includes(a.lokasi)) {
      errors.push(`${at}: lokasi "${a.lokasi}" tidak ada. Pilih ${LOKASI.join(', ')}.`);
    }
    for (const act of a.aktor ?? []) {
      const veh = act.kendaraan as string | undefined;
      if (veh !== undefined && !KENDARAAN.includes(veh)) {
        errors.push(`${at}: kendaraan "${veh}" tidak ada. Pilih ${KENDARAAN.join(', ')}.`);
      }
      if (!(veh && TANPA_PENGENDARA.includes(veh)) && !cast[String(act.nama)]) {
        errors.push(`${at}: aktor "${String(act.nama)}" belum ada di "karakter".`);
      }
    }
    if (a.tempat !== undefined && !pakaiPeta(a)) {
      errors.push(`${at}: "tempat" hanya berlaku untuk lokasi desa dan kota.`);
    }
    const lines = [...(a.dialog ?? [])].sort((x, y) => x.mulai - y.mulai);
    lines.forEach((d, k) => {
      if (typeof d.mulai !== 'number' || typeof d.selesai !== 'number' || d.selesai <= d.mulai) {
        errors.push(`${at}: dialog "${d.teks ?? ''}" butuh "mulai" dan "selesai" yang benar.`);
      } else if (k > 0 && d.mulai < lines[k - 1].selesai) {
        errors.push(`${at}: dialog "${d.teks}" bertumpuk dengan dialog sebelumnya.`);
      }
      if (typeof d.teks !== 'string' || !d.teks.trim()) errors.push(`${at}: ada dialog tanpa "teks".`);
    });
  });
  return errors;
}

/**
 * Sesuaikan naskah dengan file VO: lama subtitle = lama VO, dialog berikutnya digeser bila perlu,
 * dan adegan diperpanjang kalau VO lebih panjang dari durasinya.
 */
function ikutiVo(n: Naskah, voiceSeconds: (text: string) => number | null): void {
  for (const a of n.adegan) {
    a.durasi = a.durasi ?? 2;
    let cursor = 0;
    let voiced = false;
    a.dialog = [...(a.dialog ?? [])].sort((x, y) => x.mulai - y.mulai);
    for (const d of a.dialog) {
      const len = voiceSeconds(d.teks ?? '');
      const span = len ?? d.selesai - d.mulai;
      voiced = voiced || len !== null;
      if (voiced) d.mulai = Math.max(d.mulai, cursor);
      d.selesai = d.mulai + span;
      cursor = d.selesai + 0.1;
    }
    if (voiced) a.durasi = Math.max(a.durasi, cursor + 0.2);
  }
}

/** Naskah mentah -> naskah siap engine (karakter pustaka, durasi VO, posisi & rute desa/kota). */
export function siapkanNaskah(
  source: unknown,
  voiceSeconds: (text: string) => number | null = () => null
): { script: Naskah; errors: string[] } {
  const kosong: Naskah = { adegan: [] };
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return { script: kosong, errors: ['Naskah harus berupa object JSON { ... }.'] };
  }
  const script = structuredClone(source) as Naskah;
  if (
    !Array.isArray(script.adegan) ||
    script.adegan.length === 0 ||
    script.adegan.some((a) => !a || typeof a !== 'object')
  ) {
    return { script: kosong, errors: ['"adegan" harus berisi minimal satu adegan.'] };
  }
  const errors: string[] = [];
  const lapor = (path: string, pesan: string) => void errors.push(`${path}: ${pesan}`);
  lengkapiDialog(script, lapor);
  errors.push(...periksaIsi(script));
  if (errors.length > 0) return { script, errors };
  ikutiVo(script, voiceSeconds);
  siapkanPeta(script, lapor);
  return { script, errors };
}

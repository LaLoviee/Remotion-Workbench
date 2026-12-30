import type { CodeTemplate } from './types';
import { CLASSIC_TEMPLATES } from './classic';
import robloxCerita from './sources/roblox-cerita.tsx.txt?raw';
import robloxJson from './sources/roblox-json.tsx.txt?raw';
import robloxTenun from './sources/roblox-tenun.tsx.txt?raw';
import desaKeliling from '../roblox/contoh/desa_keliling.json';
import desaTempat from '../roblox/contoh/desa_tempat.json';
import kotaTempat from '../roblox/contoh/kota_tempat.json';
import hujanBerdua from '../roblox/contoh/hujan_berdua.json';
import lariHujan from '../roblox/contoh/lari_hujan.json';
import pegangBarang from '../roblox/contoh/pegang_barang.json';
import kotaKendaraan from '../roblox/contoh/kota_kendaraan.json';
import kelasRamai from '../roblox/contoh/kelas_ramai.json';

export type { CodeTemplate } from './types';

const vertical = {
  recommendedWidth: 1080,
  recommendedHeight: 1920,
  recommendedFps: 30,
  group: 'roblox' as const,
};

export const NASKAH_EXAMPLES: Array<{ label: string; data: unknown }> = [
  { label: 'Kaus kaki hilang (desa)', data: desaKeliling },
  { label: 'Tempat di desa', data: desaTempat },
  { label: 'Tempat di kota', data: kotaTempat },
  { label: 'Hujan berdua', data: hujanBerdua },
  { label: 'Lari hujan', data: lariHujan },
  { label: 'Pegang barang', data: pegangBarang },
  { label: 'Kota & kendaraan', data: kotaKendaraan },
  { label: 'Kelas ramai', data: kelasRamai },
];

export const ROBLOX_JSON_CODE = robloxJson;

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    ...vertical,
    id: 'roblox-cerita',
    label: 'Roblox-HD: Hampir Terlambat',
    description: 'Karakter jalan di desa, berdialog, lalu pindah ke warung dan kelas.',
    recommendedFrames: 342,
    code: robloxCerita,
  },
  {
    ...vertical,
    id: 'roblox-json',
    label: 'Roblox-HD: dari Naskah JSON',
    description: 'Adegan dibaca dari tab Naskah JSON.',
    recommendedFrames: 294,
    code: robloxJson,
    naskah: desaKeliling,
  },
  {
    ...vertical,
    id: 'roblox-tenun',
    label: 'Roblox Tenun: satu file TSX + AutoVoice',
    description: 'File .tsx mandiri dengan three.js, karakter bermotif tenun, dan dialog AutoVoice.',
    recommendedFrames: 360,
    code: robloxTenun,
  },
  ...CLASSIC_TEMPLATES.map((t) => ({ ...t, group: 'umum' as const })),
];

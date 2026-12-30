export interface LibraryItem {
  path: string;
  label: string;
  durationSec: number;
}

const bs = (id: string, label: string, durationSec: number): LibraryItem => ({
  path: `/audio/backsound/${id}.mp3`,
  label,
  durationSec,
});
const fx = (id: string, label: string, durationSec: number): LibraryItem => ({
  path: `/audio/sfx/${id}.mp3`,
  label,
  durationSec,
});

// Semua suara disintesis oleh scripts/build-audio-library.py (orisinal, bebas dipakai).
export const BACKSOUNDS: LibraryItem[] = [
  bs('ceria', 'Ceria', 16.55),
  bs('lucu', 'Lucu', 14.54),
  bs('petualangan', 'Petualangan', 15.48),
  bs('santai', 'Santai', 24.61),
  bs('sedih', 'Sedih', 29.09),
  bs('tegang', 'Tegang', 20.86),
];

export const SFX: LibraryItem[] = [
  fx('langkah-kaki', 'Langkah kaki', 1.9),
  fx('lari', 'Lari', 1.56),
  fx('pintu-buka', 'Pintu dibuka', 0.99),
  fx('pintu-tutup', 'Pintu ditutup', 0.54),
  fx('ketuk-pintu', 'Ketuk pintu', 0.73),
  fx('notifikasi', 'Notifikasi', 1.14),
  fx('ding', 'Ding', 1.54),
  fx('pop', 'Pop', 0.15),
  fx('whoosh', 'Whoosh', 0.54),
  fx('boing', 'Boing (lucu)', 0.62),
  fx('gagal-lucu', 'Gagal (lucu)', 1.64),
  fx('kaget', 'Kaget', 0.94),
  fx('berhasil', 'Berhasil', 1.22),
  fx('tepuk-tangan', 'Tepuk tangan', 2.03),
  fx('bel-sekolah', 'Bel sekolah', 2.03),
  fx('klakson', 'Klakson', 0.6),
  fx('petir', 'Petir', 2.42),
  fx('hujan', 'Hujan', 3.6),
  fx('burung', 'Burung', 2.24),
];

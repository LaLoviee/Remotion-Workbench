/**
 * Peta desa dan kota roblox-hd: posisi, tabrakan, dan rute jalan kaki.
 * Port dari scripts/dunia.py milik skill roblox-hd; hasilnya dicocokkan lewat scripts/uji-dunia.sh.
 */
import petaDesa from './data/peta.json';
import petaKota from './data/peta_kota.json';
import pustakaJson from './data/karakter.json';

type Titik = [number, number];
type Obj = [string, number, number, number, number, string];
type Kotak = [number, number, number, number, number, number];
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;
export type Lapor = (path: string, pesan: string) => void;

const PETA: Record<string, Any> = { desa: petaDesa as Any, kota: petaKota as Any };
export const PUSTAKA = pustakaJson as Record<string, Any>;
export const TEMPAT: Record<string, string[]> = {
  desa: Object.keys(PETA.desa.tempat),
  kota: Object.keys(PETA.kota.tempat),
};

const BADAN = 0.5;
const SEL = 0.5;
const BATAS = 58;
const LAJU: Record<string, number> = { jalan: 1.35, lari: 3.4 };

/** Pembulatan ala Python (setengah ke genap) supaya hasil sama persis. */
const bulat = (v: number, digit = 0): number => {
  const f = 10 ** digit;
  const x = v * f;
  const r = Math.round(x);
  const hasil = Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
  return hasil / f;
};
const isObj = (v: unknown): v is Any => typeof v === 'object' && v !== null && !Array.isArray(v);
export const cari = (d: Any, nama: unknown): string | undefined =>
  typeof nama === 'string' ? Object.keys(d).find((k) => k.toLowerCase() === nama.toLowerCase()) : undefined;

function keDunia(t: Any, x: number, z: number): Titik {
  const c = Math.cos(t.hadap);
  const s = Math.sin(t.hadap);
  return [t.pos[0] + x * c + z * s, t.pos[1] - x * s + z * c];
}
function jarakKotak(k: Kotak, x: number, z: number): number {
  const [cx, cz, hx, hz, r] = k;
  const dx = x - cx;
  const dz = z - cz;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return Math.hypot(
    Math.max(0, Math.abs(dx * c - dz * s) - hx),
    Math.max(0, Math.abs(dx * s + dz * c) - hz)
  );
}
const acak = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const mod = (a: number, b: number): number => ((a % b) + b) % b;

type Simpul = [number, number, number];
const lebihKecil = (a: Simpul, b: Simpul): boolean =>
  a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2];
class Antrean {
  private h: Simpul[] = [];
  get panjang() {
    return this.h.length;
  }
  masuk(v: Simpul) {
    const h = this.h;
    let i = h.push(v) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!lebihKecil(h[i], h[p])) break;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
  }
  keluar(): Simpul {
    const h = this.h;
    const top = h[0];
    const last = h.pop() as Simpul;
    if (h.length > 0) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        let m = i;
        if (l < h.length && lebihKecil(h[l], h[m])) m = l;
        if (l + 1 < h.length && lebihKecil(h[l + 1], h[m])) m = l + 1;
        if (m === i) break;
        [h[i], h[m]] = [h[m], h[i]];
        i = m;
      }
    }
    return top;
  }
}

class Dunia {
  peta: Any;
  tempat: Record<string, Any>;
  obj: Obj[] = [];
  kotak: Kotak[] = [];
  lebar: number;
  private g: Map<string, number> | null = null;
  private memoBiaya = new Map<string, number>();
  private memoRute = new Map<string, Titik[] | null>();

  constructor(public lokasi: string) {
    const p = (this.peta = PETA[lokasi]);
    this.tempat = p.tempat;
    this.lebar = p.jalan.setengah_lebar;
    const lengkap = (o: any[]): [string, number, number, number, number] =>
      [...o, ...[0, 1].slice(o.length - 3)].slice(0, 5) as any;
    for (const [n, t] of Object.entries(this.tempat)) {
      const pagar = (t.pagar ?? []).flatMap((q: number[]) =>
        Dunia.pagar(q[0], q[1], q[2], q[3], (q as any[])[4] ?? t.jenis_pagar ?? 'pagar')
      );
      for (const o of [...t.obj, ...pagar]) {
        const [j, x, z, r, s] = lengkap(o);
        const [wx, wz] = keDunia(t, x, z);
        this.taruh(n, j, wx, wz, r + t.hadap, s);
      }
    }
    for (const o of p.luar) {
      const [j, x, z, r, s] = lengkap(o);
      this.taruh('luar', j, x, z, r, s);
    }
    this.hijaukan();
  }

  private static pagar(x1: number, z1: number, x2: number, z2: number, jenis: string): any[][] {
    const L = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, bulat(L / 1.7));
    return Array.from({ length: n }, (_, i) => [
      jenis,
      x1 + ((x2 - x1) * (i + 0.5)) / n,
      z1 + ((z2 - z1) * (i + 0.5)) / n,
      -Math.atan2(z2 - z1, x2 - x1),
      L / n / 1.7,
    ]);
  }
  private taruh(milik: string, j: string, x: number, z: number, r: number, s: number) {
    const c = Math.cos(r);
    const q = Math.sin(r);
    const i = this.obj.length;
    this.obj.push([j, bulat(x, 3), bulat(z, 3), bulat(r, 4), bulat(s, 3), milik]);
    for (const [a0, b0, hx, hz] of this.peta.jenis[j]) {
      const a = a0 * s;
      const b = b0 * s;
      this.kotak.push([x + a * c + b * q, z - a * q + b * c, hx * s, hz * s, r, i]);
    }
  }
  private diJalur(x: number, z: number, m = 0): boolean {
    if (Math.abs(x) < this.lebar + m) return true;
    return this.peta.setapak.some(
      ([a, b, c, d]: number[]) =>
        Math.min(a, c) - m < x &&
        x < Math.max(a, c) + m &&
        Math.min(b, d) - 1.2 - m < z &&
        z < Math.max(b, d) + 1.2 + m
    );
  }
  private lokal(t: Any, x: number, z: number): Titik {
    const dx = x - t.pos[0];
    const dz = z - t.pos[1];
    const c = Math.cos(t.hadap);
    const s = Math.sin(t.hadap);
    return [dx * c - dz * s, dx * s + dz * c];
  }
  private diLahan(x: number, z: number, m = 0): boolean {
    return Object.values(this.tempat).some((t) => {
      if (!t.lahan) return false;
      const [a, b] = this.lokal(t, x, z);
      const [x0, x1, z0, z1] = t.lahan;
      return x0 - m < a && a < x1 + m && z0 - m < b && b < z1 + m;
    });
  }
  private hijaukan() {
    const jenis = ['pohon', 'pohon', 'kelapa', 'pisang', 'semak', 'pohon'];
    let n = 0;
    for (let i = -10; i <= 10; i++) {
      for (let k = -12; k <= 12; k++) {
        n += 1;
        const x = i * 5.6 + acak(n) * 3 - 1.5;
        const z = k * 5.6 + acak(n + 500) * 3 - 1.5;
        if (
          this.diJalur(x, z, this.lokasi === 'desa' ? 1.6 : 8) ||
          this.diLahan(x, z, 1) ||
          this.kotak.some((b) => jarakKotak(b, x, z) < 1.8)
        )
          continue;
        this.taruh('luar', jenis[n % 6], x, z, n % 6, 0.9 + acak(n + 900) * 0.4);
      }
    }
  }
  tabrak(x: number, z: number, r = BADAN): string | null {
    for (const b of this.kotak) {
      if (Math.abs(b[0] - x) < 9 && Math.abs(b[1] - z) < 9 && jarakKotak(b, x, z) < r - 1e-6)
        return this.obj[b[5]][0];
    }
    return null;
  }
  private grid(): Map<string, number> {
    if (this.g) return this.g;
    const g = new Map<string, number>();
    for (const b of this.kotak) {
      const R = Math.hypot(b[2], b[3]) + 1.4;
      for (let i = Math.trunc((b[0] - R) / SEL); i <= Math.trunc((b[0] + R) / SEL); i++) {
        for (let k = Math.trunc((b[1] - R) / SEL); k <= Math.trunc((b[1] + R) / SEL); k++) {
          const d = jarakKotak(b, i * SEL, k * SEL);
          const key = `${i},${k}`;
          if (d < BADAN + 0.1) g.set(key, 0);
          else if (d < 1.3 && (g.get(key) ?? 9) > 0) g.set(key, 5);
        }
      }
    }
    return (this.g = g);
  }
  private biaya(i: number, k: number): number {
    const key = `${i},${k}`;
    let v = this.memoBiaya.get(key);
    if (v === undefined) this.memoBiaya.set(key, (v = this.hitungBiaya(i * SEL, k * SEL)));
    return v;
  }
  private hitungBiaya(x: number, z: number): number {
    if (Math.abs(x) < this.lebar && this.peta.zebra)
      return this.peta.zebra.some((q: number) => Math.abs(z - q) < 1.4) ? 1 : 7;
    if (Math.abs(x) < this.lebar) return Math.abs(x) > 2 ? 1.4 : 2.2;
    if (this.diJalur(x, z)) return 1;
    for (const t of Object.values(this.tempat)) {
      if (Math.abs(x - t.pos[0]) < 12 && Math.abs(z - t.pos[1]) < 12) {
        const [a, b] = this.lokal(t, x, z);
        if (t.lantai.some((q: number[]) => Math.abs(a - q[0]) < q[2] && Math.abs(b - q[1]) < q[3]))
          return 1;
      }
    }
    return 2.6;
  }
  rute(a: Titik, b: Titik): Titik[] | null {
    const key = [...a, ...b].join();
    if (!this.memoRute.has(key)) this.memoRute.set(key, this.cariRute(a, b));
    return this.memoRute.get(key) ?? null;
  }
  private cariRute(a: Titik, b: Titik): Titik[] | null {
    const n = Math.trunc(BATAS / SEL);
    const g = this.grid();
    const S: Titik = [bulat(a[0] / SEL), bulat(a[1] / SEL)];
    const G: Titik = [bulat(b[0] / SEL), bulat(b[1] / SEL)];
    const id = (i: number, k: number) => `${i},${k}`;
    const Sk = id(...S);
    const Gk = id(...G);
    const kunjung = new Map<string, number>([[Sk, 0]]);
    const asal = new Map<string, Titik>();
    const antre = new Antrean();
    antre.masuk([0, S[0], S[1]]);
    const arah = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (antre.panjang > 0) {
      const [, ci, ck] = antre.keluar();
      if (ci === G[0] && ck === G[1]) break;
      const dasar = kunjung.get(id(ci, ck)) as number;
      for (const [di, dk] of arah) {
        const qi = ci + di;
        const qk = ck + dk;
        const q = id(qi, qk);
        const v = g.get(q) ?? 1;
        if (Math.abs(qi) > n || Math.abs(qk) > n || (v === 0 && q !== Sk && q !== Gk)) continue;
        if (di && dk && (g.get(id(ci + di, ck)) === 0 || g.get(id(ci, ck + dk)) === 0)) continue;
        const w = dasar + Math.hypot(di, dk) * this.biaya(qi, qk) * Math.max(1, v);
        if (w < (kunjung.get(q) ?? 1e9)) {
          kunjung.set(q, w);
          asal.set(q, [ci, ck]);
          antre.masuk([w + Math.hypot(qi - G[0], qk - G[1]), qi, qk]);
        }
      }
    }
    if (!kunjung.has(Gk)) return null;
    const mundur: Titik[] = [G];
    while (id(...mundur[mundur.length - 1]) !== Sk)
      mundur.push(asal.get(id(...mundur[mundur.length - 1])) as Titik);
    let p: Titik[] = [
      a,
      ...mundur.reverse().slice(1, -1).map(([i, k]): Titik => [i * SEL, k * SEL]),
      b,
    ];
    for (let u = 0; u < 14; u++) {
      const q: Titik[] = [p[0]];
      for (let i = 1; i < p.length - 1; i++) {
        const m = [0, 1].map((j) => (p[i - 1][j] + 2 * p[i][j] + p[i + 1][j]) / 4) as Titik;
        q.push(this.tabrak(m[0], m[1], BADAN + 0.1) ? p[i] : m);
      }
      p = [...q, p[p.length - 1]];
    }
    return p;
  }
}

function sepanjang(p: Titik[]): number[] {
  const s = [0];
  for (let i = 1; i < p.length; i++)
    s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return s;
}
function diRute(p: Titik[], s: number[], jauh: number, geser: number): [number, number, number] {
  const d = Math.max(0, Math.min(s[s.length - 1], jauh));
  let i = s.findIndex((_, n) => n < s.length - 1 && s[n + 1] >= d);
  if (i < 0) i = s.length - 2;
  const k = (d - s[i]) / Math.max(1e-6, s[i + 1] - s[i]);
  const a = p[Math.max(0, i - 1)];
  const b = p[Math.min(p.length - 1, i + 2)];
  const ar = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const x = p[i][0] + (p[i + 1][0] - p[i][0]) * k;
  const z = p[i][1] + (p[i + 1][1] - p[i][1]) * k;
  return [x + geser * Math.cos(ar), z - geser * Math.sin(ar), ar];
}

const cache = new Map<string, Dunia>();
const dunia = (lokasi: string): Dunia => {
  let d = cache.get(lokasi);
  if (!d) cache.set(lokasi, (d = new Dunia(lokasi)));
  return d;
};

export const pakaiPeta = (sc: Any): boolean =>
  sc.lokasi === 'desa' ||
  (sc.lokasi === 'kota' &&
    ('tempat' in sc || (sc.aktor ?? []).some((a: unknown) => isObj(a) && 'ke' in a)));

function wargaTetap(d: Dunia, c: Any): Record<string, [string, string]> {
  const pd = c.penduduk ?? true;
  if (pd === false) return {};
  const semua: Record<string, Any> = { ...PUSTAKA };
  for (const [k, v] of Object.entries(c.karakter ?? {}))
    if (isObj(v)) semua[k] = { ...(PUSTAKA[k] ?? {}), ...v };
  const ikut: string[] = Array.isArray(pd) ? pd.map((n) => cari(semua, n) ?? n) : Object.keys(semua);
  const hasil: Record<string, [string, string]> = {};
  const terpakai = new Set<string>();
  for (const tahap of [0, 1]) {
    for (const n of ikut) {
      const k = semua[n] ?? {};
      const t = k.tempat;
      if (n in hasil || !(t in d.tempat)) continue;
      const titik = d.tempat[t].titik;
      const pilih =
        tahap === 0
          ? k.titik
          : Object.keys(titik).find((q) => !terpakai.has(`${t}/${q}`) && q !== 'pintu');
      if (pilih in titik && !terpakai.has(`${t}/${pilih}`)) {
        hasil[n] = [t, pilih];
        terpakai.add(`${t}/${pilih}`);
      }
    }
  }
  return hasil;
}

/** Karakter siap pakai & dialog "kata" dilengkapi (mengubah `c`). */
export function lengkapiDialog(c: Any, lapor: Lapor): void {
  c.karakter = c.karakter ?? {};
  const kar = c.karakter;
  (c.adegan as Any[]).forEach((sc, si) => {
    for (const o of [...(sc.aktor ?? []), ...(sc.dialog ?? [])]) {
      if (!isObj(o)) continue;
      const n = o.nama;
      const p = cari(PUSTAKA, n);
      if (typeof n === 'string' && !(n in kar) && p) {
        o.nama = p;
        kar[p] = kar[p] ?? { preset: p };
      }
    }
    (sc.dialog ?? []).forEach((l: Any, i: number) => {
      if (!isObj(l) || !('kata' in l) || 'teks' in l) return;
      const k = kar[l.nama] ?? {};
      const ps = PUSTAKA[cari(PUSTAKA, k.preset) ?? ''] ?? {};
      const b: string[] = k.dialog?.length ? k.dialog : (ps.dialog ?? []);
      const teks = b.at(l.kata);
      delete l.kata;
      if (teks !== undefined) l.teks = teks;
      else
        lapor(`Adegan ${si + 1}, dialog ${i + 1}`, `${l.nama} hanya punya ${b.length} baris "dialog" (dihitung dari 0)`);
    });
  });
}

/** Posisi & rute aktor di desa/kota (mengubah `c`). Panggil setelah lengkapiDialog(). */
export function siapkanPeta(c: Any, lapor: Lapor): void {
  c._pustaka = PUSTAKA;
  c._peta = {};
  for (const lok of Object.keys(PETA)) {
    if (!(c.adegan as Any[]).some((a) => a.lokasi === lok && pakaiPeta(a))) continue;
    const d = dunia(lok);
    c._peta[lok] = {
      zebra: d.peta.zebra ?? [],
      obj: d.obj,
      tempat: Object.fromEntries(
        Object.entries(d.tempat).map(([n, t]) => [
          n,
          Object.fromEntries(
            ['pos', 'hadap', 'lantai', 'warna_lantai', 'dalam'].map((k) => [k, t[k] ?? null])
          ),
        ])
      ),
      setapak: d.peta.setapak,
      jalan: d.peta.jalan,
    };
    const warga = wargaTetap(d, c);
    (c.adegan as Any[]).forEach((sc, i) => {
      if (sc.lokasi === lok && pakaiPeta(sc)) siapkanAdegan(d, c, sc, `Adegan ${i + 1}`, warga, lapor);
    });
  }
}

function titikDunia(d: Dunia, t: string, nama: string): [number, number, number, any[]] {
  const q = d.tempat[t].titik[nama];
  const [x, z] = keDunia(d.tempat[t], q[0], q[1]);
  return [x, z, d.tempat[t].hadap + q[2], q];
}
function injak(d: Dunia, t: string, nama: string): Titik {
  const [x, z, ar, q] = titikDunia(d, t, nama);
  if (q.length > 3 && q[3] === 'duduk') {
    for (const [f, g] of [[1, 0], [1.3, 0], [0, 1.6], [0, -1.6], [0.5, 1.7], [0.5, -1.7], [0, 2.3], [0, -2.3]]) {
      const u = x + f * Math.sin(ar) + g * Math.cos(ar);
      const v = z + f * Math.cos(ar) - g * Math.sin(ar);
      if (!d.tabrak(u, v, BADAN + 0.1)) return [u, v];
    }
  }
  return [x, z];
}

function siapkanAdegan(
  d: Dunia,
  c: Any,
  sc: Any,
  path: string,
  warga: Record<string, [string, string]>,
  lapor: Lapor
): void {
  const pilihan = Object.keys(d.tempat).join(', ');
  sc.tempat = sc.tempat ?? { desa: 'rumah_mc', kota: 'halte' }[d.lokasi];
  const tp: string = sc.tempat;
  if (!(tp in d.tempat)) return lapor(path, `tempat "${tp}" tidak dikenal. Pilihan: ${pilihan}`);
  const T = d.tempat[tp];
  const dur: number = sc.durasi ?? 2;
  const aktor: Any[] = (sc.aktor ?? []).filter(isObj);
  const hadir = new Set(aktor.map((a) => a.nama));
  sc._warga = [];
  for (const [n, [t, q]] of Object.entries(warga)) {
    if (hadir.has(n)) continue;
    const [x, z, ar, o] = titikDunia(d, t, q);
    const w: Any = { nama: n, x, z, arah: ar, aksi: o[3] ?? 'diam', tempat: t };
    if (w.aksi === 'duduk') Object.assign(w, { kegiatan: 'santai', bangku: true });
    if (o.length > 4) w.barang = o[4];
    sc._warga.push(w);
    c.karakter[n] = c.karakter[n] ?? { preset: n };
  }
  const diam: Array<[number, number, number]> = [];
  const jalan: Array<[number, Array<[number, number, number]>]> = [];
  const rumahnya = (a: Any): string | undefined => {
    const punya = isObj(c.karakter[a.nama]) ? c.karakter[a.nama] : {};
    const k = { ...(PUSTAKA[cari(PUSTAKA, punya.preset) ?? ''] ?? {}), ...punya };
    return k.tempat === tp && k.titik && k.titik in T.titik && a.nama in warga ? k.titik : undefined;
  };
  const baris = aktor.filter((a) => !['x', 'z', 'titik', 'ke'].some((k) => k in a) && !rumahnya(a));

  aktor.forEach((a, i) => {
    const E = (pesan: string) => lapor(`${path}, aktor ${String(a.nama ?? i + 1)}`, pesan);
    const num = (k: string): number => (typeof a[k] === 'number' ? a[k] : 0);
    a.aksi = a.aksi || (a.ke ? 'jalan' : 'diam');
    if (a.kendaraan && a.aksi !== 'diam')
      return E('kendaraan hanya bisa parkir di sini; untuk melaju pakai "lokasi": "kota" tanpa "tempat"');
    if (a.aksi in LAJU) {
      const tuju = a.ke;
      if (!(tuju in d.tempat) || d.tempat[tuju].dalam || T.dalam)
        return E(`aktor yang ${a.aksi} di ${d.lokasi} butuh tujuan "ke" (tempat luar ruang): ${pilihan}`);
      const dari = a.dari ?? tp;
      if (!(dari in d.tempat) || d.tempat[dari].dalam) return E(`"${dari}" bukan tempat luar ruang`);
      const ujung = (t: string, k: string): Titik => {
        const q = a[k];
        if (q != null && !(q in d.tempat[t].titik)) {
          E(`titik "${q}" tidak ada di ${t}. Pilihan: ${Object.keys(d.tempat[t].titik).join(', ')}`);
          return d.tempat[t].pos;
        }
        return q ? injak(d, t, q) : d.tempat[t].pos;
      };
      const A = ujung(dari, 'titik_dari');
      const B = ujung(tuju, 'titik');
      if (A[0] === B[0] && A[1] === B[1]) return E('tujuan sama dengan tempat asal');
      const r = d.rute(A, B);
      if (!r) return E(`tidak ada jalan dari ${dari} ke ${tuju}`);
      const s = sepanjang(r);
      const total = s[s.length - 1];
      const v = LAJU[a.aksi];
      const jauh = v * dur;
      const bagian: Record<string, number> = { awal: 0, tengah: (total - jauh) / 2, akhir: total - jauh };
      if (a.bagian !== undefined && !(a.bagian in bagian)) E('"bagian" harus awal, tengah, atau akhir');
      const awal = Math.max(0, bagian[a.bagian ?? 'awal'] ?? 0) + num('z');
      const geser = Math.max(-0.8, Math.min(0.8, num('x')));
      const jejak: Array<[number, number, number]> = [];
      for (let k = 0; k < Math.trunc(dur / 0.1) + 2; k++) {
        const q = diRute(r, s, awal + v * k * 0.1, geser);
        jejak.push(q);
        const kena = d.tabrak(q[0], q[1], 0.42);
        if (kena) {
          E(`menembus ${kena} di detik ${(k * 0.1).toFixed(1)}; kecilkan x atau ganti rute`);
          break;
        }
      }
      a._jejak = jejak.map((q) => q.map((m) => bulat(m, 3)));
      a._v = v;
      a._henti = bulat(Math.max(0, (total - awal) / v), 2);
      jalan.push([i, jejak]);
      return;
    }
    let q: string | undefined = a.titik ?? undefined;
    if (q === undefined && !('x' in a) && !('z' in a)) q = rumahnya(a);
    if (q !== undefined && !(q in T.titik))
      return E(`titik "${q}" tidak ada di ${tp}. Pilihan: ${Object.keys(T.titik).join(', ')}`);
    let x: number;
    let z: number;
    let ar: number;
    if (q) {
      const [px, pz, par, o] = titikDunia(d, tp, q);
      if (o.length > 3 && o[3] === 'duduk') a.aksi = 'duduk';
      if (a.aksi === 'duduk') {
        a.kegiatan = a.kegiatan ?? 'santai';
        a.bangku = true;
      }
      if (o.length > 4 && a.barang == null) a.barang = o[4];
      [x, z, ar] = [px, pz, par + num('arah')];
    } else {
      const urut = baris.indexOf(a);
      if (urut >= 0) a.x = (urut - (baris.length - 1) / 2) * 1.8;
      [x, z] = keDunia(T, num('x'), num('z'));
      ar = T.hadap + num('arah');
      if (a.aksi === 'duduk') a.kegiatan = a.kegiatan ?? 'santai';
      const r = a.kendaraan ? 1.6 : BADAN;
      if (Math.abs(x) < d.lebar + r && !T.dalam)
        E('berdiri di jalan utama; jalan hanya untuk dilewati. Kecilkan z atau pakai "titik"');
      const kena = d.tabrak(x, z, r);
      if (kena) E(`menembus ${kena} di ${tp}; area bebas: x -2.5..2.5, z -1..2`);
    }
    a._p = [bulat(x, 3), bulat(z, 3), bulat(ar, 4)];
    diam.push([i, x, z]);
    sc._warga = sc._warga.filter((w: Any) => Math.hypot(w.x - x, w.z - z) > 1);
  });

  const nama = (i: number) => `${path}, aktor ${String(aktor[i].nama ?? i + 1)}`;
  diam.forEach(([i, x, z], n) => {
    for (const [j, x2, z2] of diam.slice(0, n))
      if (Math.hypot(x - x2, z - z2) < 0.95) lapor(nama(i), `terlalu dekat dengan ${aktor[j].nama}; beri jarak minimal 1.2`);
  });
  jalan.forEach(([i, js], n) => {
    for (const [j, x2, z2] of diam)
      if (js.some((q) => Math.hypot(q[0] - x2, q[1] - z2) < 0.85)) lapor(nama(i), `berjalan menembus ${aktor[j].nama} yang diam`);
    for (const [j, j2] of jalan.slice(0, n))
      if (js.some((q, k) => j2[k] && Math.hypot(q[0] - j2[k][0], q[1] - j2[k][1]) < 0.85))
        lapor(nama(i), `berjalan menempel ${aktor[j].nama}; pakai x -0.7 dan 0.7`);
    sc._warga = sc._warga.filter((w: Any) => js.every((q) => Math.hypot(q[0] - w.x, q[1] - w.z) > 0.95));
  });
  if (jalan.length > 0) {
    const js = jalan[0][1];
    const akhir = js[js.length - 1];
    const dx = akhir[0] - js[0][0];
    const dz = akhir[1] - js[0][1];
    const m = Math.min(js.length - 1, Math.trunc(js.length * 0.5));
    sc._hadap = Math.hypot(dx, dz) > 0.5 ? Math.atan2(dx, dz) : js[m][2];
    sc._pusat = null;
  } else {
    sc._hadap = T.hadap;
    sc._pusat = T.pos;
  }
}

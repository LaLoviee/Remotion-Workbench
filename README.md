# Remotion Workbench

Workbench web untuk membuat video dengan **Remotion (TSX)**: editor live, preview, adegan gaya **roblox-hd**, backsound, sound effect, voice over, database per pengguna, dan render **MP4** langsung di browser. Siap di-deploy ke **Vercel**.

Pengguna tidak perlu mengisi API key apa pun di web.

## Deploy ke Vercel

### 1. Siapkan database (Supabase)

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel isi [`supabase/migrations/20261230000000_workbench.sql`](supabase/migrations/20261230000000_workbench.sql), lalu **Run**. (Atau pakai CLI: `supabase link` lalu `supabase db push`.)
3. Buka **Authentication → URL Configuration**, isi **Site URL** dengan alamat Vercel kamu.
4. Untuk webinar, matikan **Confirm email** di **Authentication → Sign In / Providers → Email** supaya peserta bisa langsung masuk setelah daftar. Email bawaan Supabase dibatasi jumlahnya per jam.

### 2. Deploy

1. Di Vercel pilih **Add New → Project**, lalu import repo ini. Pengaturan build sudah dibaca dari `vercel.json`.
2. Isi environment variables di bawah.
3. Klik **Deploy**.

### Environment variables

| Nama | Wajib | Isi |
|---|---|---|
| `SUPABASE_URL` | untuk fitur simpan | URL project, mis. `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | untuk fitur simpan | Kunci **anon / publishable**. Nama `SUPABASE_PUBLISHABLE_KEY` juga dikenali |

Keduanya dibaca server lewat `api/config.ts`. Jangan pernah memakai kunci `service_role` / secret di sini. Tanpa variabel ini, editor, preview, audio, dan render tetap jalan; hanya login dan simpan yang tidak aktif.

## Menjalankan di komputer

```bash
npm install
cp .env.example .env    # opsional, isi untuk mengaktifkan database
npm run dev             # http://localhost:3000
```

Perintah lain: `npm run build`, `npm start` (mencoba hasil build), `npm run typecheck`.

## Render MP4

Render berjalan **di browser pengguna** memakai `@remotion/web-renderer` (WebCodecs), bukan di server. Serverless function punya batas waktu dan memori, sedangkan render video bisa memakan beberapa menit dan butuh Chromium. Dengan cara ini tidak ada antrean, tidak ada timeout, dan 100 peserta webinar merender di komputer masing-masing.

- Pakai **Chrome atau Edge** terbaru di komputer, dan biarkan tab tetap terbuka selama render.
- Kecepatan mengikuti komputer pengguna. Untuk percobaan, kecilkan dulu resolusinya.
- MP4 langsung terunduh. Server hanya mencatat riwayatnya, tidak menyimpan videonya.
- Web renderer mendukung sebagian CSS. Yang tidak didukung antara lain `::before`/`::after`. Daftar lengkap: [batasan client-side rendering](https://www.remotion.dev/docs/client-side-rendering/limitations).
- Remotion gratis untuk perorangan dan tim kecil. Perusahaan perlu mengecek [lisensinya](https://www.remotion.dev/license).

## Memakai editor

- Tulis, tempel, atau klik **Buka .tsx**. Code yang ditempel langsung jalan di preview. Setelah mengedit manual, tekan **Ctrl+S** atau klik **Jalankan**.
- Preview **Cepat** memakai gambar ringan supaya lancar. Pilih **Tajam** untuk melihat mutu penuh. MP4 selalu mutu penuh.
- Export komponen sebagai `MyComposition` atau `default`.
- Kalau ada error, barisnya disorot merah dan pesannya tampil di bawah editor.

Modul yang bisa diimpor: `react`, `remotion`, `three`, `lucide-react`, `@workbench/roblox`, `@workbench/tts`, `@react-three/fiber`, `@remotion/three`, `@remotion/media`, `@remotion/media-utils`, `@remotion/shapes`, `@remotion/transitions`, `@remotion/paths`, `@remotion/noise`, `@remotion/motion-blur`, dan `@remotion/google-fonts/<NamaFont>`.

### Adegan roblox-hd

```tsx
import { RobloxScene } from '@workbench/roblox';

export const MyComposition = () => <RobloxScene naskah={{
  adegan: [{
    durasi: 3, lokasi: 'desa', tempat: 'warung',
    kamera: { tipe: 'depan', jarak: 12, tinggi: 2 },
    aktor: [{ nama: 'Bu Warti' }, { nama: 'Lia', x: 1.6 }],
    dialog: [{ mulai: 0.4, selesai: 2.4, nama: 'Lia', teks: 'Bu, beli es satu.' }],
  }],
}} />;
```

Engine-nya sama dengan skill roblox-hd: gaya tenun, lokasi `desa`, `kota`, `sawah`, `kelas`, `studio`, dengan rute jalan otomatis. Tab **Naskah JSON** menerima JSON skill itu apa adanya, dan tab **Karakter** membuat karakter baru. File `.tsx` mandiri yang memakai `three` dan `AutoVoice` juga bisa langsung ditempel.

Kalau skill roblox-hd diperbarui: `python3 scripts/build-roblox-engine.py <folder-skill>`, lalu `bash scripts/uji-dunia.sh <folder-skill>`.

## Backsound, sound effect, dan voice over

Semuanya ada di tab **Audio**.

| Mau apa | Caranya |
|---|---|
| Backsound | Pilih dari daftar atau **Upload**, lalu atur volume, fade, dan ulangi |
| Suara untuk satu dialog | Di **Suara dialog**, klik **Upload suara** di sebelah dialognya |
| Sound effect | Pilih dulu tempatnya (posisi video atau awal adegan), lalu pilih suaranya |
| Narasi bebas | Di **Narasi & subtitle**, klik **Upload**, lalu isi pembicara dan subtitle |
| Geser atau potong | Isi **Mulai**, **Potong awal**, **Potong akhir**, atau klik **Pindah ke posisi video** |

- **Durasi AUTO** mengikuti VO. Pada adegan roblox-hd, adegan dan subtitle memanjang mengikuti panjang VO dialognya.
- **Saat ada suara VO** mengatur seberapa kecil backsound jadinya ketika ada yang bicara.
- Yang terdengar di preview adalah yang masuk ke MP4.
- File upload maksimal 25 MB (MP3, WAV, M4A, OGG).
- `<AutoVoice>` dan `useAutoVoiceTimeline` tetap berfungsi, tetapi suaranya dari file upload, bukan TTS. Dialog dicocokkan lewat teksnya, jadi kalau teks dialog diubah, VO-nya perlu dipasang lagi.

Suara bawaan disintesis oleh `scripts/build-audio-library.py`, orisinal dan bebas dipakai.

## Database

| Tabel | Isi |
|---|---|
| `projects` | Code TSX, naskah JSON, pengaturan video, audio |
| `characters` | Karakter custom |
| `templates` | Template pribadi |
| `render_history` | Riwayat render (ukuran, durasi, status) |
| `audio_assets` | Data file suara. File-nya ada di bucket privat `audio` |

Row Level Security aktif di semua tabel dan bucket: pengguna hanya bisa membaca dan mengubah miliknya sendiri. Template sengaja bersifat pribadi, karena menjalankan code TSX milik orang lain di browser bisa membahayakan akun.

Draf terakhir juga tersimpan otomatis di browser.

## Struktur

```
api/                 Vercel Functions: compile, config, health
src/
  App.tsx            Layout dan alur utama
  components/        Editor, player, pengaturan video dan render
  panels/            Audio, naskah JSON, karakter, project dan akun
  runtime/           Menjalankan TSX pengguna; WorkbenchRoot menggabungkan video, subtitle, audio
  roblox/            Engine roblox-hd, peta desa/kota, RobloxScene
  audio/             Data audio, pustaka suara, ducking, penyimpanan file
  tts/AutoVoice.tsx  API AutoVoice memakai file upload
  lib/               Supabase, simpan project, render MP4
  templates/         Template bawaan
supabase/migrations/ Skema SQL dan RLS
public/audio/        Backsound dan sound effect bawaan
scripts/, tests/     Pembuat engine dan suara, pemeriksaan otomatis
```

## Lisensi pihak ketiga

Engine roblox-hd gratis dan tidak boleh dijual. Font Oswald memakai SIL OFL (`public/fonts/OFL-Oswald.txt`). Proyek ini tidak berafiliasi dengan Roblox Corporation.

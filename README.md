# Remotion Workbench

Workbench full-stack lokal untuk membuat, mem-preview secara langsung, dan merender video motion graphics berbasis **Remotion** (`TSX`) menjadi file **H.264 MP4**, lengkap dengan fitur **Auto-TTS** yang otomatis menyinkronkan audio narasi/dialog dengan durasi komposisi dan subtitle.

## Fitur Utama

- **Live TSX Editor**: Editor CodeMirror dengan syntax highlighting, deteksi error syntax (`esbuild`) dan runtime secara cepat.
- **Live Preview Player**: Preview langsung di browser menggunakan `@remotion/player` dengan pengaturan resolusi, FPS, dan durasi real-time.
- **Template Bawaan**: Tersedia 4 template siap pakai (*Kinetic Telemetry*, *Multi-Scene Transitions*, *Three.js Procedural 3D*, dan *Auto-TTS Indonesian Dialogue*).
- **Auto-TTS & Sinkronisasi Otomatis (`@workbench/tts`)**:
  - Mendukung **Edge TTS** (gratis, tanpa API key sebagai fallback otomatis), **Gemini Audio** (Google AI Studio), dan **ElevenLabs**.
  - Komponen `<AutoVoice>`, hook `useAutoVoice`, dan `useAutoVoiceTimeline` untuk menyinkronkan suara, subtitle, dan total durasi video (`AUTO`).
- **Render Lokal ke MP4**: Rendering headless via `@remotion/bundler` & `@remotion/renderer` dengan progress bar real-time (SSE) dan hasil tersimpan di `./output/`.

---

## Prasyarat

- **Node.js** (disarankan v20 atau v22+)
- **npm**

---

## Instalasi & Menjalankan

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Jalankan mode development:**

   ```bash
   npm run dev
   ```

   Server akan berjalan di `http://localhost:3000` (Express API + Vite dev middleware, bind ke `127.0.0.1`).

3. **Mode produksi (opsional):**

   ```bash
   npm run build
   npm run start
   ```

4. **Cek TypeScript (opsional):**

   ```bash
   npm run typecheck
   ```

---

## Tutorial Penggunaan

### 1. Menulis atau Memilih Template Komposisi
- Di panel kiri (**`Composition.tsx`**), tulis komponen React/Remotion kamu.
- Export komponen dengan `export const MyComposition = ...` atau `export default ...` (nama lain yang dikenali otomatis: `Main`, `Video`, `MyVideo`, `Scene`, `Composition`, `App`).
- Kamu juga bisa memilih contoh lewat dropdown **`Load Template...`** atau menekan **`Reset`** untuk kembali ke template awal.
- Tekan **`Ctrl + S`** / **`Ctrl + Enter`** (di macOS: `Cmd + S` / `Cmd + Enter`) atau klik **`Apply / Update Preview`** untuk meng-compile dan memperbarui preview.

### 2. Mengatur Resolusi, FPS, dan Durasi
Di panel kanan bawah:
- **Resolution**: Pilih preset (`1080 × 1920` Vertical 9:16, `1920 × 1080` Landscape 16:9, `1080 × 1080` Square 1:1) atau ubah angka lebar/tinggi secara custom (`64`–`3840` px).
- **Frame Rate**: Pilih `24`, `30`, atau `60` FPS.
- **Duration**: Atur durasi dalam detik (`SEC`) atau frame (`FRM`), atau biarkan tombol **`AUTO`** aktif agar durasi video otomatis mengikuti total panjang audio dari `<AutoVoice>` / `useAutoVoiceTimeline` (kecuali jika komposisi kamu mengekspor `calculateMetadata`).

### 3. Mengatur Voice AI / Auto-TTS
Di bagian **Voice AI Provider**:
- **Tanpa API Key (Gratis)**: Kosongkan kolom API Key. Workbench otomatis memakai **Edge TTS** (`id-ID-ArdiNeural` untuk pria / `id-ID-GadisNeural` untuk wanita).
- **Gemini Audio**: Pilih `Gemini Audio (Google AI Studio)`, pilih voice (`Charon`, `Puck`, `Fenrir`, `Kore`, `Aoede`, atau `Auto`), lalu masukkan API Key Google AI Studio (`AIza...`). Jika request ke Gemini gagal, sistem otomatis fallback ke Edge TTS.
- **ElevenLabs**: Pilih `ElevenLabs (Multilingual v2)`, masukkan Voice ID (opsional, ada default), dan API Key (`sk_...`).

> **Keamanan API Key**: API Key disimpan di `localStorage` browser kamu (`workbench.tts.apiKey.<provider>`) dan hanya dikirim ke server lokal saat memproses audio/render, tidak pernah ditulis ke file repositori.

### 4. Render ke MP4
1. Pastikan status editor **`SYNCED`** (tidak ada error syntax/runtime).
2. Klik **`Render Video (MP4)`**.
3. Pantau progress bundling & rendering frame secara real-time.
4. Setelah selesai, file tersimpan di folder `./output/` (format `render_<timestamp>_<jobId>.mp4`) dan bisa langsung diunduh lewat tombol **`Download MP4`**.

---

## Import yang Tersedia di Editor

Komposisi di editor dapat langsung mengimpor modul berikut:

- `react`, `react-dom`
- `remotion`
- `@remotion/shapes`
- `@remotion/transitions` (serta `/fade`, `/slide`, `/wipe`, `/flip`, `/clock-wipe`, `/none`)
- `lucide-react`
- `three`
- `@workbench/tts` (alias lain: `remotion-workbench/tts`, `./AutoVoice`, `./tts`)

---

## Contoh Penggunaan Auto-TTS (`@workbench/tts`)

### A. Satu Klip Suara dengan `<AutoVoice>`

```tsx
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AutoVoice, TTS_MOODS, TTS_VOICES } from '@workbench/tts';

export const MyComposition: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0C0E', color: '#ECEEF2' }}>
      <AutoVoice
        text="Halo! Ini contoh narasi otomatis yang durasinya langsung sinkron."
        voice={TTS_VOICES.ARDI}
        mood={TTS_MOODS.TENSE} // opsional: 'sleepy' | 'tense' | 'panic' | 'whisper'
        startFrom={0}
        playbackRate={1.0}
      />
    </AbsoluteFill>
  );
};
```

### B. Multi-Dialog & Subtitle Sinkron dengan `useAutoVoiceTimeline`

```tsx
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AutoVoice, TTS_VOICES, useAutoVoiceTimeline } from '@workbench/tts';

const LINES = [
  { text: 'Baris pertama dibacakan oleh Ardi.', voice: TTS_VOICES.ARDI },
  { text: 'Baris kedua dilanjutkan otomatis oleh Gadis.', voice: TTS_VOICES.GADIS, pauseAfterSeconds: 0.3 },
];

export const MyComposition: React.FC = () => {
  const timeline = useAutoVoiceTimeline(LINES, {
    gapInSeconds: 0.25,
    tailInSeconds: 0.4,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0C0E', color: '#ECEEF2', justifyContent: 'center', alignItems: 'center', padding: 64 }}>
      {timeline.items.map((item) => (
        <AutoVoice
          key={item.index}
          text={item.text}
          voice={item.voice}
          startFrom={item.startFrame}
          durationInFrames={item.durationInFrames}
          playbackRate={item.playbackRate}
        />
      ))}
      <p style={{ fontSize: 48, textAlign: 'center' }}>
        {timeline.displayLine?.text ?? ''}
      </p>
    </AbsoluteFill>
  );
};
```

---

## Struktur Proyek & API Lokal

- `src/` — Frontend React + CodeMirror editor + Remotion Player + modul `@workbench/tts`.
- `server/` — Backend Express (`server/index.ts`), compiler TSX (`server/compile.ts`), render pipeline (`server/renderManager.ts`), dan synthesizer/cache TTS (`server/tts.ts`).
- `public/tts/` — Cache audio hasil sintesis TTS (di-ignore oleh Git).
- `output/` — Hasil render video `.mp4` (di-ignore oleh Git).

Endpoint API lokal yang tersedia:
- `GET /api/health` — Cek status server.
- `POST /api/compile` — Compile TSX ke JS via esbuild.
- `GET /api/tts/voices` — Daftar preset voice rekomendasi.
- `POST /api/tts` & `POST /api/tts/prepare` — Generate dan pre-cache audio TTS.
- `POST /api/render` — Memulai render job MP4.
- `GET /api/render/:jobId/events` — Stream progress render (SSE).
- `GET /api/renders` & `GET /api/download/:fileName` — Daftar dan download hasil render MP4.

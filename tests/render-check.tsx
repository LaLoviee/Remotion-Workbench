/**
 * Pemeriksaan tanpa merender video: satu gambar diam lewat web renderer, dan campuran audio (WAV)
 * untuk membuktikan backsound, sound effect, VO, serta ducking ikut ke jalur render.
 * Dibuka oleh scripts/smoke.mjs lewat server dev.
 */
import '../src/runtime/canvasPatch';
import React from 'react';
import { renderMediaOnWeb, renderStillOnWeb } from '@remotion/web-renderer';
import { WorkbenchRoot } from '../src/runtime/WorkbenchRoot';
import { evaluateCompiledJs } from '../src/runtime/evaluateModule';
import { audioStore } from '../src/audio/audioStore';
import { importAudioFile } from '../src/audio/assets';
import { emptyAudio } from '../src/audio/types';
import { CODE_TEMPLATES } from '../src/templates';

function tone(freq: number, seconds: number): File {
  const sr = 48000;
  const n = Math.round(sr * seconds);
  const view = new DataView(new ArrayBuffer(44 + n * 2));
  const text = (o: number, s: string) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + n * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.sin((2 * Math.PI * freq * i) / sr) * 16000, true);
  return new File([view.buffer], `nada-${freq}.wav`, { type: 'audio/wav' });
}

/** Kekuatan satu frekuensi pada potongan waktu (Goertzel). */
function level(data: Float32Array, sr: number, freq: number, from: number, to: number): number {
  const a = Math.round(from * sr);
  const b = Math.round(to * sr);
  let re = 0;
  let im = 0;
  for (let i = a; i < b; i++) {
    re += data[i] * Math.cos((2 * Math.PI * freq * i) / sr);
    im += data[i] * Math.sin((2 * Math.PI * freq * i) / sr);
  }
  return (2 * Math.hypot(re, im)) / (b - a);
}

async function checkAudio() {
  const bs = await importAudioFile(tone(300, 1));
  const vo = await importAudioFile(tone(1000, 1));
  const sfx = await importAudioFile(tone(3000, 0.4));
  const src = (assetId: string) => ({ type: 'upload' as const, assetId });
  audioStore.set({
    ...emptyAudio(),
    assets: [bs, vo, sfx],
    backsound: { name: 'bs', source: src(bs.id), fileDurationSec: 1, volume: 0.8, loop: true, fadeInSec: 0, fadeOutSec: 0 },
    clips: [
      { id: 'v', track: 'vo', name: 'vo', source: src(vo.id), fileDurationSec: 1, startSec: 1.5, trimStartSec: 0, trimEndSec: 1, volume: 1 },
      { id: 's', track: 'sfx', name: 'sfx', source: src(sfx.id), fileDurationSec: 0.4, startSec: 0.3, trimStartSec: 0, trimEndSec: 0.4, volume: 1 },
    ],
  });
  const Empty: React.FC = () => (
    <WorkbenchRoot>
      <div />
    </WorkbenchRoot>
  );
  const { getBlob } = await renderMediaOnWeb({
    composition: { id: 'a', component: Empty, width: 64, height: 64, fps: 30, durationInFrames: 120, defaultProps: {} },
    container: 'wav',
  });
  const buf = await new AudioContext({ sampleRate: 48000 }).decodeAudioData(await (await getBlob()).arrayBuffer());
  const d = buf.getChannelData(0);
  const at = (f: number, a: number, b: number) => Number(level(d, buf.sampleRate, f, a, b).toFixed(3));
  return {
    durasi: Number(buf.duration.toFixed(2)),
    backsound_normal: at(300, 0.8, 1.2),
    backsound_saat_vo: at(300, 1.8, 2.2),
    backsound_sesudah_vo: at(300, 3.3, 3.8),
    vo: at(1000, 1.8, 2.2),
    vo_di_luar: at(1000, 0.8, 1.2),
    sfx: at(3000, 0.35, 0.6),
    sfx_di_luar: at(3000, 1, 1.2),
  };
}

async function still(id: string, frame: number): Promise<string> {
  const t = CODE_TEMPLATES.find((x) => x.id === id);
  if (!t) throw new Error(id);
  audioStore.set({
    ...emptyAudio(),
    clips: [{ id: 'x', track: 'vo', name: 's', source: null, fileDurationSec: 60, startSec: 0, trimStartSec: 0, trimEndSec: 60, volume: 1, speaker: 'Tes', subtitle: 'Subtitle dari panel audio' }],
  });
  const res = await fetch('/api/compile', { method: 'POST', body: JSON.stringify({ code: t.code }), headers: { 'Content-Type': 'application/json' } });
  const evaluated = await evaluateCompiledJs((await res.json()).js);
  if (!evaluated.ok) throw new Error(evaluated.message);
  const Comp = evaluated.component;
  const Root: React.FC = () => (
    <WorkbenchRoot>
      <Comp />
    </WorkbenchRoot>
  );
  const { blob } = await (
    await renderStillOnWeb({
      composition: { id: 's', component: Root, width: t.recommendedWidth, height: t.recommendedHeight, fps: 30, durationInFrames: t.recommendedFrames, defaultProps: {} },
      frame,
      delayRenderTimeoutInMilliseconds: 120_000,
    })
  ).blob({ format: 'jpeg' }).then((b: Blob) => ({ blob: b }));
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.readAsDataURL(blob);
  });
}

declare global {
  interface Window {
    check: { checkAudio: typeof checkAudio; still: typeof still };
  }
}
window.check = { checkAudio, still };
document.getElementById('out')!.textContent = 'siap';

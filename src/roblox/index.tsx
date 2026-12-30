import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Sequence,
  useCurrentFrame,
  useDelayRender,
  useRemotionEnvironment,
  useVideoConfig,
} from 'remotion';
import { Audio } from '@remotion/media';
import { useStore } from '../lib/store';
import { registerCue, registerScenes, registerTotal } from '../audio/audioStore';
import { qualityStore } from '../audio/playhead';
import { lineKey } from '../audio/types';
import { useTimelineOffset, useVoiceLookup } from '../tts/AutoVoice';
import { createRobloxEngine, type RobloxEngine } from './engine.js';
import { naskahStore, siapkanNaskah, type Naskah } from './naskah';

export type { Naskah, Adegan, Dialog } from './naskah';

const W = 1080;
const H = 1920;

interface SharedEngine {
  engine: RobloxEngine;
  canvas: HTMLCanvasElement;
  script: unknown;
  /** Rata-rata lama menggambar satu frame (ms), untuk menyesuaikan beban di komputer lambat. */
  cost: number;
}
const MODES = {
  render: { supersample: 1.5, shadow: 4096, scale: 1, hemat: false },
  tajam: { supersample: 1, shadow: 4096, scale: 1, hemat: false },
  cepat: { supersample: 0.5, shadow: 2048, scale: 0.5, hemat: true },
};
type Mode = keyof typeof MODES;
const engines = new Map<Mode, SharedEngine>();

/** Satu engine per mutu, dipakai bersama supaya jumlah context WebGL tidak membengkak. */
function getEngine(mode: Mode): SharedEngine {
  const found = engines.get(mode);
  if (found && !found.engine.gl.isContextLost()) return found;
  const canvas = document.createElement('canvas');
  const shared: SharedEngine = {
    engine: createRobloxEngine(canvas, MODES[mode]),
    canvas,
    script: null,
    cost: 0,
  };
  engines.set(mode, shared);
  return shared;
}

let fontPromise: Promise<void> | null = null;
let fontReady = false;
function loadEngineFont(): Promise<void> {
  fontPromise ??= (async () => {
    try {
      const face = new FontFace('Os', 'url(/fonts/oswald-roblox-hd.woff2)');
      document.fonts.add(await face.load());
    } finally {
      fontReady = true;
    }
  })().catch(() => undefined);
  return fontPromise;
}

export interface RobloxSceneProps {
  /** Naskah JSON roblox-hd. Kosongkan untuk memakai naskah dari tab "Naskah JSON". */
  naskah?: Naskah;
  /** `cover` memenuhi layar, `contain` menampilkan seluruh gambar 9:16. */
  fit?: 'cover' | 'contain';
  /** Pengali volume semua VO di naskah ini. */
  volume?: number;
}

export const RobloxScene: React.FC<RobloxSceneProps> = ({ naskah, fit = 'cover', volume = 1 }) => {
  const id = useId();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { isRendering } = useRemotionEnvironment();
  const { delayRender, continueRender } = useDelayRender();
  const offset = useTimelineOffset();
  const lookup = useVoiceLookup();
  const stored = useStore(naskahStore);
  const source = naskah ?? stored;
  const signature = useMemo(() => (source ? JSON.stringify(source) : ''), [source]);
  const quality = useStore(qualityStore);
  const mode: Mode = isRendering ? 'render' : quality;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasFont, setHasFont] = useState(fontReady);

  const script = useMemo(() => {
    if (!signature) return null;
    const { script: ready, errors } = siapkanNaskah(
      JSON.parse(signature),
      (text) => lookup(text)?.durationSec ?? null
    );
    if (errors.length > 0) throw new Error(`Naskah belum benar. ${errors.slice(0, 3).join(' ')}`);
    return ready;
  }, [signature, lookup]);

  const { cues, scenes, total } = useMemo(() => {
    let t = 0;
    const list: Array<{ text: string; speaker?: string; from: number; to: number }> = [];
    const marks = (script?.adegan ?? []).map((a, i) => {
      const start = t;
      t += a.durasi ?? 2;
      for (const d of a.dialog ?? []) {
        list.push({
          text: lineKey(d.teks ?? ''),
          speaker: d.nama,
          from: Math.round((start + d.mulai) * fps),
          to: Math.round((start + d.selesai) * fps),
        });
      }
      return {
        label: `${i + 1}. ${(a.tempat ?? a.lokasi ?? 'sawah').replace(/_/g, ' ')}`,
        startFrame: Math.round(start * fps),
        endFrame: Math.round(t * fps),
      };
    });
    return { cues: list, scenes: marks, total: Math.ceil(t * fps) };
  }, [script, fps]);

  useEffect(() => {
    if (total === 0) return;
    registerTotal(id, offset + total);
    registerScenes(
      scenes.map((s) => ({ ...s, startFrame: s.startFrame + offset, endFrame: s.endFrame + offset }))
    );
    cues.forEach((c, i) =>
      registerCue({
        id: `${id}-${i}`,
        text: c.text,
        speaker: c.speaker,
        startFrame: offset + c.from,
        endFrame: offset + c.to,
        hasVoice: lookup(c.text) !== null,
        extendsDuration: false,
      })
    );
  }, [id, offset, total, scenes, cues, lookup]);

  useLayoutEffect(() => {
    if (hasFont) return;
    const handle = delayRender('Memuat font roblox-hd');
    let alive = true;
    void loadEngineFont().then(() => {
      if (alive) setHasFont(true);
      continueRender(handle);
    });
    return () => {
      alive = false;
      continueRender(handle);
    };
  }, [hasFont, delayRender, continueRender]);

  const engineScript = useMemo(
    () => (script ? { ...script, fps, ...(mode === 'cepat' ? { ultra: false } : {}) } : null),
    [script, fps, mode]
  );

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !engineScript || total === 0) return;
    const shared = getEngine(mode);
    const paint = () => {
      const started = performance.now();
      if (shared.script !== engineScript) {
        shared.script = null;
        shared.engine.setup(structuredClone(engineScript));
        shared.script = engineScript;
      }
      shared.engine.render(Math.max(0, Math.min(total - 1, frame)));
      ctx.drawImage(shared.canvas, 0, 0, canvas.width, canvas.height);
      shared.cost = shared.cost * 0.7 + (performance.now() - started) * 0.3;
    };
    // Di komputer lambat, sebagian frame preview dilewati supaya halaman tetap responsif.
    // Frame terakhir (saat dijeda) selalu digambar.
    const every = isRendering ? 1 : Math.min(4, Math.max(1, Math.ceil(shared.cost / 22)));
    if (frame % every === 0 || shared.script !== engineScript) {
      paint();
      return;
    }
    const timer = window.setTimeout(paint, 150);
    return () => window.clearTimeout(timer);
  }, [frame, engineScript, total, mode, isRendering, hasFont]);

  const scale = (fit === 'cover' ? Math.max : Math.min)(width / W, height / H);
  const boxW = Math.round(W * scale);
  const boxH = Math.round(H * scale);

  if (!script) {
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#111317',
          color: '#ECEEF2',
          fontFamily: 'Inter, sans-serif',
          fontSize: width * 0.04,
        }}
      >
        Isi naskah di tab Naskah JSON
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width,
        height,
        overflow: 'hidden',
        backgroundColor: '#000000',
      }}
    >
      <canvas
        ref={canvasRef}
        width={W * MODES[mode].scale}
        height={H * MODES[mode].scale}
        style={{
          position: 'absolute',
          left: Math.round((width - boxW) / 2),
          top: Math.round((height - boxH) / 2),
          width: boxW,
          height: boxH,
        }}
      />
      {cues.map((c, i) => {
        const voice = lookup(c.text);
        if (!voice) return null;
        return (
          <Sequence
            key={`${i}-${voice.src}`}
            from={c.from}
            durationInFrames={Math.max(1, c.to - c.from)}
            layout="none"
            name={`VO: ${c.text.slice(0, 28)}`}
          >
            <Audio
              src={voice.src}
              trimBefore={Math.round(voice.trimStartSec * fps)}
              volume={voice.volume * volume}
            />
          </Sequence>
        );
      })}
    </div>
  );
};

/** Durasi total sebuah naskah dalam frame (tanpa VO). */
export function getNaskahDuration(naskah: Naskah, fps: number): number {
  return Math.ceil(naskah.adegan.reduce((sum, a) => sum + (a.durasi ?? 2), 0) * fps);
}

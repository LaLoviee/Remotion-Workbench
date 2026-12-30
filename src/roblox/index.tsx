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
  current: string | null;
}
const engines = new Map<number, SharedEngine>();

/** Satu engine per kualitas, dipakai bersama supaya jumlah context WebGL tidak membengkak. */
function getEngine(supersample: number): SharedEngine {
  const found = engines.get(supersample);
  if (found && !found.engine.gl.isContextLost()) return found;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const shared: SharedEngine = {
    engine: createRobloxEngine(canvas, { supersample }),
    canvas,
    current: null,
  };
  engines.set(supersample, shared);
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
  const signature = source ? JSON.stringify(source) : '';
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

  useLayoutEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !script || total === 0) return;
    const shared = getEngine(isRendering ? 1.5 : 1);
    const cfg = { ...script, fps };
    const key = JSON.stringify(cfg);
    if (shared.current !== key) {
      shared.current = null;
      shared.engine.setup(structuredClone(cfg));
      shared.current = key;
    }
    shared.engine.render(Math.max(0, Math.min(total - 1, frame)));
    ctx.drawImage(shared.canvas, 0, 0);
  }, [frame, fps, script, total, isRendering, hasFont]);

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
        width={W}
        height={H}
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

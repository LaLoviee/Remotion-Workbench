import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { useStore } from '../lib/store';
import { playheadStore, qualityStore, setQuality, type PreviewQuality } from '../audio/playhead';

interface PreviewStageProps {
  component: React.ComponentType | null;
  revisionKey: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  playerRef: React.RefObject<PlayerRef | null>;
}

/** Terpisah dari PreviewStage supaya hanya angka ini yang diperbarui di setiap frame. */
const FrameReadout: React.FC<{ fps: number; durationInFrames: number }> = ({ fps, durationInFrames }) => {
  const frame = Math.min(useStore(playheadStore), durationInFrames - 1);
  return (
    <span className="text-[#ECEEF2]">
      {(frame / fps).toFixed(1)} / {(durationInFrames / fps).toFixed(1)}s
    </span>
  );
};

export const PreviewStage: React.FC<PreviewStageProps> = ({
  component,
  revisionKey,
  width,
  height,
  fps,
  durationInFrames,
  playerRef,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 640, height: 480 });
  const quality = useStore(qualityStore);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({
        width: Math.max(160, Math.floor(rect.width - 16)),
        height: Math.max(160, Math.floor(rect.height - 16)),
      });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      playheadStore.set(e.detail.frame);
    };

    player.addEventListener('frameupdate', onFrameUpdate);
    return () => {
      player.removeEventListener('frameupdate', onFrameUpdate);
    };
  }, [revisionKey, component, playerRef, width, height, fps, durationInFrames]);

  const fitted = useMemo(() => {
    const aspect = width / height;
    let boxW = stageSize.width;
    let boxH = boxW / aspect;
    if (boxH > stageSize.height) {
      boxH = stageSize.height;
      boxW = boxH * aspect;
    }
    return {
      width: Math.max(120, Math.floor(boxW)),
      height: Math.max(120, Math.floor(boxH)),
    };
  }, [stageSize, width, height]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#08090B]">
      <div className="flex h-9 shrink-0 items-center justify-between gap-3 border-b border-[#222630] bg-[#111317] px-3">
        <div className="font-mono-tech flex items-center gap-3 text-xs text-[#A1A7B3]">
          <FrameReadout fps={fps} durationInFrames={durationInFrames} />
          <span>
            {width}×{height}
          </span>
        </div>
        <label className="flex items-center gap-2 text-xs text-[#A1A7B3]" title="Hanya memengaruhi preview. MP4 selalu mutu penuh.">
          Preview
          <select
            className="wb-input"
            value={quality}
            onChange={(e) => setQuality(e.target.value as PreviewQuality)}
          >
            <option value="cepat">Cepat</option>
            <option value="tajam">Tajam (berat)</option>
          </select>
        </label>
      </div>

      {/* Centered Aspect-Preserving Player Canvas */}
      <div
        ref={stageRef}
        className="stage-grid-bg flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2"
      >
        {component ? (
          <div
            style={{ width: fitted.width, height: fitted.height }}
            className="border border-[#2A2F3A] bg-black shadow-none"
          >
            <Player
              key={`${revisionKey}-${width}x${height}-${fps}-${durationInFrames}`}
              ref={playerRef}
              component={component}
              durationInFrames={durationInFrames}
              compositionWidth={width}
              compositionHeight={height}
              fps={fps}
              style={{
                width: '100%',
                height: '100%',
              }}
              controls
              loop
              clickToPlay
              numberOfSharedAudioTags={0}
              initialFrame={Math.min(playheadStore.get(), durationInFrames - 1)}
              acknowledgeRemotionLicense
            />
          </div>
        ) : (
          <div className="border border-[#252932] bg-[#111317] px-5 py-3 font-mono-tech text-xs text-[#8E95A3]">
            Perbaiki error di editor, lalu klik Jalankan
          </div>
        )}
      </div>
    </div>
  );
};

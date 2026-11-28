import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { MonitorPlay } from 'lucide-react';
import { PreviewErrorBoundary } from './ErrorBoundary';

interface PreviewStageProps {
  component: React.ComponentType | null;
  revisionKey: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  onRuntimeError: (message: string) => void;
}

export const PreviewStage: React.FC<PreviewStageProps> = ({
  component,
  revisionKey,
  width,
  height,
  fps,
  durationInFrames,
  onRuntimeError,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<PlayerRef | null>(null);
  const [stageSize, setStageSize] = useState({ width: 640, height: 480 });
  const [currentFrame, setCurrentFrame] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({
        width: Math.max(160, Math.floor(rect.width - 32)),
        height: Math.max(160, Math.floor(rect.height - 32)),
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
      setCurrentFrame(e.detail.frame);
    };

    player.addEventListener('frameupdate', onFrameUpdate);
    return () => {
      player.removeEventListener('frameupdate', onFrameUpdate);
    };
  }, [revisionKey, component]);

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

  const WrappedComponent = useMemo(() => {
    if (!component) return null;
    const Comp = component;
    const GuardedComposition: React.FC = () => (
      <PreviewErrorBoundary resetKey={revisionKey} onError={onRuntimeError}>
        <Comp />
      </PreviewErrorBoundary>
    );
    return GuardedComposition;
  }, [component, revisionKey, onRuntimeError]);

  const currentSec = (currentFrame / fps).toFixed(2);
  const totalSec = (durationInFrames / fps).toFixed(2);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#08090B]">
      {/* Stage Header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#222630] bg-[#111317] px-3.5">
        <div className="flex items-center gap-2">
          <MonitorPlay className="h-4 w-4 text-[#8E95A3]" />
          <span className="text-xs font-medium tracking-wide text-[#ECEEF2] uppercase">
            Live Player
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono-tech text-xs text-[#A1A7B3]">
          <span>
            {width}×{height}
          </span>
          <span className="text-[#353B48]">|</span>
          <span>{fps} FPS</span>
          <span className="text-[#353B48]">|</span>
          <span className="text-[#ECEEF2]">
            {String(Math.min(currentFrame, durationInFrames - 1)).padStart(3, '0')} /{' '}
            {durationInFrames}F
          </span>
          <span className="text-[#727A8A]">
            ({currentSec}s / {totalSec}s)
          </span>
        </div>
      </div>

      {/* Centered Aspect-Preserving Player Canvas */}
      <div
        ref={stageRef}
        className="stage-grid-bg flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4"
      >
        {WrappedComponent ? (
          <div
            style={{ width: fitted.width, height: fitted.height }}
            className="border border-[#2A2F3A] bg-black shadow-none"
          >
            <Player
              key={`${revisionKey}-${width}x${height}-${fps}-${durationInFrames}`}
              ref={playerRef}
              component={WrappedComponent}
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
              numberOfSharedAudioTags={20}
              acknowledgeRemotionLicense
            />
          </div>
        ) : (
          <div className="border border-[#252932] bg-[#111317] px-5 py-3 font-mono-tech text-xs text-[#8E95A3]">
            Fix TSX errors and click Apply / Update Preview
          </div>
        )}
      </div>
    </div>
  );
};

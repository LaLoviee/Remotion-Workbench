import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Sequence,
  useCurrentFrame,
  useDelayRender,
  useRemotionEnvironment,
  useVideoConfig,
} from 'remotion';
import { Audio } from '@remotion/media';
import { useStore } from '../lib/store';
import {
  assetUrls,
  audioStore,
  cueStore,
  duckGain,
  resolveSource,
  voiceIntervals,
} from '../audio/audioStore';
import { clipLength } from '../audio/types';
import { whenUserReady } from './remotionShim';
import { RootFrameContext } from './rootFrame';

/** Backsound + sound effect + VO dari panel audio. Dipakai sama persis di preview dan render MP4. */
const AudioLayer: React.FC = React.memo(() => {
  const { fps, durationInFrames } = useVideoConfig();
  const audio = useStore(audioStore);
  const urls = useStore(assetUrls);
  const cues = useStore(cueStore);
  const bs = audio.backsound;
  const bsSrc = resolveSource(bs?.source ?? null, urls);
  const intervals = useMemo(() => voiceIntervals(audio, cues, fps), [audio, cues, fps]);

  const bsVolume = (frame: number): number => {
    if (!bs) return 0;
    const end = bs.loop
      ? durationInFrames
      : Math.min(durationInFrames, Math.floor(bs.fileDurationSec * fps));
    const fadeIn = bs.fadeInSec > 0 ? Math.min(1, frame / (bs.fadeInSec * fps)) : 1;
    const fadeOut =
      bs.fadeOutSec > 0 ? Math.min(1, Math.max(0, end - 1 - frame) / (bs.fadeOutSec * fps)) : 1;
    const duck = audio.ducking.enabled ? duckGain(frame, fps, intervals, audio.ducking.level) : 1;
    return bs.volume * Math.max(0, fadeIn) * fadeOut * duck;
  };

  return (
    <>
      {bs && bsSrc && (
        <Audio
          key={bsSrc}
          src={bsSrc}
          loop={bs.loop}
          loopVolumeCurveBehavior="extend"
          volume={bsVolume}
        />
      )}
      {audio.clips.map((clip) => {
        const src = resolveSource(clip.source, urls);
        if (!src) return null;
        return (
          <Sequence
            key={clip.id}
            from={Math.round(clip.startSec * fps)}
            durationInFrames={Math.max(1, Math.ceil(clipLength(clip) * fps))}
            layout="none"
            name={clip.name}
          >
            <Audio src={src} trimBefore={Math.round(clip.trimStartSec * fps)} volume={clip.volume} />
          </Sequence>
        );
      })}
    </>
  );
});
AudioLayer.displayName = 'AudioLayer';

const SubtitleLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const audio = useStore(audioStore);
  if (!audio.showSubtitles) return null;
  const t = frame / fps;
  const clip = audio.clips.find(
    (c) =>
      c.track === 'vo' && c.subtitle?.trim() && t >= c.startSec && t < c.startSec + clipLength(c)
  );
  if (!clip) return null;
  const size = Math.round(Math.min(width * 0.052, height * 0.06));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: height * 0.13,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {clip.speaker?.trim() ? (
        <div
          style={{
            backgroundColor: '#FF9F2E',
            color: '#14161B',
            fontSize: size * 0.6,
            fontWeight: 700,
            padding: `${size * 0.12}px ${size * 0.4}px`,
            borderRadius: size * 0.2,
            marginBottom: size * 0.25,
          }}
        >
          {clip.speaker}
        </div>
      ) : null}
      <div
        style={{
          backgroundColor: 'rgba(8, 9, 11, 0.78)',
          color: '#FFFFFF',
          fontSize: size,
          fontWeight: 700,
          lineHeight: 1.25,
          textAlign: 'center',
          maxWidth: width * 0.84,
          padding: `${size * 0.3}px ${size * 0.6}px`,
          borderRadius: size * 0.3,
        }}
      >
        {clip.subtitle}
      </div>
    </div>
  );
};

/**
 * Pembungkus komposisi pengguna. Saat render, setiap frame ditahan sampai useEffect pengguna
 * (mis. menggambar three.js) dan delayRender() miliknya selesai.
 */
export const WorkbenchRoot: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { isRendering } = useRemotionEnvironment();
  const { delayRender, continueRender } = useDelayRender();
  const handle = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (!isRendering) return;
    const h = delayRender(`Menyiapkan frame ${frame}`);
    handle.current = h;
    return () => continueRender(h);
  }, [frame, isRendering, delayRender, continueRender]);

  useEffect(() => {
    const h = handle.current;
    if (!isRendering || h === null) return;
    return whenUserReady(() => continueRender(h));
  }, [frame, isRendering, continueRender]);

  return (
    <RootFrameContext.Provider value={frame}>
      {children}
      <SubtitleLayer />
      <AudioLayer />
    </RootFrameContext.Provider>
  );
};

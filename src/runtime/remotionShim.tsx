import React from 'react';
import * as Remotion from 'remotion';
import * as RemotionMedia from '@remotion/media';
import { assetUrls, audioStore } from '../audio/audioStore';

/**
 * Modul `remotion` yang dilihat code pengguna. Tiga hal disesuaikan supaya code yang sama jalan di
 * preview dan di render browser:
 * 1. <Audio>/<Video>/<OffthreadVideo> dialihkan ke @remotion/media (satu-satunya yang didukung web renderer).
 * 2. delayRender()/continueRender() global dicatat supaya WorkbenchRoot bisa menunggunya.
 * 3. staticFile('nama.mp3') mengenali file yang diupload di panel audio.
 */
const pending = new Set<number>();
const waiters = new Set<() => void>();

const delayRender: typeof Remotion.delayRender = (...args) => {
  const handle = Remotion.delayRender(...args);
  pending.add(handle);
  return handle;
};
const continueRender: typeof Remotion.continueRender = (handle) => {
  Remotion.continueRender(handle);
  pending.delete(handle);
  if (pending.size === 0) {
    waiters.forEach((fn) => fn());
    waiters.clear();
  }
};

export function whenUserReady(fn: () => void): () => void {
  if (pending.size === 0) {
    fn();
    return () => undefined;
  }
  waiters.add(fn);
  return () => {
    waiters.delete(fn);
  };
}

export function resetUserHandles(): void {
  pending.clear();
  waiters.clear();
}

const staticFile: typeof Remotion.staticFile = (path) => {
  const asset = audioStore.get().assets.find((a) => a.name === path);
  const url = asset ? assetUrls.get()[asset.id] : undefined;
  return url ?? Remotion.staticFile(path);
};

type LegacyProps = Record<string, unknown> & { src: string };
function mediaProps({ startFrom, endAt, ...rest }: LegacyProps): LegacyProps {
  const out: LegacyProps = { ...rest, src: rest.src };
  if (startFrom !== undefined && out.trimBefore === undefined) out.trimBefore = startFrom;
  if (endAt !== undefined && out.trimAfter === undefined) out.trimAfter = endAt;
  return out;
}
const MediaAudio = RemotionMedia.Audio as unknown as React.FC<LegacyProps>;
const MediaVideo = RemotionMedia.Video as unknown as React.FC<LegacyProps>;
const Audio: React.FC<LegacyProps> = (props) => <MediaAudio {...mediaProps(props)} />;
const Video: React.FC<LegacyProps> = (props) => <MediaVideo {...mediaProps(props)} />;

export const remotionShim: Record<string, unknown> = {
  ...Remotion,
  delayRender,
  continueRender,
  staticFile,
  Audio,
  Html5Audio: Audio,
  Video,
  Html5Video: Video,
  OffthreadVideo: Video,
};

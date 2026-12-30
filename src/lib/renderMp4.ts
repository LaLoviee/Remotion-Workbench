import type React from 'react';
import { resetUserHandles } from '../runtime/remotionShim';

export interface RenderInput {
  component: React.ComponentType;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
}

const composition = (i: RenderInput) => ({
  id: 'WorkbenchComp',
  component: i.component as React.ComponentType<Record<string, unknown>>,
  width: i.width,
  height: i.height,
  fps: i.fps,
  durationInFrames: i.durationInFrames,
  defaultProps: {},
});

/** Render MP4 H.264 + AAC di browser pengguna (WebCodecs). Tidak ada kerja berat di server. */
export async function renderMp4(
  input: RenderInput,
  options: { signal: AbortSignal; onProgress: (progress: number, frames: number) => void }
): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error('Browser ini belum mendukung render video. Pakai Chrome atau Edge versi terbaru di komputer.');
  }
  // H.264 mewajibkan ukuran genap.
  if (input.width % 2 !== 0 || input.height % 2 !== 0) {
    throw new Error('Lebar dan tinggi video harus angka genap untuk MP4.');
  }
  const { canRenderMediaOnWeb, renderMediaOnWeb } = await import('@remotion/web-renderer');
  const support = await canRenderMediaOnWeb({
    container: 'mp4',
    videoCodec: 'h264',
    width: input.width,
    height: input.height,
  });
  if (!support.canRender) {
    throw new Error(
      `Browser ini tidak bisa membuat MP4: ${support.issues.map((i) => i.message).join(' ')} Coba Chrome atau Edge terbaru, atau kecilkan resolusinya.`
    );
  }
  resetUserHandles();
  const { getBlob } = await renderMediaOnWeb({
    composition: composition(input),
    container: 'mp4',
    videoCodec: 'h264',
    videoBitrate: 'high',
    delayRenderTimeoutInMilliseconds: 60_000,
    signal: options.signal,
    onProgress: ({ progress, encodedFrames }) => options.onProgress(progress, encodedFrames),
  });
  return getBlob();
}

export function downloadBlob(blob: Blob, fileName: string): string {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return url;
}

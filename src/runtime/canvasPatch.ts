/**
 * WebGL membuang isi canvas setelah ditampilkan. Untuk render MP4 di browser, isi itu harus bisa
 * dibaca lagi, jadi semua context WebGL (three.js, R3F, WebGL murni) memakai preserveDrawingBuffer.
 */
const original = HTMLCanvasElement.prototype.getContext as (
  this: HTMLCanvasElement,
  type: string,
  attrs?: unknown
) => RenderingContext | null;

HTMLCanvasElement.prototype.getContext = function patched(
  this: HTMLCanvasElement,
  type: string,
  attrs?: unknown
) {
  const isGl = type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl';
  return original.call(
    this,
    type,
    isGl ? { ...((attrs as object | undefined) ?? {}), preserveDrawingBuffer: true } : attrs
  );
} as typeof HTMLCanvasElement.prototype.getContext;

export {};

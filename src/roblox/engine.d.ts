export interface RobloxEngine {
  setup: (naskah: unknown) => { frames: number; fps: number };
  render: (frame: number) => HTMLCanvasElement;
  gl: WebGLRenderingContext;
}
export function createRobloxEngine(
  canvas: HTMLCanvasElement,
  options?: { supersample?: number; shadow?: number; scale?: number; hemat?: boolean }
): RobloxEngine;

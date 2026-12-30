export interface CodeTemplate {
  id: string;
  label: string;
  description: string;
  recommendedWidth: number;
  recommendedHeight: number;
  recommendedFps: number;
  recommendedFrames: number;
  code: string;
  group?: 'roblox' | 'umum';
  /** Naskah JSON yang ikut dimuat bersama template. */
  naskah?: unknown;
}

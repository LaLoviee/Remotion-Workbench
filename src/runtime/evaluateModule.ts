import React from 'react';
import * as ReactJSXRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as LucideReact from 'lucide-react';
import * as RemotionMedia from '@remotion/media';
import * as WorkbenchTts from '../tts/AutoVoice';
import { remotionShim } from './remotionShim';

/** Selalu tersedia. */
const STATIC_MODULES: Record<string, unknown> = {
  react: React,
  'react/jsx-runtime': ReactJSXRuntime,
  'react/jsx-dev-runtime': ReactJSXRuntime,
  'react-dom': ReactDOM,
  'react-dom/client': ReactDOMClient,
  remotion: remotionShim,
  '@remotion/media': RemotionMedia,
  'lucide-react': LucideReact,
  '@workbench/tts': WorkbenchTts,
  'remotion-workbench/tts': WorkbenchTts,
  './AutoVoice': WorkbenchTts,
  './tts': WorkbenchTts,
};

/** Dimuat hanya kalau code pengguna mengimpornya. */
const LAZY_MODULES: Record<string, () => Promise<unknown>> = {
  '@workbench/roblox': () => import('../roblox'),
  '@remotion/media-utils': () => import('@remotion/media-utils'),
  '@remotion/shapes': () => import('@remotion/shapes'),
  '@remotion/paths': () => import('@remotion/paths'),
  '@remotion/noise': () => import('@remotion/noise'),
  '@remotion/motion-blur': () => import('@remotion/motion-blur'),
  '@remotion/transitions': () => import('@remotion/transitions'),
  '@remotion/transitions/fade': () => import('@remotion/transitions/fade'),
  '@remotion/transitions/slide': () => import('@remotion/transitions/slide'),
  '@remotion/transitions/wipe': () => import('@remotion/transitions/wipe'),
  '@remotion/transitions/flip': () => import('@remotion/transitions/flip'),
  '@remotion/transitions/clock-wipe': () => import('@remotion/transitions/clock-wipe'),
  '@remotion/transitions/none': () => import('@remotion/transitions/none'),
  '@remotion/three': () => import('@remotion/three'),
  '@react-three/fiber': () => import('@react-three/fiber'),
  three: () => import('three'),
};

export const AVAILABLE_MODULES = [
  'react',
  'remotion',
  ...Object.keys(LAZY_MODULES).filter((k) => !k.includes('transitions/')),
  '@remotion/media',
  '@remotion/google-fonts/<NamaFont>',
  'lucide-react',
  '@workbench/tts',
];

const GOOGLE_FONT = /^@remotion\/google-fonts\/([A-Za-z0-9]+)$/;

/** Pengganti ringan @remotion/google-fonts: memuat font lewat CSS Google Fonts. */
function googleFont(moduleName: string): Record<string, unknown> {
  const fontFamily = moduleName
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  const loadFont = () => {
    const id = `gf-${moduleName}`;
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.crossOrigin = 'anonymous';
      link.href = `https://fonts.googleapis.com/css?family=${encodeURIComponent(fontFamily)}:400,500,600,700,800,900&display=swap`;
      document.head.appendChild(link);
    }
    return {
      fontFamily,
      fonts: {},
      unicodeRanges: {},
      waitUntilDone: () => document.fonts.load(`400 16px "${fontFamily}"`).then(() => undefined),
    };
  };
  return { loadFont, fontFamily, getInfo: () => ({ fontFamily, importName: moduleName }) };
}

export class ModuleNotAvailableError extends Error {
  constructor(public specifier: string) {
    super(
      `Modul "${specifier}" tidak tersedia di Workbench. Yang bisa dipakai: ${AVAILABLE_MODULES.join(', ')}`
    );
  }
}

async function loadModules(js: string): Promise<Record<string, unknown>> {
  const loaded: Record<string, unknown> = { ...STATIC_MODULES };
  const specifiers = new Set(
    [...js.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1])
  );
  await Promise.all(
    [...specifiers].map(async (spec) => {
      if (Object.prototype.hasOwnProperty.call(STATIC_MODULES, spec)) return;
      const lazy = Object.prototype.hasOwnProperty.call(LAZY_MODULES, spec) ? LAZY_MODULES[spec] : null;
      const font = GOOGLE_FONT.exec(spec);
      if (lazy) loaded[spec] = await lazy();
      else if (font) loaded[spec] = googleFont(font[1]);
      else throw new ModuleNotAvailableError(spec);
    })
  );
  return loaded;
}

function resolveComponentExport(exportsObj: Record<string, unknown>): React.ComponentType | null {
  if (typeof exportsObj.default === 'function') {
    return exportsObj.default as React.ComponentType;
  }

  const preferred = ['MyComposition', 'Main', 'Video', 'MyVideo', 'Scene', 'Composition', 'App'];
  for (const name of preferred) {
    if (typeof exportsObj[name] === 'function') {
      return exportsObj[name] as React.ComponentType;
    }
  }

  for (const [key, val] of Object.entries(exportsObj)) {
    if (typeof val === 'function' && /^[A-Z]/.test(key)) {
      return val as React.ComponentType;
    }
  }

  return null;
}

export type CompositionCalculateMetadata = (options: {
  defaultProps: Record<string, unknown>;
  props: Record<string, unknown>;
  abortSignal: AbortSignal;
  compositionId: string;
}) => Promise<Record<string, unknown>> | Record<string, unknown>;

export type EvaluationResult =
  | {
      ok: true;
      component: React.ComponentType;
      calculateMetadata?: CompositionCalculateMetadata;
    }
  | { ok: false; message: string; specifier?: string };

export async function evaluateCompiledJs(js: string): Promise<EvaluationResult> {
  try {
    const modules = await loadModules(js);
    const customRequire = (specifier: string): unknown => {
      if (Object.prototype.hasOwnProperty.call(modules, specifier)) return modules[specifier];
      throw new ModuleNotAvailableError(specifier);
    };

    const exportsObj: Record<string, unknown> = {};
    const moduleObj = { exports: exportsObj };

    const runner = new Function('require', 'exports', 'module', 'React', js);
    runner(customRequire, exportsObj, moduleObj, React);

    const finalExports =
      typeof moduleObj.exports === 'function'
        ? { default: moduleObj.exports }
        : (moduleObj.exports as Record<string, unknown>);

    const component = resolveComponentExport(finalExports);
    if (!component) {
      return {
        ok: false,
        message:
          'Tidak ada komponen React yang di-export. Tambahkan `export const MyComposition = ...` atau `export default ...`.',
      };
    }

    const calculateMetadata =
      typeof finalExports.calculateMetadata === 'function'
        ? (finalExports.calculateMetadata as CompositionCalculateMetadata)
        : undefined;

    return { ok: true, component, calculateMetadata };
  } catch (err: unknown) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : String(err),
      specifier: err instanceof ModuleNotAvailableError ? err.specifier : undefined,
    };
  }
}

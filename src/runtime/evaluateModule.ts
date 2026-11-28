import React from 'react';
import * as ReactJSXRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as Remotion from 'remotion';
import * as RemotionShapes from '@remotion/shapes';
import * as RemotionTransitions from '@remotion/transitions';
import * as TransitionFade from '@remotion/transitions/fade';
import * as TransitionSlide from '@remotion/transitions/slide';
import * as TransitionWipe from '@remotion/transitions/wipe';
import * as TransitionFlip from '@remotion/transitions/flip';
import * as TransitionClockWipe from '@remotion/transitions/clock-wipe';
import * as TransitionNone from '@remotion/transitions/none';
import * as LucideReact from 'lucide-react';
import * as THREE from 'three';
import * as WorkbenchTts from '../tts/AutoVoice';

const MODULE_MAP: Record<string, unknown> = {
  react: React,
  'react/jsx-runtime': ReactJSXRuntime,
  'react/jsx-dev-runtime': ReactJSXRuntime,
  'react-dom': ReactDOM,
  'react-dom/client': ReactDOMClient,
  remotion: Remotion,
  '@remotion/shapes': RemotionShapes,
  '@remotion/transitions': RemotionTransitions,
  '@remotion/transitions/fade': TransitionFade,
  '@remotion/transitions/slide': TransitionSlide,
  '@remotion/transitions/wipe': TransitionWipe,
  '@remotion/transitions/flip': TransitionFlip,
  '@remotion/transitions/clock-wipe': TransitionClockWipe,
  '@remotion/transitions/none': TransitionNone,
  'lucide-react': LucideReact,
  three: THREE,
  '@workbench/tts': WorkbenchTts,
  'remotion-workbench/tts': WorkbenchTts,
  './AutoVoice': WorkbenchTts,
  './tts': WorkbenchTts,
};

function customRequire(specifier: string): unknown {
  if (Object.prototype.hasOwnProperty.call(MODULE_MAP, specifier)) {
    return MODULE_MAP[specifier];
  }
  const supported = Object.keys(MODULE_MAP)
    .filter((k) => !k.includes('jsx-dev'))
    .join(', ');
  throw new Error(`Module "${specifier}" is not bundled in Workbench. Available: ${supported}`);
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
  | { ok: false; message: string };

export function evaluateCompiledJs(js: string): EvaluationResult {
  try {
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
          'No React component export found. Export a component as `export const MyComposition = ...` or `export default ...`.',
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
    };
  }
}

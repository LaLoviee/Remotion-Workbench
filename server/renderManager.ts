import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Response } from 'express';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { compileTsx } from './compile.js';
import { estimateRequiredTtsFrames, prepareTtsForCode, PUBLIC_DIR } from './tts.js';
import { resolveEffectiveTtsProvider, type TtsClientConfig } from '../src/tts/shared.js';

export interface RenderRequest {
  code: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  autoSyncDuration?: boolean;
  ttsConfig?: TtsClientConfig;
}

export type RenderStage = 'queued' | 'bundling' | 'selecting' | 'rendering' | 'done' | 'error';

export interface RenderEventPayload {
  jobId: string;
  stage: RenderStage;
  progress: number;
  stageProgress: number;
  message: string;
  renderedFrames?: number;
  encodedFrames?: number;
  totalFrames?: number;
  fileName?: string;
  downloadUrl?: string;
  outputPath?: string;
  elapsedMs: number;
}

interface RenderJob {
  id: string;
  createdAt: number;
  latest: RenderEventPayload;
  subscribers: Set<Response>;
  finished: boolean;
}

export const WORKBENCH_ROOT = process.cwd();
export const OUTPUT_DIR = path.join(WORKBENCH_ROOT, 'output');
const JOBS_DIR = path.join(WORKBENCH_ROOT, '.render-jobs');

const jobs = new Map<string, RenderJob>();

export async function ensureOutputDirs(): Promise<void> {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(JOBS_DIR, { recursive: true });
}

function emitJobUpdate(job: RenderJob, partial: Omit<RenderEventPayload, 'jobId' | 'elapsedMs'>): void {
  const payload: RenderEventPayload = {
    jobId: job.id,
    elapsedMs: Date.now() - job.createdAt,
    ...partial,
  };
  job.latest = payload;
  if (payload.stage === 'done' || payload.stage === 'error') {
    job.finished = true;
  }

  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of job.subscribers) {
    if (!res.writableEnded) {
      res.write(data);
      if (job.finished) {
        res.end();
      }
    }
  }
  if (job.finished) {
    job.subscribers.clear();
  }
}

export function subscribeToJob(jobId: string, res: Response): boolean {
  const job = jobs.get(jobId);
  if (!job) {
    return false;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify(job.latest)}\n\n`);

  if (job.finished) {
    res.end();
    return true;
  }

  job.subscribers.add(res);
  res.on('close', () => {
    job.subscribers.delete(res);
  });

  return true;
}

function buildRootEntry(
  width: number,
  height: number,
  fps: number,
  durationInFrames: number,
  ttsManifest: Record<string, string>,
  ttsDurations: Record<string, number>,
  apiOrigin: string,
  sanitizedTtsConfig: TtsClientConfig
): string {
  return `import React from 'react';
import { Composition, registerRoot } from 'remotion';
import * as UserModule from './UserComp';

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__WORKBENCH_TTS_MANIFEST__ = ${JSON.stringify(ttsManifest)};
  (window as unknown as Record<string, unknown>).__WORKBENCH_TTS_DURATIONS__ = ${JSON.stringify(ttsDurations)};
  (window as unknown as Record<string, unknown>).__WORKBENCH_API_ORIGIN__ = ${JSON.stringify(apiOrigin)};
  (window as unknown as Record<string, unknown>).__WORKBENCH_TTS_CONFIG__ = ${JSON.stringify(sanitizedTtsConfig)};
}

function resolveUserComponent(mod: Record<string, unknown>): React.ComponentType {
  if (typeof mod.default === 'function') {
    return mod.default as React.ComponentType;
  }
  const preferredNames = ['MyComposition', 'Main', 'Video', 'MyVideo', 'Scene', 'Composition', 'App'];
  for (const name of preferredNames) {
    if (typeof mod[name] === 'function') {
      return mod[name] as React.ComponentType;
    }
  }
  for (const [key, val] of Object.entries(mod)) {
    if (typeof val === 'function' && /^[A-Z]/.test(key)) {
      return val as React.ComponentType;
    }
  }
  return () =>
    React.createElement(
      'div',
      {
        style: {
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#111317',
          color: '#ECEEF2',
          fontFamily: 'sans-serif',
          fontSize: 32,
        },
      },
      'No exported React component found in Composition.tsx'
    );
}

const userMod = UserModule as Record<string, unknown>;
const ResolvedComp = resolveUserComponent(userMod);
const userCalculateMetadata =
  typeof userMod.calculateMetadata === 'function'
    ? (userMod.calculateMetadata as React.ComponentProps<typeof Composition>['calculateMetadata'])
    : undefined;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="WorkbenchComp"
      component={ResolvedComp}
      durationInFrames={${durationInFrames}}
      fps={${fps}}
      width={${width}}
      height={${height}}
      calculateMetadata={userCalculateMetadata}
    />
  );
};

registerRoot(RemotionRoot);
`;
}

export async function startRenderJob(
  req: RenderRequest
): Promise<{ ok: true; jobId: string } | { ok: false; message: string; line?: number | null; column?: number | null }> {
  const compileCheck = await compileTsx(req.code);
  if (!compileCheck.ok) {
    return {
      ok: false,
      message: compileCheck.error.message,
      line: compileCheck.error.line,
      column: compileCheck.error.column,
    };
  }

  await ensureOutputDirs();

  const jobId = crypto.randomUUID().slice(0, 8);
  const job: RenderJob = {
    id: jobId,
    createdAt: Date.now(),
    finished: false,
    subscribers: new Set(),
    latest: {
      jobId,
      stage: 'queued',
      progress: 0,
      stageProgress: 0,
      message: 'Queued render job...',
      totalFrames: req.durationInFrames,
      elapsedMs: 0,
    },
  };
  jobs.set(jobId, job);

  void runRenderPipeline(job, req);

  return { ok: true, jobId };
}

async function runRenderPipeline(job: RenderJob, req: RenderRequest): Promise<void> {
  const jobDir = path.join(JOBS_DIR, job.id);
  let bundleLocation: string | null = null;

  try {
    await fs.mkdir(jobDir, { recursive: true });

    emitJobUpdate(job, {
      stage: 'bundling',
      progress: 1,
      stageProgress: 0,
      message: 'Generating Auto-TTS audio assets...',
      totalFrames: req.durationInFrames,
    });

    const ttsPrepared = await prepareTtsForCode(req.code, req.ttsConfig);
    const effectiveProvider = resolveEffectiveTtsProvider(req.ttsConfig);
    const sanitizedTtsConfig: TtsClientConfig = {
      effectiveProvider,
      voice: req.ttsConfig?.voice,
    };
    const serverPort = Number(process.env.PORT || 3000);
    const apiOrigin = `http://127.0.0.1:${serverPort}`;

    const estimatedTtsFrames =
      req.autoSyncDuration !== false
        ? estimateRequiredTtsFrames(req.code, ttsPrepared.durations, req.fps, req.ttsConfig)
        : null;
    const initialDurationInFrames =
      estimatedTtsFrames !== null ? Math.max(1, Math.min(18000, estimatedTtsFrames)) : req.durationInFrames;

    await fs.writeFile(path.join(jobDir, 'UserComp.tsx'), req.code, 'utf8');
    await fs.writeFile(
      path.join(jobDir, 'AutoVoice.ts'),
      "export * from '@workbench/tts';\n",
      'utf8'
    );
    await fs.writeFile(
      path.join(jobDir, 'tts.ts'),
      "export * from '@workbench/tts';\n",
      'utf8'
    );
    await fs.writeFile(
      path.join(jobDir, 'Root.tsx'),
      buildRootEntry(
        req.width,
        req.height,
        req.fps,
        initialDurationInFrames,
        ttsPrepared.manifest,
        ttsPrepared.durations,
        apiOrigin,
        sanitizedTtsConfig
      ),
      'utf8'
    );

    emitJobUpdate(job, {
      stage: 'bundling',
      progress: 2,
      stageProgress: 0,
      message: 'Bundling composition with Remotion...',
      totalFrames: initialDurationInFrames,
    });

    const autoVoiceEntry = path.resolve(WORKBENCH_ROOT, 'src/tts/AutoVoice.tsx');

    bundleLocation = await bundle({
      entryPoint: path.join(jobDir, 'Root.tsx'),
      publicDir: PUBLIC_DIR,
      webpackOverride: (config) => ({
        ...config,
        resolve: {
          ...config.resolve,
          alias: {
            ...(config.resolve?.alias ?? {}),
            '@workbench/tts': autoVoiceEntry,
            'remotion-workbench/tts': autoVoiceEntry,
          },
        },
      }),
      onProgress: (bundlePct) => {
        const normalized = bundlePct > 1 ? bundlePct : bundlePct * 100;
        const clamped = Math.max(0, Math.min(100, normalized));
        emitJobUpdate(job, {
          stage: 'bundling',
          progress: Math.round(2 + clamped * 0.23),
          stageProgress: Math.round(clamped),
          message: `Bundling modules (${Math.round(clamped)}%)...`,
          totalFrames: initialDurationInFrames,
        });
      },
    });

    emitJobUpdate(job, {
      stage: 'selecting',
      progress: 26,
      stageProgress: 50,
      message: 'Initializing headless renderer & composition...',
      totalFrames: initialDurationInFrames,
    });

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'WorkbenchComp',
    });

    const finalDurationInFrames = composition.durationInFrames;

    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .slice(0, 19);
    const fileName = `render_${stamp}_${job.id}.mp4`;
    const outputPath = path.join(OUTPUT_DIR, fileName);

    emitJobUpdate(job, {
      stage: 'rendering',
      progress: 28,
      stageProgress: 0,
      message: `Rendering 0 / ${finalDurationInFrames} frames...`,
      renderedFrames: 0,
      encodedFrames: 0,
      totalFrames: finalDurationInFrames,
    });

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation: outputPath,
      onProgress: ({ progress, renderedFrames, encodedFrames, stitchStage }) => {
        const pct = Math.max(0, Math.min(1, progress));
        const overall = Math.round(28 + pct * 72);
        const stageLabel =
          stitchStage === 'muxing'
            ? 'Muxing MP4 stream...'
            : `Rendering ${renderedFrames} / ${finalDurationInFrames} frames (${encodedFrames} encoded)`;
        emitJobUpdate(job, {
          stage: 'rendering',
          progress: Math.min(99, overall),
          stageProgress: Math.round(pct * 100),
          message: stageLabel,
          renderedFrames,
          encodedFrames,
          totalFrames: finalDurationInFrames,
        });
      },
    });

    emitJobUpdate(job, {
      stage: 'done',
      progress: 100,
      stageProgress: 100,
      message: 'Render complete',
      renderedFrames: finalDurationInFrames,
      encodedFrames: finalDurationInFrames,
      totalFrames: finalDurationInFrames,
      fileName,
      downloadUrl: `/api/download/${encodeURIComponent(fileName)}`,
      outputPath: path.relative(WORKBENCH_ROOT, outputPath).replace(/\\/g, '/'),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    emitJobUpdate(job, {
      stage: 'error',
      progress: 0,
      stageProgress: 0,
      message: msg,
      totalFrames: req.durationInFrames,
    });
  } finally {
    await fs.rm(jobDir, { recursive: true, force: true }).catch(() => {});
    if (bundleLocation) {
      await fs.rm(bundleLocation, { recursive: true, force: true }).catch(() => {});
    }
  }
}

export async function listRenderedFiles(): Promise<
  Array<{ fileName: string; sizeBytes: number; createdAt: string; downloadUrl: string }>
> {
  await ensureOutputDirs();
  const entries = await fs.readdir(OUTPUT_DIR, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.mp4'))
      .map(async (e) => {
        const full = path.join(OUTPUT_DIR, e.name);
        const stat = await fs.stat(full);
        return {
          fileName: e.name,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
          downloadUrl: `/api/download/${encodeURIComponent(e.name)}`,
        };
      })
  );
  return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { compileTsx } from './compile.js';
import {
  ensureOutputDirs,
  listRenderedFiles,
  OUTPUT_DIR,
  startRenderJob,
  subscribeToJob,
} from './renderManager.js';
import {
  ensureTtsDir,
  generateTtsAudio,
  prepareTtsBatch,
  prepareTtsForCode,
  PUBLIC_DIR,
  RECOMMENDED_VOICES,
  type TtsGenerateInput,
} from './tts.js';
import { normalizeMood, type TtsClientConfig } from '../src/tts/shared.js';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

process.on('uncaughtException', (err) => {
  console.error('[workbench] Uncaught exception:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[workbench] Unhandled rejection:', reason);
});

async function main(): Promise<void> {
  await ensureOutputDirs();
  await ensureTtsDir();

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.use(['/api/tts', '/tts'], (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.static(PUBLIC_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'ready' });
  });

  app.get('/api/tts/voices', (_req, res) => {
    res.json({ ok: true, voices: RECOMMENDED_VOICES });
  });

  app.post('/api/tts', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const voice = typeof req.body?.voice === 'string' ? req.body.voice : undefined;
    const rawMood = typeof req.body?.mood === 'string' ? req.body.mood : undefined;
    const rate = req.body?.rate;
    const pitch = typeof req.body?.pitch === 'string' ? req.body.pitch : undefined;
    const volume = req.body?.volume;
    const provider = typeof req.body?.provider === 'string' ? req.body.provider : undefined;
    const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey : undefined;
    const providerVoice =
      typeof req.body?.providerVoice === 'string' ? req.body.providerVoice : undefined;

    if (!text.trim()) {
      res.status(400).json({ ok: false, message: 'Parameter "text" is required.' });
      return;
    }

    const mood = normalizeMood(rawMood);
    if (rawMood !== undefined && rawMood.trim() !== '' && !mood) {
      res.status(400).json({
        ok: false,
        message: `Invalid mood "${rawMood}". Supported moods: sleepy, tense, panic, whisper.`,
      });
      return;
    }

    try {
      const result = await generateTtsAudio({
        text,
        voice,
        mood,
        rate,
        pitch,
        volume,
        provider,
        apiKey,
        providerVoice,
      });
      res.json({
        ok: true,
        key: result.key,
        fileName: result.fileName,
        url: result.url,
        staticPath: result.staticPath,
        voice: result.voice,
        provider: result.provider,
        mood: result.mood,
        durationInSeconds: result.durationInSeconds,
        cached: result.cached,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, message });
    }
  });

  app.post('/api/tts/prepare', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const items = Array.isArray(req.body?.items) ? (req.body.items as TtsGenerateInput[]) : null;
    const rawTtsConfig = req.body?.ttsConfig as TtsClientConfig | undefined;
    const ttsConfig: TtsClientConfig | undefined =
      rawTtsConfig && typeof rawTtsConfig === 'object'
        ? {
            provider: rawTtsConfig.provider === 'elevenlabs' ? 'elevenlabs' : 'gemini',
            apiKey: typeof rawTtsConfig.apiKey === 'string' ? rawTtsConfig.apiKey : undefined,
            voice: typeof rawTtsConfig.voice === 'string' ? rawTtsConfig.voice : undefined,
          }
        : undefined;

    try {
      const prepared = items
        ? await prepareTtsBatch(items, ttsConfig)
        : await prepareTtsForCode(code, ttsConfig);
      res.json({
        ok: true,
        manifest: prepared.manifest,
        durations: prepared.durations,
        items: prepared.items.map((item) => ({
          key: item.key,
          fileName: item.fileName,
          url: item.url,
          staticPath: item.staticPath,
          voice: item.voice,
          provider: item.provider,
          mood: item.mood,
          durationInSeconds: item.durationInSeconds,
          cached: item.cached,
        })),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, message });
    }
  });

  app.post('/api/compile', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    if (!code.trim()) {
      res.status(400).json({
        ok: false,
        error: {
          message: 'Editor is empty. Provide a Remotion TSX component.',
          line: null,
          column: null,
          lineText: null,
        },
      });
      return;
    }

    const result = await compileTsx(code);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/render', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const width = Math.max(64, Math.min(3840, Math.round(Number(req.body?.width) || 1080)));
    const height = Math.max(64, Math.min(3840, Math.round(Number(req.body?.height) || 1920)));
    const fps = Math.max(1, Math.min(120, Math.round(Number(req.body?.fps) || 30)));
    const durationInFrames = Math.max(
      1,
      Math.min(18000, Math.round(Number(req.body?.durationInFrames) || 150))
    );
    const autoSyncDuration = req.body?.autoSyncDuration !== false;
    const rawTtsConfig = req.body?.ttsConfig as TtsClientConfig | undefined;
    const ttsConfig: TtsClientConfig | undefined =
      rawTtsConfig && typeof rawTtsConfig === 'object'
        ? {
            provider: rawTtsConfig.provider === 'elevenlabs' ? 'elevenlabs' : 'gemini',
            apiKey: typeof rawTtsConfig.apiKey === 'string' ? rawTtsConfig.apiKey : undefined,
            voice: typeof rawTtsConfig.voice === 'string' ? rawTtsConfig.voice : undefined,
          }
        : undefined;

    if (!code.trim()) {
      res.status(400).json({ ok: false, message: 'Cannot render empty TSX code.' });
      return;
    }

    const started = await startRenderJob({
      code,
      width,
      height,
      fps,
      durationInFrames,
      autoSyncDuration,
      ttsConfig,
    });

    if (!started.ok) {
      res.status(400).json(started);
      return;
    }

    res.json(started);
  });

  app.get('/api/render/:jobId/events', (req, res) => {
    const ok = subscribeToJob(req.params.jobId, res);
    if (!ok) {
      res.status(404).json({ ok: false, message: 'Render job not found' });
    }
  });

  app.get('/api/renders', async (_req, res) => {
    const files = await listRenderedFiles();
    res.json({ ok: true, files });
  });

  app.get('/api/download/:fileName', (req, res) => {
    const safeName = path.basename(req.params.fileName);
    const fullPath = path.join(OUTPUT_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ ok: false, message: 'Rendered file not found' });
      return;
    }
    res.download(fullPath, safeName);
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[workbench] Remotion Workbench listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('[workbench] Failed to start server:', err);
  process.exit(1);
});

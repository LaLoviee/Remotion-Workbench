import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ALL_FORMATS, FilePathSource, Input } from 'mediabunny';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import ts from 'typescript';
import {
  DEFAULT_TTS_VOICE,
  TTS_MOODS,
  TTS_VOICES,
  buildTtsManifestKey,
  normalizeTtsRequest,
  resolveEffectiveTtsProvider,
  type AutoVoiceMood,
  type NormalizedTtsRequest,
  type TtsClientConfig,
  type TtsEngineProvider,
  type TtsProvider,
} from '../src/tts/shared.js';

export const WORKBENCH_ROOT = process.cwd();
export const PUBLIC_DIR = path.join(WORKBENCH_ROOT, 'public');
export const TTS_DIR = path.join(PUBLIC_DIR, 'tts');

const MAX_TTS_TEXT_LENGTH = 5000;
const PREPARE_CONCURRENCY = 3;
const MIN_AUDIO_BYTES = 100;
const GEMINI_TTS_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-flash'] as const;
const GEMINI_FEMALE_VOICES = new Set(['kore', 'aoede', 'leda']);

const GEMINI_MOOD_INSTRUCTIONS: Record<AutoVoiceMood, string> = {
  sleepy:
    'Bicara dalam Bahasa Indonesia seperti pemuda Indonesia usia 20-an yang sedang mengantuk berat, suara pelan, santai, lelah, agak serak, dan lambat di larut malam. Jangan terdengar seperti pembaca berita atau robot.',
  tense:
    'Bicara dalam Bahasa Indonesia seperti pemuda Indonesia usia 20-an dengan nada tegang, cemas, waspada, merinding, dan suara tertahan di malam hari yang sunyi. Berikan jeda napas alami yang menegangkan, jangan seperti pembaca berita.',
  panic:
    'Bicara dalam Bahasa Indonesia seperti pemuda Indonesia usia 20-an yang panik, ketakutan, napas memburu, tempo cepat, dan tergesa-gesa menghadapi bahaya di malam hari. Ekspresikan ketakutan yang nyata, jangan datar atau seperti pembaca berita.',
  whisper:
    'Bicara dalam Bahasa Indonesia seperti pemuda Indonesia usia 20-an dengan nada berbisik lirih, mencekam, gemetar, dekat ke mikrofon seolah sedang bersembunyi di ruangan gelap agar tidak ketahuan. Jangan seperti pembaca berita.',
};

const GEMINI_DEFAULT_INSTRUCTION =
  'Bicara dalam Bahasa Indonesia yang natural dan ekspresif seperti orang Indonesia usia 20-an yang sedang bercerita langsung dengan intonasi hidup dan alami, bukan seperti pembaca berita.';

export interface TtsGenerateInput {
  text: string;
  voice?: string;
  mood?: string;
  rate?: string | number;
  pitch?: string;
  volume?: string | number;
  provider?: TtsEngineProvider | string;
  apiKey?: string;
  providerVoice?: string;
}

export interface TtsGenerateResult {
  ok: true;
  key: string;
  fileName: string;
  url: string;
  staticPath: string;
  filePath: string;
  voice: string;
  provider: TtsProvider;
  mood?: AutoVoiceMood;
  durationInSeconds?: number;
  cached: boolean;
}

export const RECOMMENDED_VOICES = [
  {
    id: TTS_VOICES.ARDI,
    label: 'Ardi (Indonesia - Pria)',
    locale: 'id-ID',
    gender: 'Male',
  },
  {
    id: TTS_VOICES.GADIS,
    label: 'Gadis (Indonesia - Wanita)',
    locale: 'id-ID',
    gender: 'Female',
  },
  {
    id: 'en-US-AndrewNeural',
    label: 'Andrew (English US - Male)',
    locale: 'en-US',
    gender: 'Male',
  },
  {
    id: 'en-US-AvaNeural',
    label: 'Ava (English US - Female)',
    locale: 'en-US',
    gender: 'Female',
  },
];

const inFlightSyntheses = new Map<string, Promise<TtsGenerateResult>>();
const audioFileDurationCache = new Map<string, number>();

export async function probeAudioFileDuration(filePath: string): Promise<number | undefined> {
  const cached = audioFileDurationCache.get(filePath);
  if (cached !== undefined) {
    return cached;
  }

  let input: Input | null = null;
  try {
    input = new Input({
      formats: ALL_FORMATS,
      source: new FilePathSource(filePath),
    });
    const duration = await input.computeDuration();
    if (Number.isFinite(duration) && duration > 0) {
      audioFileDurationCache.set(filePath, duration);
      return duration;
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    input?.dispose();
  }
}

export async function ensureTtsDir(): Promise<void> {
  await fs.mkdir(TTS_DIR, { recursive: true });
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAudioFileName(
  key: string,
  provider: TtsProvider,
  voice: string,
  mood?: AutoVoiceMood,
  ext: 'mp3' | 'wav' = 'mp3'
): string {
  const digest = crypto
    .createHash('sha256')
    .update(`${provider}|${voice}|${key}`)
    .digest('hex')
    .slice(0, 16);
  const safeVoice =
    voice
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) || 'default';
  return mood
    ? `tts_${provider}_${safeVoice}_${mood}_${digest}.${ext}`
    : `tts_${provider}_${safeVoice}_${digest}.${ext}`;
}

function resolveGeminiFallbackEdgeVoice(geminiVoice: string, rawVoice?: string): string {
  const trimmedRaw = typeof rawVoice === 'string' ? rawVoice.trim() : '';
  if (/^[a-z]{2,}-[A-Z]{2}-.+Neural$/i.test(trimmedRaw)) {
    return trimmedRaw;
  }
  if (GEMINI_FEMALE_VOICES.has(geminiVoice.trim().toLowerCase())) {
    return TTS_VOICES.GADIS;
  }
  return TTS_VOICES.ARDI;
}

export function buildGeminiPrompt(text: string, mood?: AutoVoiceMood): string {
  const instruction = mood ? GEMINI_MOOD_INSTRUCTIONS[mood] : GEMINI_DEFAULT_INSTRUCTION;
  return `# DIRECTOR'S NOTES\n${instruction}\n\n#### TRANSCRIPT\n${text}`;
}

function parseSampleRateFromMime(mimeType: string): number {
  const match = /rate=(\d+)/i.exec(mimeType);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 192000) {
      return parsed;
    }
  }
  return 24000;
}

function parseChannelsFromMime(mimeType: string): number {
  const match = /channels=(\d+)/i.exec(mimeType);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 8) {
      return parsed;
    }
  }
  return 1;
}

export function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

async function writeBufferAtomically(buffer: Buffer, finalPath: string): Promise<void> {
  const tmpPath = `${finalPath}.${crypto.randomUUID().slice(0, 8)}.tmp`;
  try {
    await fs.writeFile(tmpPath, buffer);
    await fs.rename(tmpPath, finalPath);
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
}

async function runGeminiTtsToFile(
  normalized: NormalizedTtsRequest,
  apiKey: string,
  key: string
): Promise<{ fileName: string; filePath: string }> {
  const prompt = buildGeminiPrompt(normalized.text, normalized.mood);
  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: normalized.voice,
          },
        },
      },
    },
  });

  let lastError: Error | null = null;

  for (let i = 0; i < GEMINI_TTS_MODELS.length; i++) {
    const model = GEMINI_TTS_MODELS[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: requestBody,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let errMsg = `Gemini TTS error (HTTP ${res.status})`;
      try {
        const parsed = JSON.parse(errText) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          errMsg = `Gemini TTS: ${parsed.error.message}`;
        }
      } catch {
        if (errText) errMsg = `Gemini TTS (HTTP ${res.status}): ${errText.slice(0, 240)}`;
      }

      const shouldTryNextModel =
        i < GEMINI_TTS_MODELS.length - 1 &&
        (res.status === 400 || res.status === 404);

      if (shouldTryNextModel) {
        lastError = new Error(`[${model}] ${errMsg}`);
        continue;
      }
      throw new Error(`[${model}] ${errMsg}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => p.inlineData?.data);
    if (!audioPart?.inlineData?.data) {
      const msg = `[${model}] Gemini TTS returned no inline audio data for voice "${normalized.voice}".`;
      if (i < GEMINI_TTS_MODELS.length - 1) {
        lastError = new Error(msg);
        continue;
      }
      throw new Error(msg);
    }

    const mimeType = audioPart.inlineData.mimeType ?? 'audio/L16;codec=pcm;rate=24000';
    const rawBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
    if (rawBuffer.length < MIN_AUDIO_BYTES) {
      const msg = `[${model}] Gemini TTS returned empty/too-small audio buffer (${rawBuffer.length} bytes) for voice "${normalized.voice}".`;
      if (i < GEMINI_TTS_MODELS.length - 1) {
        lastError = new Error(msg);
        continue;
      }
      throw new Error(msg);
    }

    let ext: 'wav' | 'mp3' = 'wav';
    let finalBuffer: Buffer = rawBuffer;

    if (/mpeg|mp3/i.test(mimeType)) {
      ext = 'mp3';
    } else if (/wav/i.test(mimeType)) {
      ext = 'wav';
    } else {
      const sampleRate = parseSampleRateFromMime(mimeType);
      const channels = parseChannelsFromMime(mimeType);
      finalBuffer = pcm16ToWav(rawBuffer, sampleRate, channels);
      ext = 'wav';
    }

    if (finalBuffer.length < MIN_AUDIO_BYTES) {
      throw new Error(
        `[${model}] Gemini TTS produced invalid audio file (${finalBuffer.length} bytes) for voice "${normalized.voice}".`
      );
    }

    const fileName = buildAudioFileName(key, 'gemini', normalized.voice, normalized.mood, ext);
    const filePath = path.join(TTS_DIR, fileName);
    await writeBufferAtomically(finalBuffer, filePath);
    return { fileName, filePath };
  }

  throw lastError ?? new Error('Gemini TTS synthesis failed.');
}

async function runElevenLabsTtsToFile(
  normalized: NormalizedTtsRequest,
  apiKey: string,
  finalPath: string
): Promise<void> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(normalized.voice)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: normalized.text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: 0.35,
        similarity_boost: 0.8,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let errMsg = `ElevenLabs TTS error (HTTP ${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { detail?: { message?: string } | string };
      if (typeof parsed?.detail === 'string') {
        errMsg = `ElevenLabs TTS: ${parsed.detail}`;
      } else if (parsed?.detail?.message) {
        errMsg = `ElevenLabs TTS: ${parsed.detail.message}`;
      }
    } catch {
      if (errText) errMsg = `ElevenLabs TTS (HTTP ${res.status}): ${errText.slice(0, 240)}`;
    }
    throw new Error(errMsg);
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length === 0) {
    throw new Error('ElevenLabs TTS returned an empty audio stream.');
  }
  await writeBufferAtomically(buffer, finalPath);
}

export function buildTtsSsml(normalized: NormalizedTtsRequest): string {
  const voiceLocale = /\b[a-z]{2,}-[A-Z]{2}\b/.exec(normalized.voice)?.[0] ?? 'id-ID';
  const rate = normalized.rate ?? '1';
  const pitch = normalized.pitch ?? '+0Hz';
  const volume = normalized.ttsVolume ?? '100';
  const escapedText = escapeXml(normalized.text);

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${voiceLocale}">
  <voice name="${escapeXml(normalized.voice)}">
    <prosody rate="${escapeXml(rate)}" pitch="${escapeXml(pitch)}" volume="${escapeXml(volume)}">
      ${escapedText}
    </prosody>
  </voice>
</speak>`;
}

async function runEdgeTtsToFile(
  normalized: NormalizedTtsRequest,
  finalPath: string
): Promise<void> {
  const tmpPath = `${finalPath}.${crypto.randomUUID().slice(0, 8)}.tmp`;
  const tts = new MsEdgeTTS();

  try {
    await tts.setMetadata(normalized.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

    const ssml = buildTtsSsml(normalized);
    const { audioStream } = tts.rawToStream(ssml);

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const writable = fsSync.createWriteStream(tmpPath);

      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        audioStream.destroy();
        writable.destroy();
        reject(err instanceof Error ? err : new Error(String(err)));
      };

      audioStream.once('error', fail);
      writable.once('error', fail);
      writable.once('close', () => {
        if (settled) return;
        settled = true;
        if (writable.bytesWritten > 0) {
          resolve();
        } else {
          reject(new Error('Edge TTS returned an empty audio stream.'));
        }
      });

      audioStream.pipe(writable);
    });

    await fs.rename(tmpPath, finalPath);
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  } finally {
    tts.close();
  }
}

export async function generateTtsAudio(input: TtsGenerateInput): Promise<TtsGenerateResult> {
  const apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  const provider = resolveEffectiveTtsProvider({
    provider: input.provider === 'elevenlabs' ? 'elevenlabs' : 'gemini',
    apiKey,
  });

  const normalized = normalizeTtsRequest({
    text: typeof input.text === 'string' ? input.text : '',
    voice: input.voice ?? DEFAULT_TTS_VOICE,
    provider,
    preferredVoice: input.providerVoice,
    mood: input.mood,
    rate: input.rate,
    pitch: input.pitch,
    ttsVolume: input.volume,
  });

  if (!normalized.text) {
    throw new Error('TTS text cannot be empty.');
  }
  if (normalized.text.length > MAX_TTS_TEXT_LENGTH) {
    throw new Error(`TTS text exceeds maximum length of ${MAX_TTS_TEXT_LENGTH} characters.`);
  }

  await ensureTtsDir();

  const key = buildTtsManifestKey(normalized);
  const candidateExts: Array<'wav' | 'mp3'> =
    provider === 'gemini' ? ['wav', 'mp3'] : ['mp3'];

  for (const ext of candidateExts) {
    const candidateName = buildAudioFileName(key, provider, normalized.voice, normalized.mood, ext);
    const candidatePath = path.join(TTS_DIR, candidateName);
    try {
      const stat = await fs.stat(candidatePath);
      if (stat.isFile() && stat.size >= MIN_AUDIO_BYTES) {
        const durationInSeconds = await probeAudioFileDuration(candidatePath);
        return {
          ok: true,
          key,
          fileName: candidateName,
          url: `/tts/${candidateName}`,
          staticPath: `tts/${candidateName}`,
          filePath: candidatePath,
          voice: normalized.voice,
          provider,
          mood: normalized.mood,
          durationInSeconds,
          cached: true,
        };
      }
      if (stat.isFile() && stat.size < MIN_AUDIO_BYTES) {
        await fs.rm(candidatePath, { force: true }).catch(() => {});
      }
    } catch {
      // Cache miss; check next or synthesize below
    }
  }

  const inflight = inFlightSyntheses.get(key);
  if (inflight) {
    return inflight;
  }

  const task = (async (): Promise<TtsGenerateResult> => {
    let fileName: string;
    let filePath: string;
    let actualProvider: TtsProvider = provider;
    let actualVoice: string = normalized.voice;
    let isCached = false;

    if (provider === 'gemini') {
      try {
        const out = await runGeminiTtsToFile(normalized, apiKey, key);
        const stat = await fs.stat(out.filePath);
        if (!stat.isFile() || stat.size < MIN_AUDIO_BYTES) {
          await fs.rm(out.filePath, { force: true }).catch(() => {});
          throw new Error(
            `Gemini TTS produced empty/too-small file (${stat.size} bytes) for voice "${normalized.voice}".`
          );
        }
        fileName = out.fileName;
        filePath = out.filePath;
      } catch (geminiErr: unknown) {
        const errMessage = geminiErr instanceof Error ? geminiErr.message : String(geminiErr);
        console.error(
          `[tts] Gemini TTS failed (voice="${normalized.voice}", text="${normalized.text.slice(0, 48)}"): ${errMessage}. Falling back to Edge TTS.`
        );
        const fallbackVoice = resolveGeminiFallbackEdgeVoice(normalized.voice, input.voice);
        const edgeNormalized = normalizeTtsRequest({
          text: normalized.text,
          voice: fallbackVoice,
          provider: 'edge',
          mood: input.mood,
          rate: input.rate,
          pitch: input.pitch,
          ttsVolume: input.volume,
        });
        const edgeKey = buildTtsManifestKey(edgeNormalized);
        fileName = buildAudioFileName(
          edgeKey,
          'edge',
          edgeNormalized.voice,
          edgeNormalized.mood,
          'mp3'
        );
        filePath = path.join(TTS_DIR, fileName);
        actualProvider = 'edge';
        actualVoice = edgeNormalized.voice;

        let edgeCached = false;
        try {
          const stat = await fs.stat(filePath);
          if (stat.isFile() && stat.size >= MIN_AUDIO_BYTES) {
            edgeCached = true;
          } else if (stat.isFile()) {
            await fs.rm(filePath, { force: true }).catch(() => {});
          }
        } catch {
          // Synthesize Edge TTS fallback below
        }

        if (!edgeCached) {
          await runEdgeTtsToFile(edgeNormalized, filePath);
        }
        isCached = edgeCached;
      }
    } else if (provider === 'elevenlabs') {
      fileName = buildAudioFileName(key, 'elevenlabs', normalized.voice, normalized.mood, 'mp3');
      filePath = path.join(TTS_DIR, fileName);
      await runElevenLabsTtsToFile(normalized, apiKey, filePath);
    } else {
      fileName = buildAudioFileName(key, 'edge', normalized.voice, normalized.mood, 'mp3');
      filePath = path.join(TTS_DIR, fileName);
      await runEdgeTtsToFile(normalized, filePath);
    }

    const durationInSeconds = await probeAudioFileDuration(filePath);

    return {
      ok: true,
      key,
      fileName,
      url: `/tts/${fileName}`,
      staticPath: `tts/${fileName}`,
      filePath,
      voice: actualVoice,
      provider: actualProvider,
      mood: normalized.mood,
      durationInSeconds,
      cached: isCached,
    };
  })();

  inFlightSyntheses.set(key, task);
  try {
    return await task;
  } finally {
    inFlightSyntheses.delete(key);
  }
}

function resolveStaticStringExpr(
  expr: ts.Expression | undefined,
  constStrings: Map<string, string>,
  scopeVars?: Record<string, string>
): string | undefined {
  if (!expr) return undefined;
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    return expr.text;
  }
  if (ts.isNumericLiteral(expr)) {
    return expr.text;
  }
  if (ts.isIdentifier(expr)) {
    if (scopeVars && expr.text in scopeVars) {
      return scopeVars[expr.text];
    }
    return constStrings.get(expr.text);
  }
  if (ts.isParenthesizedExpression(expr)) {
    return resolveStaticStringExpr(expr.expression, constStrings, scopeVars);
  }
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.expression)) {
    const objName = expr.expression.text;
    const propName = expr.name.text;
    if (scopeVars && `${objName}.${propName}` in scopeVars) {
      return scopeVars[`${objName}.${propName}`];
    }
    if (objName === 'TTS_VOICES') {
      const prop = propName as keyof typeof TTS_VOICES;
      if (prop in TTS_VOICES) {
        return TTS_VOICES[prop];
      }
    }
    if (objName === 'TTS_MOODS') {
      const prop = propName as keyof typeof TTS_MOODS;
      if (prop in TTS_MOODS) {
        return TTS_MOODS[prop];
      }
    }
  }
  return undefined;
}

function extractJsxAttributeValue(
  attr: ts.JsxAttribute,
  constStrings: Map<string, string>,
  scopeVars?: Record<string, string>
): string | undefined {
  const init = attr.initializer;
  if (!init) return undefined;
  if (ts.isStringLiteral(init)) {
    return init.text;
  }
  if (ts.isJsxExpression(init)) {
    return resolveStaticStringExpr(init.expression, constStrings, scopeVars);
  }
  return undefined;
}

type StaticArrayElement = { primitive?: string; props?: Record<string, string> };

function parseStaticObjectProps(
  obj: ts.ObjectLiteralExpression,
  constStrings: Map<string, string>,
  scopeVars?: Record<string, string>
): Record<string, string> {
  const props: Record<string, string> = {};
  for (const prop of obj.properties) {
    if (ts.isPropertyAssignment(prop)) {
      const name = prop.name.getText().replace(/^['"]|['"]$/g, '');
      const val = resolveStaticStringExpr(prop.initializer, constStrings, scopeVars);
      if (val !== undefined) {
        props[name] = val;
      }
    }
  }
  return props;
}

function parseStaticArray(
  arr: ts.ArrayLiteralExpression,
  constStrings: Map<string, string>
): StaticArrayElement[] {
  const out: StaticArrayElement[] = [];
  for (const el of arr.elements) {
    const prim = resolveStaticStringExpr(el, constStrings);
    if (prim !== undefined) {
      out.push({ primitive: prim });
      continue;
    }
    if (ts.isObjectLiteralExpression(el)) {
      out.push({ props: parseStaticObjectProps(el, constStrings) });
    }
  }
  return out;
}

interface ExtractedTtsUsage {
  input: TtsGenerateInput;
  key: string;
  startFrom?: number;
  playbackRate?: number;
  durationInFrames?: number;
  timelineIndex?: number;
  timelineStartFrom?: number;
  timelineGapSec?: number;
  timelineTailSec?: number;
  pauseAfterSeconds?: number;
}

function parseFiniteNum(val?: string): number | undefined {
  if (val === undefined) return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

function collectTtsUsagesFromCode(
  code: string,
  ttsConfig?: TtsClientConfig
): ExtractedTtsUsage[] {
  const sourceFile = ts.createSourceFile(
    'Composition.tsx',
    code,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TSX
  );

  const effectiveProvider = resolveEffectiveTtsProvider(ttsConfig);
  const constStrings = new Map<string, string>();
  const constArrays = new Map<string, StaticArrayElement[]>();

  const collectConsts = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      if (
        ts.isStringLiteral(node.initializer) ||
        ts.isNoSubstitutionTemplateLiteral(node.initializer)
      ) {
        constStrings.set(node.name.text, node.initializer.text);
      } else if (ts.isNumericLiteral(node.initializer)) {
        constStrings.set(node.name.text, node.initializer.text);
      } else if (ts.isArrayLiteralExpression(node.initializer)) {
        const parsed = parseStaticArray(node.initializer, constStrings);
        if (parsed.length > 0) {
          constArrays.set(node.name.text, parsed);
        }
      }
    }
    ts.forEachChild(node, collectConsts);
  };
  collectConsts(sourceFile);

  const usages: ExtractedTtsUsage[] = [];
  let timelineCounter = 0;

  const makeKey = (item: TtsGenerateInput): string | null => {
    const normalized = normalizeTtsRequest({
      text: item.text,
      voice: item.voice,
      provider: effectiveProvider,
      preferredVoice: ttsConfig?.voice,
      mood: item.mood,
      rate: item.rate,
      pitch: item.pitch,
      ttsVolume: item.volume,
    });
    if (!normalized.text) return null;
    return buildTtsManifestKey(normalized);
  };

  const inspectWithScope = (node: ts.Node, scopeVars?: Record<string, string>) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sourceFile);
      if (tagName === 'AutoVoice' || tagName.endsWith('.AutoVoice')) {
        const props: Record<string, string> = {};
        for (const attr of node.attributes.properties) {
          if (ts.isJsxAttribute(attr)) {
            const name = attr.name.getText(sourceFile);
            const val = extractJsxAttributeValue(attr, constStrings, scopeVars);
            if (val !== undefined) {
              props[name] = val;
            }
          }
        }
        if (props.text) {
          const input: TtsGenerateInput = {
            text: props.text,
            voice: props.voice,
            mood: props.mood,
            rate: props.rate,
            pitch: props.pitch,
            volume: props.ttsVolume,
          };
          const key = makeKey(input);
          if (key) {
            usages.push({
              input,
              key,
              startFrom: parseFiniteNum(props.startFrom),
              playbackRate: parseFiniteNum(props.playbackRate),
              durationInFrames: parseFiniteNum(props.durationInFrames),
            });
          }
        }
      }
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sourceFile);
      if (callee === 'useAutoVoice' || callee.endsWith('.useAutoVoice')) {
        const firstArg = node.arguments[0];
        if (firstArg && ts.isObjectLiteralExpression(firstArg)) {
          const props = parseStaticObjectProps(firstArg, constStrings, scopeVars);
          if (props.text) {
            const input: TtsGenerateInput = {
              text: props.text,
              voice: props.voice,
              mood: props.mood,
              rate: props.rate,
              pitch: props.pitch,
              volume: props.ttsVolume,
            };
            const key = makeKey(input);
            if (key) {
              usages.push({
                input,
                key,
                playbackRate: parseFiniteNum(props.playbackRate),
              });
            }
          }
        }
      } else if (callee === 'useAutoVoiceTimeline' || callee.endsWith('.useAutoVoiceTimeline')) {
        const firstArg = node.arguments[0];
        const secondArg = node.arguments[1];
        const opts =
          secondArg && ts.isObjectLiteralExpression(secondArg)
            ? parseStaticObjectProps(secondArg, constStrings, scopeVars)
            : {};
        let elements: StaticArrayElement[] | undefined;
        if (firstArg && ts.isIdentifier(firstArg)) {
          elements = constArrays.get(firstArg.text);
        } else if (firstArg && ts.isArrayLiteralExpression(firstArg)) {
          elements = parseStaticArray(firstArg, constStrings);
        }
        if (elements && elements.length > 0) {
          const tlId = ++timelineCounter;
          const tlStartFrom = parseFiniteNum(opts.startFrom) ?? 0;
          const tlGapSec = parseFiniteNum(opts.gapInSeconds) ?? 0.2;
          const tlTailSec = parseFiniteNum(opts.tailInSeconds) ?? 0.35;
          for (const el of elements) {
            const props = el.props ?? (el.primitive ? { text: el.primitive } : {});
            if (!props.text) continue;
            const input: TtsGenerateInput = {
              text: props.text,
              voice: opts.voice ?? props.voice,
              mood: props.mood,
              rate: props.rate,
              pitch: props.pitch,
              volume: props.ttsVolume,
            };
            const key = makeKey(input);
            if (key) {
              usages.push({
                input,
                key,
                playbackRate: parseFiniteNum(props.playbackRate),
                timelineIndex: tlId,
                timelineStartFrom: tlStartFrom,
                timelineGapSec: tlGapSec,
                timelineTailSec: tlTailSec,
                pauseAfterSeconds: parseFiniteNum(props.pauseAfterSeconds),
              });
            }
          }
        }
      } else if (
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'map' &&
        ts.isIdentifier(node.expression.expression)
      ) {
        const arr = constArrays.get(node.expression.expression.text);
        const cb = node.arguments[0];
        if (arr && cb && (ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
          const firstParam = cb.parameters[0];
          const paramName = firstParam && ts.isIdentifier(firstParam.name) ? firstParam.name.text : null;
          if (paramName) {
            for (const element of arr) {
              const nextScope: Record<string, string> = { ...(scopeVars ?? {}) };
              if (element.primitive !== undefined) {
                nextScope[paramName] = element.primitive;
              } else if (element.props) {
                for (const [k, v] of Object.entries(element.props)) {
                  nextScope[`${paramName}.${k}`] = v;
                }
              }
              inspectWithScope(cb.body, nextScope);
            }
            return;
          }
        }
      }
    }

    ts.forEachChild(node, (child) => inspectWithScope(child, scopeVars));
  };

  inspectWithScope(sourceFile);
  return usages;
}

export function extractTtsRequestsFromCode(
  code: string,
  ttsConfig?: TtsClientConfig
): TtsGenerateInput[] {
  const usages = collectTtsUsagesFromCode(code, ttsConfig);
  const items: TtsGenerateInput[] = [];
  const seenKeys = new Set<string>();
  for (const usage of usages) {
    if (seenKeys.has(usage.key)) continue;
    seenKeys.add(usage.key);
    items.push(usage.input);
  }
  return items;
}

export function estimateRequiredTtsFrames(
  code: string,
  durations: Record<string, number>,
  fps: number,
  ttsConfig?: TtsClientConfig
): number | null {
  const usages = collectTtsUsagesFromCode(code, ttsConfig);
  if (usages.length === 0) return null;

  let maxEndFrame = 0;
  const timelines = new Map<number, ExtractedTtsUsage[]>();

  for (const u of usages) {
    if (u.timelineIndex !== undefined) {
      const list = timelines.get(u.timelineIndex) ?? [];
      list.push(u);
      timelines.set(u.timelineIndex, list);
      continue;
    }

    const rawSec = durations[u.key];
    if (typeof rawSec !== 'number' || !Number.isFinite(rawSec) || rawSec <= 0) {
      continue;
    }
    const rate = u.playbackRate && u.playbackRate > 0 ? u.playbackRate : 1;
    const spokenFrames = Math.ceil((rawSec / rate) * fps) + 1;
    const start = u.startFrom !== undefined ? Math.round(u.startFrom) : 0;
    const dur = u.durationInFrames !== undefined ? Math.round(u.durationInFrames) : spokenFrames;
    maxEndFrame = Math.max(maxEndFrame, start + dur);
  }

  for (const list of timelines.values()) {
    let cursor = Math.round(list[0]?.timelineStartFrom ?? 0);
    const gapFrames = Math.max(0, Math.round((list[0]?.timelineGapSec ?? 0.2) * fps));
    const tailFrames = Math.max(0, Math.round((list[0]?.timelineTailSec ?? 0.35) * fps));
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const rawSec = durations[item.key];
      if (typeof rawSec !== 'number' || !Number.isFinite(rawSec) || rawSec <= 0) {
        continue;
      }
      const rate = item.playbackRate && item.playbackRate > 0 ? item.playbackRate : 1;
      const lineFrames = Math.ceil((rawSec / rate) * fps) + 1;
      const pauseFrames = Math.max(0, Math.round((item.pauseAfterSeconds ?? 0) * fps));
      cursor += lineFrames + pauseFrames + (i < list.length - 1 ? gapFrames : 0);
    }
    maxEndFrame = Math.max(maxEndFrame, cursor + tailFrames);
  }

  return maxEndFrame > 0 ? maxEndFrame : null;
}

export async function prepareTtsBatch(
  items: TtsGenerateInput[],
  ttsConfig?: TtsClientConfig
): Promise<{
  manifest: Record<string, string>;
  durations: Record<string, number>;
  items: TtsGenerateResult[];
}> {
  if (items.length === 0) {
    return { manifest: {}, durations: {}, items: [] };
  }

  const results: TtsGenerateResult[] = [];
  let cursor = 0;

  const workers = Array.from({ length: Math.min(PREPARE_CONCURRENCY, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      const generated = await generateTtsAudio({
        ...item,
        provider: item.provider ?? ttsConfig?.provider,
        apiKey: item.apiKey ?? ttsConfig?.apiKey,
        providerVoice: item.providerVoice ?? ttsConfig?.voice,
      });
      results[index] = generated;
    }
  });

  await Promise.all(workers);

  const manifest: Record<string, string> = {};
  const durations: Record<string, number> = {};
  for (const res of results) {
    if (res) {
      manifest[res.key] = res.staticPath;
      if (typeof res.durationInSeconds === 'number' && Number.isFinite(res.durationInSeconds)) {
        durations[res.key] = res.durationInSeconds;
      }
    }
  }

  return { manifest, durations, items: results };
}

export async function prepareTtsForCode(
  code: string,
  ttsConfig?: TtsClientConfig
): Promise<{
  manifest: Record<string, string>;
  durations: Record<string, number>;
  items: TtsGenerateResult[];
}> {
  const extracted = extractTtsRequestsFromCode(code, ttsConfig);
  return prepareTtsBatch(extracted, ttsConfig);
}

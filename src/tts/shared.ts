export const TTS_VOICES = {
  ARDI: 'id-ID-ArdiNeural',
  GADIS: 'id-ID-GadisNeural',
  MALE: 'id-ID-ArdiNeural',
  FEMALE: 'id-ID-GadisNeural',
} as const;

export const DEFAULT_TTS_VOICE = TTS_VOICES.ARDI;

const VOICE_ALIASES: Record<string, string> = {
  ardi: TTS_VOICES.ARDI,
  male: TTS_VOICES.ARDI,
  pria: TTS_VOICES.ARDI,
  cowok: TTS_VOICES.ARDI,
  'id-id-ardineural': TTS_VOICES.ARDI,
  gadis: TTS_VOICES.GADIS,
  female: TTS_VOICES.GADIS,
  wanita: TTS_VOICES.GADIS,
  cewek: TTS_VOICES.GADIS,
  'id-id-gadisneural': TTS_VOICES.GADIS,
};

export const TTS_MOOD_PRESETS = {
  sleepy: { rate: '-12%', pitch: '-6Hz' },
  tense: { rate: '-8%', pitch: '-10Hz' },
  panic: { rate: '+12%', pitch: '+4Hz' },
  whisper: { rate: '-18%', pitch: '-14Hz' },
} as const;

export type AutoVoiceMood = keyof typeof TTS_MOOD_PRESETS;

export const TTS_MOODS = {
  SLEEPY: 'sleepy',
  TENSE: 'tense',
  PANIC: 'panic',
  WHISPER: 'whisper',
} as const satisfies Record<string, AutoVoiceMood>;

export type TtsEngineProvider = 'gemini' | 'elevenlabs';
export type TtsProvider = TtsEngineProvider | 'edge';

export interface TtsClientConfig {
  provider?: TtsEngineProvider;
  effectiveProvider?: TtsProvider;
  apiKey?: string;
  voice?: string;
}

export const GEMINI_VOICES = ['Charon', 'Puck', 'Fenrir', 'Kore', 'Aoede'] as const;
export const DEFAULT_GEMINI_MALE_VOICE = 'Charon';
export const DEFAULT_GEMINI_FEMALE_VOICE = 'Kore';
export const DEFAULT_ELEVENLABS_MALE_VOICE = 'pNInz6obpgDQGcFmaJgB';
export const DEFAULT_ELEVENLABS_FEMALE_VOICE = '21m00Tcm4TlvDq8ikWAM';

const FEMALE_VOICE_HINTS = new Set([
  'gadis',
  'female',
  'wanita',
  'cewek',
  'id-id-gadisneural',
  'en-us-avaneural',
]);

const GEMINI_VOICE_LOOKUP = new Map(
  ['charon', 'puck', 'fenrir', 'kore', 'aoede', 'zephyr', 'leda', 'orus'].map((v) => [
    v,
    v.charAt(0).toUpperCase() + v.slice(1),
  ])
);

const EDGE_VOICE_OR_ALIAS_SET = new Set([
  ...Object.keys(VOICE_ALIASES),
]);

function isFemaleVoiceHint(voice?: string): boolean {
  const lower = typeof voice === 'string' ? voice.trim().toLowerCase() : '';
  return FEMALE_VOICE_HINTS.has(lower);
}

export function resolveEffectiveTtsProvider(config?: TtsClientConfig): TtsProvider {
  if (!config) return 'edge';
  if (config.effectiveProvider) {
    return config.effectiveProvider;
  }
  const hasKey = typeof config.apiKey === 'string' && config.apiKey.trim().length > 0;
  if (!hasKey) {
    return 'edge';
  }
  return config.provider === 'elevenlabs' ? 'elevenlabs' : 'gemini';
}

export function resolveProviderVoice(
  provider: TtsProvider,
  compositionVoice?: string,
  preferredVoice?: string
): string {
  const compTrimmed = typeof compositionVoice === 'string' ? compositionVoice.trim() : '';
  const prefTrimmed = typeof preferredVoice === 'string' ? preferredVoice.trim() : '';

  if (provider === 'edge') {
    return normalizeVoice(compTrimmed);
  }

  if (provider === 'gemini') {
    const prefLower = prefTrimmed.toLowerCase();
    if (prefTrimmed && prefLower !== 'auto') {
      if (prefLower === 'id-id-ardineural') return DEFAULT_GEMINI_MALE_VOICE;
      if (prefLower === 'id-id-gadisneural') return DEFAULT_GEMINI_FEMALE_VOICE;
      return GEMINI_VOICE_LOOKUP.get(prefLower) ?? prefTrimmed;
    }

    const compLower = compTrimmed.toLowerCase();
    if (compLower === 'auto') {
      return DEFAULT_GEMINI_MALE_VOICE;
    }
    const compGemini = GEMINI_VOICE_LOOKUP.get(compLower);
    if (compGemini) {
      return compGemini;
    }
    return isFemaleVoiceHint(compTrimmed)
      ? DEFAULT_GEMINI_FEMALE_VOICE
      : DEFAULT_GEMINI_MALE_VOICE;
  }

  // ElevenLabs: keep explicit custom ElevenLabs voice IDs passed directly to <AutoVoice>,
  // otherwise use Settings preferredVoice or fall back to standard multilingual defaults.
  const isEdgeOrAlias =
    !compTrimmed ||
    EDGE_VOICE_OR_ALIAS_SET.has(compTrimmed.toLowerCase()) ||
    /^[a-z]{2,}-[A-Z]{2}-.+Neural$/i.test(compTrimmed) ||
    GEMINI_VOICE_LOOKUP.has(compTrimmed.toLowerCase());

  if (!isEdgeOrAlias) {
    return compTrimmed;
  }
  if (prefTrimmed && prefTrimmed.toLowerCase() !== 'auto') {
    return prefTrimmed;
  }
  return isFemaleVoiceHint(compTrimmed)
    ? DEFAULT_ELEVENLABS_FEMALE_VOICE
    : DEFAULT_ELEVENLABS_MALE_VOICE;
}

export interface NormalizedTtsRequest {
  text: string;
  voice: string;
  provider: TtsProvider;
  mood?: AutoVoiceMood;
  rate?: string;
  pitch?: string;
  ttsVolume?: string;
}

export function normalizeMood(mood?: string): AutoVoiceMood | undefined {
  const trimmed = typeof mood === 'string' ? mood.trim().toLowerCase() : '';
  if (!trimmed) {
    return undefined;
  }
  return Object.prototype.hasOwnProperty.call(TTS_MOOD_PRESETS, trimmed)
    ? (trimmed as AutoVoiceMood)
    : undefined;
}

export function normalizeVoice(voice?: string): string {
  const trimmed = typeof voice === 'string' ? voice.trim() : '';
  if (!trimmed) {
    return DEFAULT_TTS_VOICE;
  }
  const alias = VOICE_ALIASES[trimmed.toLowerCase()];
  return alias ?? trimmed;
}

function normalizeProsodyValue(value?: string | number): string | undefined {
  if (value === undefined || value === null) return undefined;
  const str = String(value).trim();
  return str.length > 0 ? str : undefined;
}

export function normalizeTtsRequest(input: {
  text: string;
  voice?: string;
  provider?: TtsProvider;
  preferredVoice?: string;
  mood?: string;
  rate?: string | number;
  pitch?: string;
  ttsVolume?: string | number;
  volume?: string | number;
}): NormalizedTtsRequest {
  const provider: TtsProvider = input.provider ?? 'edge';
  const mood = normalizeMood(input.mood);
  const moodPreset = mood ? TTS_MOOD_PRESETS[mood] : undefined;

  return {
    text: input.text.trim(),
    voice: resolveProviderVoice(provider, input.voice, input.preferredVoice),
    provider,
    mood,
    rate: normalizeProsodyValue(input.rate) ?? moodPreset?.rate,
    pitch: normalizeProsodyValue(input.pitch) ?? moodPreset?.pitch,
    ttsVolume: normalizeProsodyValue(input.ttsVolume ?? input.volume),
  };
}

export function buildTtsManifestKey(req: NormalizedTtsRequest): string {
  return JSON.stringify([
    req.provider,
    req.text,
    req.voice,
    req.mood ?? '',
    req.rate ?? '',
    req.pitch ?? '',
    req.ttsVolume ?? '',
  ]);
}

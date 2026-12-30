import { lineKey } from './types';

/**
 * Cari teks dialog langsung dari code, supaya dialog di dalam <Sequence> yang belum diputar pun
 * sudah muncul di panel audio.
 */
export function scanDialogTexts(code: string): string[] {
  if (!/\b(AutoVoice|useAutoVoice|useAutoVoiceTimeline|RobloxScene)\b/.test(code)) return [];
  const found = new Set<string>();
  const patterns = [
    /\b(?:text|teks)\s*:\s*(["'`])((?:\\.|(?!\1)[^\\\n])+)\1/g,
    /<AutoVoice\b[^>]*?\btext=\{?\s*(["'`])((?:\\.|(?!\1)[^\\])+)\1/g,
  ];
  for (const re of patterns) {
    for (const m of code.matchAll(re)) {
      const text = lineKey(m[2].replace(/\\(['"`\\])/g, '$1'));
      if (text && !text.includes('${')) found.add(text);
    }
  }
  return [...found];
}

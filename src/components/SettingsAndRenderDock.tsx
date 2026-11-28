import React, { useState } from 'react';
import { Download, Eye, EyeOff, Film, FolderOpen, KeyRound, Loader2 } from 'lucide-react';
import { GEMINI_VOICES, type TtsEngineProvider } from '../tts/shared';

export interface ResolutionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { id: '1080x1920', label: '1080 × 1920 · Vertical 9:16', width: 1080, height: 1920 },
  { id: '1920x1080', label: '1920 × 1080 · Landscape 16:9', width: 1920, height: 1080 },
  { id: '1080x1080', label: '1080 × 1080 · Square 1:1', width: 1080, height: 1080 },
];

export interface RenderStatus {
  jobId: string;
  stage: 'queued' | 'bundling' | 'selecting' | 'rendering' | 'done' | 'error';
  progress: number;
  message: string;
  renderedFrames?: number;
  totalFrames?: number;
  fileName?: string;
  downloadUrl?: string;
  outputPath?: string;
  elapsedMs?: number;
}

interface SettingsAndRenderDockProps {
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  durationUnit: 'seconds' | 'frames';
  onResolutionPresetChange: (presetId: string) => void;
  onWidthChange: (w: number) => void;
  onHeightChange: (h: number) => void;
  onFpsChange: (fps: number) => void;
  onDurationUnitChange: (unit: 'seconds' | 'frames') => void;
  onDurationValueChange: (val: number) => void;
  autoSyncDuration: boolean;
  ttsRequiredFrames: number | null;
  onToggleAutoSyncDuration: () => void;
  ttsProvider: TtsEngineProvider;
  ttsApiKey: string;
  ttsVoice: string;
  onTtsProviderChange: (provider: TtsEngineProvider) => void;
  onTtsApiKeyChange: (apiKey: string) => void;
  onTtsApiKeyCommit: () => void;
  onTtsVoiceChange: (voice: string) => void;
  onTtsVoiceCommit: () => void;
  onRender: () => void;
  renderStatus: RenderStatus | null;
  isRendering: boolean;
  canRender: boolean;
}

export const SettingsAndRenderDock: React.FC<SettingsAndRenderDockProps> = ({
  width,
  height,
  fps,
  durationInFrames,
  durationUnit,
  onResolutionPresetChange,
  onWidthChange,
  onHeightChange,
  onFpsChange,
  onDurationUnitChange,
  onDurationValueChange,
  autoSyncDuration,
  ttsRequiredFrames,
  onToggleAutoSyncDuration,
  ttsProvider,
  ttsApiKey,
  ttsVoice,
  onTtsProviderChange,
  onTtsApiKeyChange,
  onTtsApiKeyCommit,
  onTtsVoiceChange,
  onTtsVoiceCommit,
  onRender,
  renderStatus,
  isRendering,
  canRender,
}) => {
  const [showApiKey, setShowApiKey] = useState(false);
  const hasApiKey = ttsApiKey.trim().length > 0;
  const matchedPreset = RESOLUTION_PRESETS.find(
    (p) => p.width === width && p.height === height
  );
  const presetValue = matchedPreset ? matchedPreset.id : 'custom';

  const durationInputValue =
    durationUnit === 'seconds'
      ? Number((durationInFrames / fps).toFixed(2))
      : durationInFrames;

  const progressPct = renderStatus ? Math.max(0, Math.min(100, renderStatus.progress)) : 0;

  return (
    <div className="shrink-0 border-t border-[#222630] bg-[#111317] p-3.5">
      {/* Settings Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Resolution */}
        <div className="lg:col-span-5">
          <label className="mb-1.5 block font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
            Resolution
          </label>
          <div className="flex gap-1.5">
            <select
              value={presetValue}
              onChange={(e) => onResolutionPresetChange(e.target.value)}
              className="h-8 min-w-0 flex-1 border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
            >
              {RESOLUTION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
              <option value="custom">Custom Dimensions</option>
            </select>
            <input
              type="number"
              min={64}
              max={3840}
              value={width}
              onChange={(e) => onWidthChange(Number(e.target.value))}
              aria-label="Width"
              className="font-mono-tech h-8 w-16 border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
            />
            <span className="flex items-center font-mono-tech text-xs text-[#5E6574]">×</span>
            <input
              type="number"
              min={64}
              max={3840}
              value={height}
              onChange={(e) => onHeightChange(Number(e.target.value))}
              aria-label="Height"
              className="font-mono-tech h-8 w-16 border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
            />
          </div>
        </div>

        {/* FPS */}
        <div className="lg:col-span-3">
          <label className="mb-1.5 block font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
            Frame Rate
          </label>
          <div className="grid h-8 grid-cols-3 border border-[#282D38] bg-[#171A21]">
            {[24, 30, 60].map((v) => {
              const active = fps === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => onFpsChange(v)}
                  className={`font-mono-tech text-xs transition-colors ${
                    active
                      ? 'bg-[#ECEEF2] font-semibold text-[#0B0C0E]'
                      : 'text-[#A1A7B3] hover:text-white'
                  }`}
                >
                  {v}
                </button>
              );
            })}
          </div>
        </div>

        {/* Duration */}
        <div className="lg:col-span-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="block font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
              Duration ({durationInFrames}F / {(durationInFrames / fps).toFixed(2)}s)
            </label>
            {ttsRequiredFrames !== null &&
              !autoSyncDuration &&
              durationInFrames < ttsRequiredFrames && (
                <button
                  type="button"
                  onClick={onToggleAutoSyncDuration}
                  title="Auto-sync duration so TTS audio is not clipped"
                  className="font-mono-tech text-[10px] text-amber-400 underline-offset-2 hover:underline"
                >
                  Needs {ttsRequiredFrames}F · Sync
                </button>
              )}
          </div>
          <div className="flex h-8">
            <input
              type="number"
              min={durationUnit === 'seconds' ? 0.5 : 1}
              max={durationUnit === 'seconds' ? 600 : 18000}
              step={durationUnit === 'seconds' ? 0.5 : 1}
              value={durationInputValue}
              onChange={(e) => onDurationValueChange(Number(e.target.value))}
              className="font-mono-tech min-w-0 flex-1 border border-[#282D38] bg-[#171A21] px-2.5 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
            />
            <button
              type="button"
              onClick={() =>
                onDurationUnitChange(durationUnit === 'seconds' ? 'frames' : 'seconds')
              }
              className="font-mono-tech border border-l-0 border-[#282D38] bg-[#1C2029] px-2.5 text-[11px] text-[#C7CCD6] uppercase hover:text-white"
            >
              {durationUnit === 'seconds' ? 'SEC' : 'FRM'}
            </button>
            <button
              type="button"
              onClick={onToggleAutoSyncDuration}
              title={
                autoSyncDuration
                  ? 'Auto-sync composition duration to TTS audio is ON'
                  : 'Enable auto-sync composition duration to TTS audio'
              }
              className={`font-mono-tech border border-l-0 border-[#282D38] px-2 text-[10px] uppercase transition-colors ${
                autoSyncDuration
                  ? 'bg-[#FF4D2E]/20 font-semibold text-[#FF7B5C]'
                  : 'bg-[#171A21] text-[#6E7687] hover:text-[#C7CCD6]'
              }`}
            >
              AUTO
            </button>
          </div>
        </div>
      </div>

      {/* Voice AI / Auto-TTS Settings */}
      <div className="mt-3 border-t border-[#1E222B] pt-3">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Provider */}
          <div className="lg:col-span-4">
            <label className="mb-1.5 block font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
              Voice AI Provider
            </label>
            <select
              value={ttsProvider}
              onChange={(e) => onTtsProviderChange(e.target.value as TtsEngineProvider)}
              aria-label="Voice AI Provider"
              className="h-8 w-full border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
            >
              <option value="gemini">Gemini Audio (Google AI Studio)</option>
              <option value="elevenlabs">ElevenLabs (Multilingual v2)</option>
            </select>
          </div>

          {/* Voice Preset / ID */}
          <div className="lg:col-span-3">
            <label className="mb-1.5 block font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
              {ttsProvider === 'gemini' ? 'Gemini Voice' : 'ElevenLabs Voice ID'}
            </label>
            {ttsProvider === 'gemini' ? (
              <select
                value={ttsVoice || 'auto'}
                onChange={(e) => onTtsVoiceChange(e.target.value)}
                aria-label="Gemini Voice"
                className="h-8 w-full border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] outline-none focus:border-[#FF4D2E]"
              >
                <option value="auto">Auto (Charon / Kore)</option>
                {GEMINI_VOICES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={ttsVoice}
                onChange={(e) => onTtsVoiceChange(e.target.value)}
                onBlur={onTtsVoiceCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onTtsVoiceCommit();
                }}
                placeholder="Default (Adam / Rachel)"
                aria-label="ElevenLabs Voice ID"
                className="font-mono-tech h-8 w-full border border-[#282D38] bg-[#171A21] px-2 text-xs text-[#ECEEF2] placeholder-[#5E6574] outline-none focus:border-[#FF4D2E]"
              />
            )}
          </div>

          {/* API Key */}
          <div className="lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="flex items-center gap-1 font-mono-tech text-[10px] tracking-wider text-[#8E95A3] uppercase">
                <KeyRound className="h-3 w-3" />
                <span>API Key</span>
              </label>
              <span
                className={`font-mono-tech text-[10px] ${
                  hasApiKey ? 'text-emerald-400' : 'text-amber-400/90'
                }`}
              >
                {hasApiKey
                  ? ttsProvider === 'gemini'
                    ? 'Active: Gemini Audio'
                    : 'Active: ElevenLabs'
                  : 'Fallback: Edge TTS'}
              </span>
            </div>
            <div className="flex h-8">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={ttsApiKey}
                onChange={(e) => onTtsApiKeyChange(e.target.value)}
                onBlur={onTtsApiKeyCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onTtsApiKeyCommit();
                }}
                placeholder={
                  ttsProvider === 'gemini'
                    ? 'AIza... (kosong = Edge TTS)'
                    : 'sk_... (kosong = Edge TTS)'
                }
                autoComplete="off"
                spellCheck={false}
                aria-label="API Key"
                className="font-mono-tech min-w-0 flex-1 border border-[#282D38] bg-[#171A21] px-2.5 text-xs text-[#ECEEF2] placeholder-[#5E6574] outline-none focus:border-[#FF4D2E]"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                title={showApiKey ? 'Hide API Key' : 'Show API Key'}
                aria-label={showApiKey ? 'Hide API Key' : 'Show API Key'}
                className="flex w-8 items-center justify-center border border-l-0 border-[#282D38] bg-[#1C2029] text-[#A1A7B3] hover:text-white"
              >
                {showApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Render Action & Progress */}
      <div className="mt-3.5 border-t border-[#1E222B] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onRender}
            disabled={isRendering || !canRender}
            className="inline-flex h-9 items-center gap-2 bg-[#FF4D2E] px-4 text-xs font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#FF6145] disabled:cursor-not-allowed disabled:bg-[#3A2320] disabled:text-[#8E7672]"
          >
            {isRendering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Film className="h-3.5 w-3.5" />
            )}
            <span>{isRendering ? 'Rendering MP4...' : 'Render Video (MP4)'}</span>
          </button>

          {renderStatus?.stage === 'done' && renderStatus.downloadUrl && (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 border border-[#282D38] bg-[#161920] px-2.5 py-1.5 font-mono-tech text-[11px] text-[#A1A7B3]">
                <FolderOpen className="h-3.5 w-3.5 text-emerald-400" />
                {renderStatus.outputPath}
              </span>
              <a
                href={renderStatus.downloadUrl}
                download={renderStatus.fileName}
                className="inline-flex h-9 items-center gap-2 border border-emerald-500/50 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download MP4</span>
              </a>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {renderStatus && (
          <div className="mt-2.5">
            <div className="mb-1 flex items-center justify-between font-mono-tech text-[11px]">
              <span
                className={
                  renderStatus.stage === 'error'
                    ? 'text-red-400'
                    : renderStatus.stage === 'done'
                      ? 'text-emerald-400'
                      : 'text-[#C7CCD6]'
                }
              >
                {renderStatus.message}
              </span>
              <span className="text-[#ECEEF2]">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden bg-[#1D212A]">
              <div
                style={{ width: `${progressPct}%` }}
                className={`h-full transition-all duration-150 ${
                  renderStatus.stage === 'error'
                    ? 'bg-red-500'
                    : renderStatus.stage === 'done'
                      ? 'bg-emerald-500'
                      : 'bg-[#FF4D2E]'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

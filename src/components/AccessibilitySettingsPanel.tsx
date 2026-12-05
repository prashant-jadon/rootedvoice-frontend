'use client'

import { useAccessibility, CaptionSize, ResponseMode } from '@/contexts/AccessibilityContext'
import ReadAloudButton from './ReadAloudButton'
import SymbolBoard from './SymbolBoard'

interface AccessibilitySettingsPanelProps {
  open: boolean
  onClose: () => void
}

const CAPTION_SIZES: { value: CaptionSize; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'xlarge', label: 'Extra large' },
]

const RESPONSE_MODES: { value: ResponseMode; label: string; hint: string }[] = [
  { value: 'standard', label: 'Standard', hint: 'Type responses as usual' },
  { value: 'yesno', label: 'Yes / No', hint: 'Large yes/no buttons' },
  { value: 'visual', label: 'Visual choices', hint: 'Pick from picture options' },
]

/**
 * Client-facing accessibility control panel (Feature 1). Writes through the
 * AccessibilityContext, which persists to the server and localStorage.
 */
export default function AccessibilitySettingsPanel({
  open,
  onClose,
}: AccessibilitySettingsPanelProps) {
  const { settings, update, reset, preferredLanguage } = useAccessibility()

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/30"
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility settings"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-md overflow-y-auto bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-4">
          <h2 className="text-lg font-semibold text-gray-900">Accessibility</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="space-y-6 p-4">
          {/* Master toggle */}
          <label className="flex items-center justify-between">
            <span className="font-medium text-gray-900">Accessibility mode</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="h-5 w-5 accent-emerald-600"
            />
          </label>

          <fieldset disabled={!settings.enabled} className={settings.enabled ? '' : 'opacity-50'}>
            {/* Text to speech */}
            <div className="mb-5">
              <label className="flex items-center justify-between">
                <span className="text-gray-800">Read text aloud</span>
                <input
                  type="checkbox"
                  checked={settings.textToSpeech}
                  onChange={(e) => update({ textToSpeech: e.target.checked })}
                  className="h-5 w-5 accent-emerald-600"
                />
              </label>
              <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                <ReadAloudButton text="This is how text will be read aloud." lang={preferredLanguage} />
                <span>Test the voice</span>
              </div>
            </div>

            {/* Font size */}
            <div className="mb-5">
              <label className="mb-1 block text-gray-800">
                Text size: {Math.round(settings.fontScale * 100)}%
              </label>
              <input
                type="range"
                min={1}
                max={2}
                step={0.1}
                value={settings.fontScale}
                onChange={(e) => update({ fontScale: parseFloat(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </div>

            {/* Line spacing */}
            <div className="mb-5">
              <label className="mb-1 block text-gray-800">
                Line spacing: {settings.lineSpacing.toFixed(1)}
              </label>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.1}
                value={settings.lineSpacing}
                onChange={(e) => update({ lineSpacing: parseFloat(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </div>

            {/* Captions */}
            <div className="mb-5">
              <label className="flex items-center justify-between">
                <span className="text-gray-800">Show captions</span>
                <input
                  type="checkbox"
                  checked={settings.captions.visible}
                  onChange={(e) => update({ captions: { ...settings.captions, visible: e.target.checked } })}
                  className="h-5 w-5 accent-emerald-600"
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAPTION_SIZES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => update({ captions: { ...settings.captions, size: s.value } })}
                    className={`rounded-full border px-3 py-1 text-sm ${
                      settings.captions.size === s.value
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-gray-300 text-gray-600'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Simplified language */}
            <div className="mb-5">
              <label className="flex items-center justify-between">
                <span className="text-gray-800">Simplify instructions</span>
                <input
                  type="checkbox"
                  checked={settings.simplifiedLanguage}
                  onChange={(e) => update({ simplifiedLanguage: e.target.checked })}
                  className="h-5 w-5 accent-emerald-600"
                />
              </label>
            </div>

            {/* Response mode */}
            <div className="mb-5">
              <span className="mb-2 block text-gray-800">How I respond</span>
              <div className="space-y-2">
                {RESPONSE_MODES.map((m) => (
                  <label
                    key={m.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                      settings.responseMode === m.value
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="responseMode"
                      checked={settings.responseMode === m.value}
                      onChange={() => update({ responseMode: m.value })}
                      className="mt-1 accent-emerald-600"
                    />
                    <span>
                      <span className="block font-medium text-gray-800">{m.label}</span>
                      <span className="block text-sm text-gray-500">{m.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Symbol board */}
            <div className="mb-5">
              <label className="flex items-center justify-between">
                <span className="text-gray-800">Picture communication board</span>
                <input
                  type="checkbox"
                  checked={settings.symbolBoard.enabled}
                  onChange={(e) => update({ symbolBoard: { enabled: e.target.checked } })}
                  className="h-5 w-5 accent-emerald-600"
                />
              </label>
              {settings.symbolBoard.enabled && (
                <div className="mt-3">
                  <SymbolBoard />
                </div>
              )}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={reset}
            className="text-sm text-gray-500 underline hover:text-gray-700"
          >
            Reset to defaults
          </button>
        </div>
      </div>
    </div>
  )
}

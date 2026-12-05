'use client'

import { speak, ttsSupported } from '@/lib/tts'
import { useAccessibility } from '@/contexts/AccessibilityContext'

export interface ResponseChoice {
  label: string
  value: string
  emoji?: string
}

interface ResponseOptionsProps {
  /** 'yesno' shows large Yes/No; 'visual' shows the provided choices as big tiles. */
  mode?: 'yesno' | 'visual'
  choices?: ResponseChoice[]
  onRespond: (choice: ResponseChoice) => void
  className?: string
}

const YES_NO: ResponseChoice[] = [
  { label: 'Yes', value: 'yes', emoji: '👍' },
  { label: 'No', value: 'no', emoji: '👎' },
]

/**
 * Alternative response options (Feature 1 — Accessibility mode): large-target
 * Yes/No or visual-choice buttons a client can use instead of typing. The
 * selection is emitted so the clinician can capture the response.
 */
export default function ResponseOptions({
  mode,
  choices,
  onRespond,
  className,
}: ResponseOptionsProps) {
  const { preferredLanguage, settings } = useAccessibility()
  const effectiveMode = mode || (settings.responseMode === 'visual' ? 'visual' : 'yesno')
  const set = effectiveMode === 'visual' && choices && choices.length ? choices : YES_NO

  const handle = (choice: ResponseChoice) => {
    if (ttsSupported()) speak(choice.label, preferredLanguage)
    onRespond(choice)
  }

  return (
    <div
      className={className || 'flex flex-wrap gap-3'}
      role="group"
      aria-label="Response options"
    >
      {set.map((choice) => (
        <button
          key={choice.value}
          type="button"
          onClick={() => handle(choice)}
          className="flex min-w-[96px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-5 py-4 text-lg font-semibold text-gray-800 transition hover:border-emerald-500 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {choice.emoji && (
            <span className="text-3xl leading-none" aria-hidden="true">
              {choice.emoji}
            </span>
          )}
          <span className="mt-1">{choice.label}</span>
        </button>
      ))}
    </div>
  )
}

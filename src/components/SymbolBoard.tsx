'use client'

import { speak, ttsSupported } from '@/lib/tts'
import { useAccessibility } from '@/contexts/AccessibilityContext'

export interface SymbolChoice {
  label: string
  emoji: string
  /** What to speak / emit when tapped. Defaults to label. */
  say?: string
}

interface SymbolBoardProps {
  /** Override the default core-vocabulary set. */
  symbols?: SymbolChoice[]
  onSelect?: (choice: SymbolChoice) => void
  className?: string
}

/**
 * Picture-based communication board (Feature 1 — Accessibility mode).
 * Ships a curated CORE-VOCABULARY set (yes/no, feelings, common needs/actions).
 * A full licensed AAC symbol library is a separate later add-on.
 *
 * Tapping a tile speaks it (if TTS available) and emits the selection so a
 * clinician can see the client's response.
 */
const CORE_VOCABULARY: SymbolChoice[] = [
  { label: 'Yes', emoji: '👍' },
  { label: 'No', emoji: '👎' },
  { label: 'More', emoji: '➕' },
  { label: 'Stop', emoji: '✋' },
  { label: 'Help', emoji: '🆘' },
  { label: 'I don’t know', emoji: '🤷', say: 'I don’t know' },
  { label: 'Happy', emoji: '😀' },
  { label: 'Sad', emoji: '😢' },
  { label: 'Hurt / Pain', emoji: '🤕', say: 'It hurts' },
  { label: 'Tired', emoji: '😴' },
  { label: 'Hungry', emoji: '🍎', say: 'I am hungry' },
  { label: 'Thirsty', emoji: '🥤', say: 'I am thirsty' },
  { label: 'Bathroom', emoji: '🚻', say: 'I need the bathroom' },
  { label: 'Repeat', emoji: '🔁', say: 'Please repeat' },
  { label: 'Slow down', emoji: '🐢', say: 'Please slow down' },
  { label: 'Finished', emoji: '✅', say: 'I am finished' },
]

export default function SymbolBoard({ symbols, onSelect, className }: SymbolBoardProps) {
  const { preferredLanguage } = useAccessibility()
  const set = symbols && symbols.length ? symbols : CORE_VOCABULARY

  const handleTap = (choice: SymbolChoice) => {
    const phrase = choice.say || choice.label
    if (ttsSupported()) speak(phrase, preferredLanguage)
    onSelect?.(choice)
  }

  return (
    <div
      className={className || 'rounded-xl border border-gray-200 bg-white p-3'}
      role="group"
      aria-label="Communication board"
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {set.map((choice) => (
          <button
            key={choice.label}
            type="button"
            onClick={() => handleTap(choice)}
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-3 text-center transition hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            aria-label={choice.label}
          >
            <span className="text-3xl leading-none" aria-hidden="true">
              {choice.emoji}
            </span>
            <span className="mt-1 text-sm font-medium text-gray-700">{choice.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

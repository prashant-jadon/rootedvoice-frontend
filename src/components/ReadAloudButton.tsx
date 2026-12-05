'use client'

import { useState } from 'react'
import { speak, stopSpeaking, ttsSupported } from '@/lib/tts'
import { useAccessibility } from '@/contexts/AccessibilityContext'

interface ReadAloudButtonProps {
  text: string
  /** Language code (app short form or BCP-47). Falls back to the client's preferred language. */
  lang?: string
  className?: string
  label?: string
}

/**
 * A speaker button that reads the given text aloud in the client's preferred
 * language (Feature 1 — Accessibility mode). Renders nothing if the browser
 * has no speech synthesis support.
 */
export default function ReadAloudButton({ text, lang, className, label }: ReadAloudButtonProps) {
  const { preferredLanguage } = useAccessibility()
  const [speaking, setSpeaking] = useState(false)

  if (!ttsSupported()) return null

  const handleClick = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    speak(text, lang || preferredLanguage)
    // Best-effort reset; speechSynthesis has no reliable 'end' in all browsers.
    const approx = Math.max(1500, text.length * 60)
    setTimeout(() => setSpeaking(false), approx)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label || (speaking ? 'Stop reading' : 'Read aloud')}
      title={label || (speaking ? 'Stop reading' : 'Read aloud')}
      className={
        className ||
        'inline-flex items-center justify-center rounded-full p-2 text-emerald-700 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500'
      }
    >
      {speaking ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" />
        </svg>
      )}
    </button>
  )
}

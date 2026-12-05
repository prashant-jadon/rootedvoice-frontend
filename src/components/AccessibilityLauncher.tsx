'use client'

import { useState } from 'react'
import AccessibilitySettingsPanel from './AccessibilitySettingsPanel'
import { useAccessibility } from '@/contexts/AccessibilityContext'

/**
 * Floating accessibility button available on every page. Opens the settings
 * panel (Feature 1). Shows a small dot when accessibility mode is active.
 */
export default function AccessibilityLauncher() {
  const [open, setOpen] = useState(false)
  const { settings } = useAccessibility()

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open accessibility settings"
        title="Accessibility"
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
      >
        {/* Universal accessibility glyph */}
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="4" r="2" />
          <path d="M12 7c-2.2 0-4.4-.3-6-1l-.5 1.9c1.3.5 2.9.8 4.5.97V13l-1.8 6 1.9.6L12 14.5 13.9 19.6l1.9-.6L16 13V8.84c1.6-.17 3.2-.47 4.5-.97L20 6c-1.6.7-3.8 1-6 1z" />
        </svg>
        {settings.enabled && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-amber-400" />
        )}
      </button>
      <AccessibilitySettingsPanel open={open} onClose={() => setOpen(false)} />
    </>
  )
}

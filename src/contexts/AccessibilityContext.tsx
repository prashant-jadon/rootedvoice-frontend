'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { clientAPI } from '@/lib/api'
import { primeVoices } from '@/lib/tts'

export type CaptionSize = 'small' | 'medium' | 'large' | 'xlarge'
export type ResponseMode = 'standard' | 'yesno' | 'visual'

export interface AccessibilitySettings {
  enabled: boolean
  textToSpeech: boolean
  fontScale: number
  lineSpacing: number
  captions: { visible: boolean; size: CaptionSize }
  simplifiedLanguage: boolean
  responseMode: ResponseMode
  symbolBoard: { enabled: boolean }
}

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  enabled: false,
  textToSpeech: false,
  fontScale: 1,
  lineSpacing: 1.5,
  captions: { visible: true, size: 'medium' },
  simplifiedLanguage: false,
  responseMode: 'standard',
  symbolBoard: { enabled: false },
}

const STORAGE_KEY = 'rv_accessibility'
const LANG_KEY = 'rv_accessibility_lang'

interface AccessibilityContextType {
  settings: AccessibilitySettings
  preferredLanguage: string
  isReady: boolean
  update: (patch: Partial<AccessibilitySettings>) => void
  reset: () => void
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined)

function mergeSettings(
  base: AccessibilitySettings,
  patch: Partial<AccessibilitySettings>
): AccessibilitySettings {
  return {
    ...base,
    ...patch,
    captions: { ...base.captions, ...(patch.captions || {}) },
    symbolBoard: { ...base.symbolBoard, ...(patch.symbolBoard || {}) },
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [settings, setSettings] = useState<AccessibilitySettings>(DEFAULT_ACCESSIBILITY)
  const [preferredLanguage, setPreferredLanguage] = useState('en')
  const [isReady, setIsReady] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 1) Instant load from localStorage for a flicker-free experience.
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setSettings(mergeSettings(DEFAULT_ACCESSIBILITY, JSON.parse(raw)))
      const lang = localStorage.getItem(LANG_KEY)
      if (lang) setPreferredLanguage(lang)
    } catch {
      /* ignore */
    }
    primeVoices()
    setIsReady(true)
  }, [])

  // 2) When a client signs in, sync from the server (source of truth).
  useEffect(() => {
    let cancelled = false
    const sync = async () => {
      if (user?.role !== 'client') return
      try {
        const res = await clientAPI.getAccessibility()
        const data = res.data?.data
        if (cancelled || !data) return
        if (data.accessibility) {
          const merged = mergeSettings(DEFAULT_ACCESSIBILITY, data.accessibility)
          setSettings(merged)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
        }
        if (data.preferredLanguage) {
          setPreferredLanguage(data.preferredLanguage)
          localStorage.setItem(LANG_KEY, data.preferredLanguage)
        }
      } catch {
        /* keep local settings on failure */
      }
    }
    sync()
    return () => {
      cancelled = true
    }
  }, [user?.role])

  // 3) Apply settings to the document (font scale, line spacing, mode class).
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (settings.enabled) {
      root.style.fontSize = `${Math.round(settings.fontScale * 100)}%`
      root.style.setProperty('--rv-line-spacing', String(settings.lineSpacing))
      root.classList.add('rv-a11y')
    } else {
      root.style.fontSize = ''
      root.style.removeProperty('--rv-line-spacing')
      root.classList.remove('rv-a11y')
    }
  }, [settings.enabled, settings.fontScale, settings.lineSpacing])

  const update = useCallback(
    (patch: Partial<AccessibilitySettings>) => {
      setSettings((prev) => {
        const next = mergeSettings(prev, patch)
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          /* ignore */
        }
        // Debounced write-through to the server (clients only).
        if (user?.role === 'client') {
          if (saveTimer.current) clearTimeout(saveTimer.current)
          saveTimer.current = setTimeout(() => {
            clientAPI.updateAccessibility(next).catch(() => undefined)
          }, 600)
        }
        return next
      })
    },
    [user?.role]
  )

  const reset = useCallback(() => update(DEFAULT_ACCESSIBILITY), [update])

  return (
    <AccessibilityContext.Provider
      value={{ settings, preferredLanguage, isReady, update, reset }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext)
  if (ctx === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider')
  }
  return ctx
}

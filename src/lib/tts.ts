'use client'

/**
 * Text-to-speech helper over the Web Speech API (window.speechSynthesis).
 * Maps the app's short language codes to BCP-47 tags and picks the best
 * available installed voice for that language. Used by Accessibility mode
 * (Feature 1) to read on-screen text and captions aloud.
 */

const LANG_MAP: Record<string, string> = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-SA',
  pt: 'pt-BR',
  ru: 'ru-RU',
  it: 'it-IT',
  hi: 'hi-IN',
  nl: 'nl-NL',
  pl: 'pl-PL',
  tr: 'tr-TR',
  vi: 'vi-VN',
}

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function toBcp47(lang?: string): string {
  if (!lang) return 'en-US'
  if (lang.includes('-')) return lang
  return LANG_MAP[lang] || 'en-US'
}

function pickVoice(bcp47: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return undefined
  const exact = voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase())
  if (exact) return exact
  const prefix = bcp47.split('-')[0].toLowerCase()
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
}

export interface SpeakOptions {
  rate?: number
  pitch?: number
}

/**
 * Speak the given text in the given language. Cancels anything already
 * speaking. Safe to call when unsupported (no-op).
 */
export function speak(text: string, lang?: string, opts?: SpeakOptions): void {
  if (!ttsSupported() || !text || !text.trim()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utter = new SpeechSynthesisUtterance(text)
  const bcp47 = toBcp47(lang)
  utter.lang = bcp47
  const voice = pickVoice(bcp47)
  if (voice) utter.voice = voice
  utter.rate = opts?.rate ?? 0.95
  utter.pitch = opts?.pitch ?? 1
  synth.speak(utter)
}

export function stopSpeaking(): void {
  if (ttsSupported()) window.speechSynthesis.cancel()
}

/**
 * Some browsers load voices asynchronously. Call once to warm the voice list
 * so the first speak() can pick a language-specific voice.
 */
export function primeVoices(): void {
  if (!ttsSupported()) return
  // Touch getVoices() and subscribe to the change event.
  window.speechSynthesis.getVoices()
}

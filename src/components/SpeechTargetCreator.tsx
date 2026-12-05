'use client'

import { useRef, useState } from 'react'
import { speechAPI } from '@/lib/api'
import {
  AudioRecorder,
  RecordingResult,
  recorderSupported,
  fileExtForMime,
} from '@/lib/audioRecorder'
import type { SpeechTarget } from '@/lib/speechTypes'

interface SpeechTargetCreatorProps {
  defaultLanguage?: string
  onCreated?: (target: SpeechTarget) => void
}

const LANGS = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'ko', 'ar', 'pt', 'ru', 'it', 'hi', 'nl', 'pl', 'tr', 'vi']
const CATEGORIES = ['articulation', 'phonology', 'motor-speech', 'fluency', 'other']
const POSITIONS = ['any', 'initial', 'medial', 'final', 'blend']

/**
 * Therapist-facing form to author a speech-sound target (Feature 2), with an
 * optional reference pronunciation recording (e.g. from a native speaker).
 */
export default function SpeechTargetCreator({ defaultLanguage = 'en', onCreated }: SpeechTargetCreatorProps) {
  const [language, setLanguage] = useState(defaultLanguage)
  const [sound, setSound] = useState('')
  const [label, setLabel] = useState('')
  const [category, setCategory] = useState('articulation')
  const [position, setPosition] = useState('any')
  const [referenceText, setReferenceText] = useState('')
  const [exampleWords, setExampleWords] = useState('')
  const [recording, setRecording] = useState(false)
  const [refAudio, setRefAudio] = useState<RecordingResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const recorderRef = useRef<AudioRecorder | null>(null)

  const startRec = async () => {
    setError('')
    try {
      const rec = new AudioRecorder()
      await rec.start()
      recorderRef.current = rec
      setRecording(true)
    } catch (err: any) {
      setError(err?.message || 'Could not access the microphone.')
    }
  }

  const stopRec = async () => {
    setRecording(false)
    try {
      const res = await recorderRef.current!.stop()
      setRefAudio(res)
    } catch (err: any) {
      setError(err?.message || 'Recording failed.')
    }
  }

  const reset = () => {
    setSound('')
    setLabel('')
    setReferenceText('')
    setExampleWords('')
    if (refAudio?.url) URL.revokeObjectURL(refAudio.url)
    setRefAudio(null)
  }

  const save = async () => {
    if (!sound.trim()) {
      setError('Sound is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const form = new FormData()
      form.append('language', language)
      form.append('sound', sound.trim())
      if (label.trim()) form.append('label', label.trim())
      form.append('category', category)
      form.append('position', position)
      if (referenceText.trim()) form.append('referenceText', referenceText.trim())
      if (exampleWords.trim()) form.append('exampleWords', exampleWords.trim())
      if (refAudio) {
        const ext = fileExtForMime(refAudio.mimeType)
        form.append('referenceAudio', refAudio.blob, `reference${ext}`)
      }
      const res = await speechAPI.createTarget(form)
      onCreated?.(res.data?.data)
      reset()
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not create the target.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="font-semibold text-gray-900">Add a speech target</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-1.5">
            {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Sound *</span>
          <input value={sound} onChange={(e) => setSound(e.target.value)} placeholder="/r/, ʃ, th…" className="w-full rounded-md border border-gray-300 px-3 py-1.5" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Label</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder='e.g. "sh"' className="w-full rounded-md border border-gray-300 px-3 py-1.5" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-1.5">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Position</span>
          <select value={position} onChange={(e) => setPosition(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-1.5">
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-700">Reference text</span>
          <input value={referenceText} onChange={(e) => setReferenceText(e.target.value)} placeholder="word or sentence" className="w-full rounded-md border border-gray-300 px-3 py-1.5" />
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-gray-700">Example words (comma-separated)</span>
        <input value={exampleWords} onChange={(e) => setExampleWords(e.target.value)} placeholder="red, rabbit, rain" className="w-full rounded-md border border-gray-300 px-3 py-1.5" />
      </label>

      {/* Optional reference audio */}
      {recorderSupported() && (
        <div className="rounded-lg bg-gray-50 p-3">
          <span className="mb-2 block text-sm text-gray-700">Reference pronunciation (optional)</span>
          {!refAudio ? (
            <div className="flex items-center gap-2">
              {!recording ? (
                <button type="button" onClick={startRec} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-medium text-white">● Record model</button>
              ) : (
                <button type="button" onClick={stopRec} className="rounded-full bg-gray-800 px-3 py-1.5 text-xs font-medium text-white">■ Stop</button>
              )}
              {recording && <span className="text-xs text-red-600">Recording…</span>}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <audio controls src={refAudio.url} className="h-8" />
              <button type="button" onClick={() => { if (refAudio.url) URL.revokeObjectURL(refAudio.url); setRefAudio(null) }} className="text-xs text-gray-500 underline">Remove</button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="button" onClick={save} disabled={saving} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {saving ? 'Saving…' : 'Add target'}
      </button>
    </div>
  )
}

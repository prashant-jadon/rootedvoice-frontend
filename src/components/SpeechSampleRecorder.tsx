'use client'

import { useState, useRef, useEffect } from 'react'
import {
  AudioRecorder,
  RecordingResult,
  recorderSupported,
  fileExtForMime,
  transcodeToWav,
} from '@/lib/audioRecorder'
import { speechAPI } from '@/lib/api'
import type { SpeechTarget } from '@/lib/speechTypes'

interface SpeechSampleRecorderProps {
  clientId: string
  sessionId?: string
  language?: string
  targets?: SpeechTarget[]
  onSaved?: (sample: any) => void
}

/**
 * Consent-gated speech-sample recorder (Feature 2). Therapist-facing. Records
 * audio in-browser, previews it, and uploads with an explicit consent record.
 */
export default function SpeechSampleRecorder({
  clientId,
  sessionId,
  language = 'en',
  targets = [],
  onSaved,
}: SpeechSampleRecorderProps) {
  const [consent, setConsent] = useState(false)
  const [consentBy, setConsentBy] = useState('')
  const [recording, setRecording] = useState(false)
  const [result, setResult] = useState<RecordingResult | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [prompt, setPrompt] = useState('')
  const [selectedTargets, setSelectedTargets] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const recorderRef = useRef<AudioRecorder | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (result?.url) URL.revokeObjectURL(result.url)
      recorderRef.current?.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!recorderSupported()) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        Audio recording isn’t supported in this browser. Please use a recent version of Chrome, Edge, or Safari.
      </div>
    )
  }

  const startRecording = async () => {
    setError('')
    try {
      const rec = new AudioRecorder()
      await rec.start()
      recorderRef.current = rec
      setRecording(true)
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
    } catch (err: any) {
      setError(err?.message || 'Could not access the microphone. Please grant permission.')
    }
  }

  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setRecording(false)
    try {
      const res = await recorderRef.current!.stop()
      setResult(res)
    } catch (err: any) {
      setError(err?.message || 'Recording failed.')
    }
  }

  const discard = () => {
    if (result?.url) URL.revokeObjectURL(result.url)
    setResult(null)
    setElapsed(0)
  }

  const toggleTarget = (id: string) => {
    setSelectedTargets((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const save = async () => {
    if (!result) return
    setSaving(true)
    setError('')
    try {
      const form = new FormData()
      // Transcode to 16 kHz mono WAV so the Azure pronunciation endpoint can
      // read it (Azure rejects WebM/Opus). Falls back to the original blob if
      // conversion isn't supported — AI analysis then degrades gracefully.
      const audio = await transcodeToWav(result.blob, result.mimeType)
      const ext = fileExtForMime(audio.mimeType)
      form.append('speechSample', audio.blob, `sample${ext}`)
      form.append('clientId', clientId)
      if (sessionId) form.append('sessionId', sessionId)
      form.append('language', language)
      form.append('consentGiven', 'true')
      if (consentBy.trim()) form.append('consentBy', consentBy.trim())
      if (prompt.trim()) form.append('prompt', prompt.trim())
      form.append('durationSec', String(result.durationSec))
      if (selectedTargets.length) form.append('targetIds', selectedTargets.join(','))

      const res = await speechAPI.createSample(form)
      onSaved?.(res.data?.data)
      discard()
      setPrompt('')
      setSelectedTargets([])
      setConsent(false)
      setConsentBy('')
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not save the sample.')
    } finally {
      setSaving(false)
    }
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="font-semibold text-gray-900">Record a speech sample</h3>

      {/* Consent gate */}
      <div className="rounded-lg bg-gray-50 p-3">
        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 accent-emerald-600"
          />
          <span>
            I confirm the client (or their guardian) has consented to this speech recording being
            captured and stored for clinical assessment.
          </span>
        </label>
        {consent && (
          <input
            type="text"
            value={consentBy}
            onChange={(e) => setConsentBy(e.target.value)}
            placeholder="Name of person giving consent (optional)"
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
          />
        )}
      </div>

      {/* Prompt + targets */}
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Prompt (what to say)</label>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder='e.g. "The red rabbit ran"'
          className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
        />
      </div>

      {targets.length > 0 && (
        <div>
          <span className="mb-1 block text-sm font-medium text-gray-700">Targets</span>
          <div className="flex flex-wrap gap-2">
            {targets.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => toggleTarget(t._id)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  selectedTargets.includes(t._id)
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-gray-300 text-gray-600'
                }`}
              >
                {t.label || t.sound}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recorder controls */}
      <div className="flex items-center gap-3">
        {!recording && !result && (
          <button
            type="button"
            onClick={startRecording}
            disabled={!consent}
            className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white" /> Record
          </button>
        )}
        {recording && (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-full bg-gray-800 px-4 py-2 text-sm font-medium text-white"
          >
            <span className="h-2.5 w-2.5 bg-white" /> Stop · {mm}:{ss}
          </button>
        )}
        {recording && <span className="text-sm text-red-600">● Recording…</span>}
      </div>

      {/* Preview + save */}
      {result && (
        <div className="space-y-3 rounded-lg border border-gray-200 p-3">
          <audio controls src={result.url} className="w-full" />
          <p className="text-xs text-gray-500">Length: {result.durationSec}s</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save sample'}
            </button>
            <button
              type="button"
              onClick={discard}
              disabled={saving}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700"
            >
              Re-record
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

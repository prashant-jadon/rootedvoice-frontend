'use client'

import { useState } from 'react'
import { speechAPI } from '@/lib/api'
import {
  SpeechSample,
  CueingLevel,
  aiReasonLabel,
} from '@/lib/speechTypes'

interface SpeechScoringFormProps {
  sample: SpeechSample
  /** Whether the AI provider is configured (controls the AI draft button). */
  aiConfigured: boolean
  aiSupportedLanguages?: string[]
  onUpdated?: (sample: SpeechSample) => void
}

const CUEING: { value: CueingLevel; label: string }[] = [
  { value: 'independent', label: 'Independent' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'maximal', label: 'Maximal' },
]

/**
 * Clinician scoring form (Feature 2) with an optional AI draft (Feature 3).
 * The clinician's score is authoritative; the AI draft only pre-fills fields
 * and is clearly labeled advisory.
 */
export default function SpeechScoringForm({
  sample,
  aiConfigured,
  aiSupportedLanguages = [],
  onUpdated,
}: SpeechScoringFormProps) {
  const locked = !!sample.scoring?.locked
  const [accuracy, setAccuracy] = useState<string>(
    sample.scoring?.accuracy != null ? String(sample.scoring.accuracy) : ''
  )
  const [intelligibility, setIntelligibility] = useState<string>(
    sample.scoring?.intelligibility != null ? String(sample.scoring.intelligibility) : ''
  )
  const [cueingLevel, setCueingLevel] = useState<CueingLevel | ''>(
    sample.scoring?.cueingLevel || ''
  )
  const [progressRating, setProgressRating] = useState<number>(
    sample.scoring?.progressRating || 0
  )
  const [notes, setNotes] = useState<string>(sample.scoring?.notes || '')
  const [saving, setSaving] = useState(false)
  const [requestingAi, setRequestingAi] = useState(false)
  const [error, setError] = useState('')
  const [ai, setAi] = useState(sample.aiAnalysis)

  const langSupported =
    aiSupportedLanguages.length === 0 || aiSupportedLanguages.includes(sample.language)

  const requestAiDraft = async () => {
    setRequestingAi(true)
    setError('')
    try {
      const res = await speechAPI.requestAiDraft(sample._id)
      const updated: SpeechSample = res.data?.data
      setAi(updated.aiAnalysis)
      onUpdated?.(updated)
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not request AI analysis.')
    } finally {
      setRequestingAi(false)
    }
  }

  const prefillFromAi = () => {
    if (!ai?.overall) return
    if (ai.overall.accuracy != null) setAccuracy(String(Math.round(ai.overall.accuracy)))
    // Use pronunciation/accuracy as a starting point for intelligibility if empty.
    if (!intelligibility && ai.overall.pronunciation != null) {
      setIntelligibility(String(Math.round(ai.overall.pronunciation)))
    }
  }

  const save = async (lock: boolean) => {
    setSaving(true)
    setError('')
    try {
      const payload: any = { lock }
      if (accuracy !== '') payload.accuracy = Number(accuracy)
      if (intelligibility !== '') payload.intelligibility = Number(intelligibility)
      if (cueingLevel) payload.cueingLevel = cueingLevel
      if (progressRating) payload.progressRating = progressRating
      payload.notes = notes
      if (ai?.status === 'ready') payload.acceptAi = true
      const res = await speechAPI.scoreSample(sample._id, payload)
      onUpdated?.(res.data?.data)
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setError('This score has been finalized and can no longer be changed.')
      } else {
        setError(err?.response?.data?.message || 'Could not save the score.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Clinician scoring</h3>
        {locked && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Finalized</span>
        )}
      </div>

      {/* AI draft (Feature 3) */}
      <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-indigo-900">AI phonetic draft</span>
          {aiConfigured && langSupported && !locked && (
            <button
              type="button"
              onClick={requestAiDraft}
              disabled={requestingAi}
              className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
            >
              {requestingAi ? 'Analyzing…' : ai?.status === 'ready' ? 'Re-run' : 'Run AI draft'}
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-indigo-700">
          Advisory only — not a validated clinical measure. Your score is what gets recorded.
        </p>

        {!aiConfigured && (
          <p className="mt-2 text-xs text-gray-500">AI analysis isn’t enabled on this environment.</p>
        )}
        {aiConfigured && !langSupported && (
          <p className="mt-2 text-xs text-gray-500">
            The AI engine doesn’t support this language — use clinician scoring.
          </p>
        )}

        {ai?.status === 'ready' && ai.overall && (
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-3 text-sm text-gray-700">
              {ai.overall.accuracy != null && <span>Accuracy: <b>{Math.round(ai.overall.accuracy)}</b></span>}
              {ai.overall.fluency != null && <span>Fluency: <b>{Math.round(ai.overall.fluency)}</b></span>}
              {ai.overall.completeness != null && <span>Completeness: <b>{Math.round(ai.overall.completeness)}</b></span>}
              {ai.overall.pronunciation != null && <span>Overall: <b>{Math.round(ai.overall.pronunciation)}</b></span>}
            </div>
            {ai.phonemes && ai.phonemes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {ai.phonemes.slice(0, 24).map((p, i) => (
                  <span
                    key={i}
                    className={`rounded px-1.5 py-0.5 text-xs ${
                      (p.accuracy ?? 100) >= 80
                        ? 'bg-emerald-100 text-emerald-800'
                        : (p.accuracy ?? 0) >= 60
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                    }`}
                    title={p.accuracy != null ? `${Math.round(p.accuracy)}` : ''}
                  >
                    {p.phoneme}
                  </span>
                ))}
              </div>
            )}
            {!locked && (
              <button
                type="button"
                onClick={prefillFromAi}
                className="text-xs font-medium text-indigo-700 underline"
              >
                Pre-fill my scores from the draft
              </button>
            )}
          </div>
        )}
        {ai && (ai.status === 'unsupported' || ai.status === 'failed') && (
          <p className="mt-2 text-xs text-amber-700">{aiReasonLabel(ai.reason)}</p>
        )}
      </div>

      {/* Scoring fields */}
      <fieldset disabled={locked} className={locked ? 'opacity-60' : ''}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-700">Accuracy (0–100)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={accuracy}
              onChange={(e) => setAccuracy(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-gray-700">Intelligibility (0–100)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={intelligibility}
              onChange={(e) => setIntelligibility(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
            />
          </label>
        </div>

        <div className="mt-4">
          <span className="mb-1 block text-sm text-gray-700">Cueing level</span>
          <div className="flex flex-wrap gap-2">
            {CUEING.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCueingLevel(c.value)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  cueingLevel === c.value
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-gray-300 text-gray-600'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <span className="mb-1 block text-sm text-gray-700">Progress rating</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setProgressRating(n)}
                className={`h-9 w-9 rounded-full border text-sm ${
                  progressRating >= n
                    ? 'border-amber-500 bg-amber-400 text-white'
                    : 'border-gray-300 text-gray-400'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm text-gray-700">Notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
          />
        </label>
      </fieldset>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!locked && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => save(false)}
            disabled={saving}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save score'}
          </button>
          <button
            type="button"
            onClick={() => save(true)}
            disabled={saving}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700"
          >
            Save & finalize
          </button>
        </div>
      )}
    </div>
  )
}

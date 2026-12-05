'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import ProtectedRoute from '@/components/ProtectedRoute'
import { clientAPI, speechAPI } from '@/lib/api'
import SpeechSampleRecorder from '@/components/SpeechSampleRecorder'
import SpeechTargetCreator from '@/components/SpeechTargetCreator'
import SpeechComparePlayer, { CompareTrack } from '@/components/SpeechComparePlayer'
import SpeechScoringForm from '@/components/SpeechScoringForm'
import SpeechProgressChart from '@/components/SpeechProgressChart'
import type { SpeechSample, SpeechTarget, AiStatusInfo } from '@/lib/speechTypes'

interface ClientRow {
  _id: string
  spokenLanguages?: string[]
  userId?: { firstName?: string; lastName?: string }
}

function SpeechAssessmentWorkspace() {
  const [clients, setClients] = useState<ClientRow[]>([])
  const [selectedClientId, setSelectedClientId] = useState('')
  const [samples, setSamples] = useState<SpeechSample[]>([])
  const [targets, setTargets] = useState<SpeechTarget[]>([])
  const [aiStatus, setAiStatus] = useState<AiStatusInfo>({ configured: false, provider: null, supportedLanguages: [] })
  const [selectedSampleId, setSelectedSampleId] = useState('')
  const [loadingClients, setLoadingClients] = useState(true)
  const [loadingSamples, setLoadingSamples] = useState(false)
  const [showTargetForm, setShowTargetForm] = useState(false)

  const selectedClient = useMemo(
    () => clients.find((c) => c._id === selectedClientId),
    [clients, selectedClientId]
  )
  const language = selectedClient?.spokenLanguages?.[0] || 'en'
  const selectedSample = useMemo(
    () => samples.find((s) => s._id === selectedSampleId),
    [samples, selectedSampleId]
  )

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const [clientsRes, aiRes] = await Promise.all([
          clientAPI.getAll(),
          speechAPI.aiStatus().catch(() => ({ data: { data: null } })),
        ])
        if (cancelled) return
        setClients(clientsRes.data?.data || [])
        if (aiRes.data?.data) setAiStatus(aiRes.data.data)
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoadingClients(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedClientId) {
      setSamples([])
      setTargets([])
      return
    }
    let cancelled = false
    const load = async () => {
      setLoadingSamples(true)
      setSelectedSampleId('')
      try {
        const [samplesRes, targetsRes] = await Promise.all([
          speechAPI.listSamples(selectedClientId),
          speechAPI.listTargets({ language }),
        ])
        if (cancelled) return
        setSamples(samplesRes.data?.data || [])
        setTargets(targetsRes.data?.data || [])
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoadingSamples(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [selectedClientId, language])

  const refreshSamples = async () => {
    if (!selectedClientId) return
    const res = await speechAPI.listSamples(selectedClientId)
    setSamples(res.data?.data || [])
  }

  const onSampleUpdated = (updated: SpeechSample) => {
    setSamples((prev) => prev.map((s) => (s._id === updated._id ? { ...s, ...updated } : s)))
  }

  // Build comparison tracks for the selected sample: itself, previous sample, target reference.
  const compareTracks = useMemo<CompareTrack[]>(() => {
    if (!selectedSample) return []
    const tracks: CompareTrack[] = [
      {
        label: 'This sample',
        url: selectedSample.audioUrl,
        meta: new Date(selectedSample.createdAt).toLocaleDateString(),
      },
    ]
    // Previous sample for the same client (samples are newest-first).
    const idx = samples.findIndex((s) => s._id === selectedSample._id)
    const prev = samples[idx + 1]
    if (prev) {
      tracks.push({
        label: 'Previous sample',
        url: prev.audioUrl,
        meta: new Date(prev.createdAt).toLocaleDateString(),
      })
    }
    const ref = (selectedSample.targetIds || []).find((t) => t.referenceAudioUrl)
    if (ref?.referenceAudioUrl) {
      tracks.push({ label: `Reference (${ref.label || ref.sound})`, url: ref.referenceAudioUrl })
    }
    return tracks
  }, [selectedSample, samples])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Speech assessment</h1>
            <p className="text-sm text-gray-500">
              Record, compare and score multilingual speech samples. Clinician scoring is authoritative.
            </p>
          </div>
          <Link href="/dashboard" className="text-sm text-emerald-700 hover:underline">
            ← Dashboard
          </Link>
        </div>

        {/* Client picker */}
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
          <label className="mb-1 block text-sm font-medium text-gray-700">Client</label>
          {loadingClients ? (
            <p className="text-sm text-gray-500">Loading clients…</p>
          ) : (
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full max-w-sm rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">Select a client…</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.userId?.firstName} {c.userId?.lastName}
                </option>
              ))}
            </select>
          )}
          {selectedClient && (
            <p className="mt-2 text-xs text-gray-500">
              Assessment language: <b>{language}</b>
              {!aiStatus.configured && ' · AI drafts disabled'}
              {aiStatus.configured && !aiStatus.supportedLanguages.includes(language) &&
                ' · AI drafts unavailable for this language'}
            </p>
          )}
        </div>

        {selectedClientId && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left: capture + list + progress */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{targets.length} target{targets.length === 1 ? '' : 's'} for {language}</p>
                <button
                  type="button"
                  onClick={() => setShowTargetForm((v) => !v)}
                  className="text-sm font-medium text-emerald-700 hover:underline"
                >
                  {showTargetForm ? 'Close' : '+ Add target'}
                </button>
              </div>

              {showTargetForm && (
                <SpeechTargetCreator
                  defaultLanguage={language}
                  onCreated={(t) => {
                    setTargets((prev) => [...prev, t])
                    setShowTargetForm(false)
                  }}
                />
              )}

              <SpeechSampleRecorder
                clientId={selectedClientId}
                language={language}
                targets={targets}
                onSaved={refreshSamples}
              />

              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <h3 className="mb-3 font-semibold text-gray-900">Samples</h3>
                {loadingSamples ? (
                  <p className="text-sm text-gray-500">Loading…</p>
                ) : samples.length === 0 ? (
                  <p className="text-sm text-gray-500">No samples yet. Record one above.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {samples.map((s) => (
                      <li key={s._id}>
                        <button
                          type="button"
                          onClick={() => setSelectedSampleId(s._id)}
                          className={`flex w-full items-center justify-between py-2 text-left ${
                            selectedSampleId === s._id ? 'font-semibold text-emerald-700' : 'text-gray-700'
                          }`}
                        >
                          <span className="truncate">
                            {s.prompt || 'Sample'}{' '}
                            <span className="text-xs text-gray-400">
                              · {new Date(s.createdAt).toLocaleDateString()}
                            </span>
                          </span>
                          <span className="ml-2 shrink-0 text-xs">
                            {s.scoring?.accuracy != null ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                                {Math.round(s.scoring.accuracy)}
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                                unscored
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="mb-2 font-semibold text-gray-900">Progress</h3>
                <SpeechProgressChart samples={samples} />
              </div>
            </div>

            {/* Right: selected sample detail */}
            <div className="space-y-6">
              {selectedSample ? (
                <>
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <h3 className="mb-3 font-semibold text-gray-900">Compare</h3>
                    <SpeechComparePlayer tracks={compareTracks} />
                  </div>
                  <SpeechScoringForm
                    key={selectedSample._id}
                    sample={selectedSample}
                    aiConfigured={aiStatus.configured}
                    aiSupportedLanguages={aiStatus.supportedLanguages}
                    onUpdated={onSampleUpdated}
                  />
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
                  Select a sample to compare and score it.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function SpeechAssessmentPage() {
  return (
    <ProtectedRoute allowedRoles={['therapist']}>
      <SpeechAssessmentWorkspace />
    </ProtectedRoute>
  )
}

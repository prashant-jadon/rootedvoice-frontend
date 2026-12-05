// Shared types for the speech assessment feature (Features 2 & 3).

export interface SpeechTarget {
  _id: string
  language: string
  sound: string
  label?: string
  category?: 'articulation' | 'phonology' | 'motor-speech' | 'fluency' | 'other'
  position?: 'initial' | 'medial' | 'final' | 'blend' | 'any'
  referenceText?: string
  referenceAudioUrl?: string
  exampleWords?: string[]
  notes?: string
  isGlobal?: boolean
}

export type CueingLevel = 'independent' | 'minimal' | 'moderate' | 'maximal'
export type AiStatus = 'none' | 'pending' | 'ready' | 'unsupported' | 'failed'

export interface SpeechScoring {
  accuracy?: number
  intelligibility?: number
  cueingLevel?: CueingLevel
  progressRating?: number
  notes?: string
  scoredBy?: { firstName?: string; lastName?: string } | string
  scoredAt?: string
  locked?: boolean
}

export interface AiAnalysis {
  provider?: string
  status: AiStatus
  requestedAt?: string
  completedAt?: string
  overall?: {
    accuracy?: number
    fluency?: number
    completeness?: number
    pronunciation?: number
  }
  words?: { word: string; accuracy?: number; errorType?: string }[]
  phonemes?: { phoneme: string; accuracy?: number }[]
  reason?: string
  accepted?: boolean
}

export interface SpeechSample {
  _id: string
  clientId: string
  therapistId?: { firstName?: string; lastName?: string } | string
  sessionId?: string
  language: string
  audioUrl: string
  audioMimeType?: string
  durationSec?: number
  prompt?: string
  targetIds?: SpeechTarget[]
  consent?: { given: boolean; by?: string; at?: string }
  scoring?: SpeechScoring
  aiAnalysis?: AiAnalysis
  createdAt: string
}

export interface AiStatusInfo {
  configured: boolean
  provider: string | null
  supportedLanguages: string[]
}

// Human-readable reason copy for AI fallbacks.
export const AI_REASON_LABELS: Record<string, string> = {
  provider_not_configured: 'AI analysis is not set up on this environment.',
  language_unsupported: 'The AI engine does not support this language — use clinician scoring.',
  format_unsupported: 'This audio format needs conversion before AI analysis — use clinician scoring.',
  reference_text_required: 'A reference word/sentence is required for AI analysis.',
  no_speech_detected: 'No clear speech was detected in the recording.',
  no_audio: 'No audio was found for this sample.',
  audio_fetch_failed: 'The audio could not be retrieved for analysis.',
  provider_exception: 'The AI engine could not be reached. Try again later.',
}

export function aiReasonLabel(reason?: string): string {
  if (!reason) return 'AI analysis unavailable — clinician scoring only.'
  if (AI_REASON_LABELS[reason]) return AI_REASON_LABELS[reason]
  if (reason.startsWith('provider_error_')) return 'The AI engine returned an error. Try again later.'
  return 'AI analysis unavailable — clinician scoring only.'
}

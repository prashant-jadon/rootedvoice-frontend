'use client'

import { getBlobProxyUrl } from '@/lib/blob'

export interface CompareTrack {
  label: string
  /** A private blob URL (will be proxied) or a local object URL. */
  url: string
  meta?: string
}

interface SpeechComparePlayerProps {
  tracks: CompareTrack[]
}

/**
 * Side-by-side audio comparison (Feature 2): play a sample against a prior
 * sample or the target's reference pronunciation, so change over time is
 * audible. Private blob URLs are routed through the authenticated proxy.
 */
export default function SpeechComparePlayer({ tracks }: SpeechComparePlayerProps) {
  const playable = tracks.filter((t) => t.url)
  if (!playable.length) {
    return <p className="text-sm text-gray-500">No audio to compare yet.</p>
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {playable.map((t, i) => (
        <div key={`${t.label}-${i}`} className="rounded-lg border border-gray-200 p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-sm font-medium text-gray-800">{t.label}</span>
            {t.meta && <span className="text-xs text-gray-400">{t.meta}</span>}
          </div>
          <audio controls preload="none" src={getBlobProxyUrl(t.url)} className="w-full" />
        </div>
      ))}
    </div>
  )
}

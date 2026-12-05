'use client'

import { useMemo } from 'react'
import type { SpeechSample } from '@/lib/speechTypes'

interface SpeechProgressChartProps {
  samples: SpeechSample[]
}

interface Point {
  t: number
  accuracy?: number
  intelligibility?: number
  date: string
}

/**
 * Per-client progress over time (Feature 2): clinician accuracy and
 * intelligibility scores across scored samples, oldest → newest. Inline SVG.
 */
export default function SpeechProgressChart({ samples }: SpeechProgressChartProps) {
  const points = useMemo<Point[]>(() => {
    return samples
      .filter((s) => s.scoring && (s.scoring.accuracy != null || s.scoring.intelligibility != null))
      .map((s) => ({
        t: new Date(s.createdAt).getTime(),
        accuracy: s.scoring?.accuracy ?? undefined,
        intelligibility: s.scoring?.intelligibility ?? undefined,
        date: new Date(s.createdAt).toLocaleDateString(),
      }))
      .sort((a, b) => a.t - b.t)
  }, [samples])

  if (points.length < 2) {
    return (
      <p className="text-sm text-gray-500">
        Score at least two samples to see a progress trend.
      </p>
    )
  }

  const W = 560
  const H = 220
  const pad = { top: 16, right: 16, bottom: 28, left: 32 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const n = points.length
  const x = (i: number) => pad.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW)
  const y = (v: number) => pad.top + innerH - (v / 100) * innerH

  const buildPath = (key: 'accuracy' | 'intelligibility') => {
    let d = ''
    let started = false
    points.forEach((p, i) => {
      const v = p[key]
      if (v == null) return
      d += `${started ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `
      started = true
    })
    return d.trim()
  }

  const series = [
    { key: 'accuracy' as const, color: '#0f766e', label: 'Accuracy' },
    { key: 'intelligibility' as const, color: '#b45309', label: 'Intelligibility' },
  ]

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-2 flex items-center gap-4">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Speech progress chart">
        {/* gridlines */}
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={pad.left} x2={W - pad.right} y1={y(g)} y2={y(g)} stroke="#eceae5" strokeWidth={1} />
            <text x={pad.left - 6} y={y(g) + 3} textAnchor="end" fontSize={9} fill="#9ca3af">
              {g}
            </text>
          </g>
        ))}
        {/* series lines + points */}
        {series.map((s) => (
          <g key={s.key}>
            <path d={buildPath(s.key)} fill="none" stroke={s.color} strokeWidth={2} />
            {points.map((p, i) =>
              p[s.key] != null ? (
                <circle key={i} cx={x(i)} cy={y(p[s.key] as number)} r={3} fill={s.color}>
                  <title>{`${p.date} · ${s.label}: ${Math.round(p[s.key] as number)}`}</title>
                </circle>
              ) : null
            )}
          </g>
        ))}
        {/* x labels: first and last */}
        <text x={x(0)} y={H - 8} textAnchor="start" fontSize={9} fill="#9ca3af">
          {points[0].date}
        </text>
        <text x={x(n - 1)} y={H - 8} textAnchor="end" fontSize={9} fill="#9ca3af">
          {points[n - 1].date}
        </text>
      </svg>
    </div>
  )
}

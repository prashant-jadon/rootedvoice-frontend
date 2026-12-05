'use client'

/**
 * Browser audio capture for speech samples (Feature 2), built on MediaRecorder.
 * Prefers opus; falls back to whatever the browser supports.
 */

export interface RecordingResult {
  blob: Blob
  mimeType: string
  durationSec: number
  /** Object URL for immediate playback/preview. Revoke when done. */
  url: string
}

const PREFERRED_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
]

export function recorderSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  )
}

export function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  for (const t of PREFERRED_TYPES) {
    if (MediaRecorder.isTypeSupported(t)) return t
  }
  return ''
}

export function fileExtForMime(mimeType: string): string {
  if (mimeType.includes('webm')) return '.webm'
  if (mimeType.includes('ogg')) return '.ogg'
  if (mimeType.includes('mp4')) return '.m4a'
  if (mimeType.includes('wav')) return '.wav'
  return '.webm'
}

export class AudioRecorder {
  private media?: MediaRecorder
  private stream?: MediaStream
  private chunks: BlobPart[] = []
  private startedAt = 0
  mimeType = ''

  async start(): Promise<void> {
    if (!recorderSupported()) throw new Error('Audio recording is not supported in this browser')
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.mimeType = pickMimeType()
    this.media = this.mimeType
      ? new MediaRecorder(this.stream, { mimeType: this.mimeType })
      : new MediaRecorder(this.stream)
    this.chunks = []
    this.media.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data)
    }
    this.media.start()
    this.startedAt = Date.now()
  }

  get isRecording(): boolean {
    return !!this.media && this.media.state === 'recording'
  }

  stop(): Promise<RecordingResult> {
    return new Promise((resolve, reject) => {
      if (!this.media) {
        reject(new Error('Not recording'))
        return
      }
      const media = this.media
      media.onstop = () => {
        const mimeType = this.mimeType || media.mimeType || 'audio/webm'
        const blob = new Blob(this.chunks, { type: mimeType })
        const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000))
        this.cleanup()
        resolve({ blob, mimeType, durationSec, url: URL.createObjectURL(blob) })
      }
      media.stop()
    })
  }

  cancel(): void {
    try {
      if (this.media && this.media.state !== 'inactive') this.media.stop()
    } catch {
      /* ignore */
    }
    this.cleanup()
  }

  private cleanup(): void {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = undefined
    this.media = undefined
  }
}

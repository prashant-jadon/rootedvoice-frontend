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
  if (mimeType.includes('wav')) return '.wav'
  if (mimeType.includes('webm')) return '.webm'
  if (mimeType.includes('ogg')) return '.ogg'
  if (mimeType.includes('mp4')) return '.m4a'
  return '.webm'
}

/** Result of transcoding a recording to WAV for upload. */
export interface TranscodedAudio {
  blob: Blob
  mimeType: string
  /** True when the blob was successfully converted to WAV; false = original passthrough. */
  converted: boolean
}

function writeWavString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
}

/** Encode a mono AudioBuffer as a 16-bit PCM WAV Blob. */
function encodeWav(buffer: AudioBuffer): Blob {
  const samples = buffer.getChannelData(0)
  const numChannels = 1
  const bytesPerSample = 2
  const sampleRate = buffer.sampleRate
  const blockAlign = numChannels * bytesPerSample
  const dataSize = samples.length * bytesPerSample
  const ab = new ArrayBuffer(44 + dataSize)
  const view = new DataView(ab)

  writeWavString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeWavString(view, 8, 'WAVE')
  writeWavString(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // fmt chunk length
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true) // byte rate
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true) // bits per sample
  writeWavString(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    offset += 2
  }
  return new Blob([view], { type: 'audio/wav' })
}

/**
 * Convert a recorded audio Blob (typically WebM/Opus from Chrome/Edge) to a
 * 16 kHz mono 16-bit PCM WAV Blob. This is required for the Azure Speech
 * pronunciation endpoint, which rejects WebM. Decoding + resampling happen
 * entirely in the browser via the Web Audio API — no server transcoding.
 *
 * If conversion is unsupported or fails, the original blob is returned with
 * `converted: false` so the upload still succeeds (AI analysis then degrades
 * gracefully rather than blocking the recording).
 */
export async function transcodeToWav(
  blob: Blob,
  mimeType: string,
  targetSampleRate = 16000
): Promise<TranscodedAudio> {
  // Already WAV — nothing to do.
  if (mimeType.includes('wav')) return { blob, mimeType, converted: true }

  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined
  const OfflineCtx =
    typeof window !== 'undefined'
      ? window.OfflineAudioContext ||
        (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext
      : undefined

  if (!AudioCtx || !OfflineCtx) {
    return { blob, mimeType, converted: false }
  }

  let decodeCtx: AudioContext | undefined
  try {
    const arrayBuffer = await blob.arrayBuffer()
    decodeCtx = new AudioCtx()
    // decodeAudioData detaches the buffer; pass a copy so callers can reuse blob.
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0))

    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetSampleRate))
    // 1 channel destination → Web Audio down-mixes any channel count to mono.
    const offline = new OfflineCtx(1, frameCount, targetSampleRate)
    const source = offline.createBufferSource()
    source.buffer = decoded
    source.connect(offline.destination)
    source.start(0)
    const rendered = await offline.startRendering()

    return { blob: encodeWav(rendered), mimeType: 'audio/wav', converted: true }
  } catch {
    // Any decode/render failure → fall back to the original recording.
    return { blob, mimeType, converted: false }
  } finally {
    try {
      await decodeCtx?.close()
    } catch {
      /* ignore */
    }
  }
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

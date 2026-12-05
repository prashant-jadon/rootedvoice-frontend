const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api'

/**
 * Rewrite a private Vercel Blob URL to go through the authenticated backend
 * proxy (/api/blob/proxy). Non-blob URLs pass through unchanged.
 */
export function getBlobProxyUrl(url?: string): string {
  if (!url) return ''
  if (!url.includes('blob.vercel-storage.com')) return url
  return `${API_BASE_URL}/blob/proxy?url=${encodeURIComponent(url)}`
}

interface CloudinaryUploadResult {
  cloudinary_id: string
  url: string
  width: number | null
  height: number | null
  bytes: number
  format: string
}

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || ''
const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || ''

export async function uploadToCloudinary(file: File): Promise<CloudinaryUploadResult> {
  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.')
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', uploadPreset)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Upload failed: ${body}`)
  }

  const json = await res.json()

  return {
    cloudinary_id: json.public_id,
    url: json.secure_url,
    width: json.width || null,
    height: json.height || null,
    bytes: json.bytes,
    format: json.format,
  }
}

const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 50 * 1024 * 1024

export function validateFile(file: File, imagesOnly = false): string | null {
  const allowed = imagesOnly ? IMAGE_TYPES : SUPPORTED_TYPES
  if (!allowed.includes(file.type)) {
    return imagesOnly
      ? 'Unsupported file type. Allowed: JPG, JPEG, PNG, WebP.'
      : 'Unsupported file type. Allowed: JPG, PNG, WebP, MP4.'
  }
  if (file.size > MAX_SIZE) {
    return 'File too large. Maximum size is 50MB.'
  }
  return null
}

export function getMimeCategory(mimeType: string): 'image' | 'video' | 'other' {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  return 'other'
}

export async function destroyCloudinaryAsset(publicId: string): Promise<boolean> {
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    console.warn('Cloudinary destroy skipped: missing CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET')
    return false
  }

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signature = await buildCloudinaryDestroySignature(publicId, timestamp, apiSecret)

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp,
    api_key: apiKey,
    signature,
  })

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) return false
    const json = (await res.json()) as { result?: string }
    return json.result === 'ok'
  } catch (err) {
    console.error('Cloudinary destroy failed:', err)
    return false
  }
}

export async function buildCloudinaryDestroySignature(
  publicId: string,
  timestamp: string,
  apiSecret: string,
): Promise<string> {
  return sha1Hex(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
}

async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

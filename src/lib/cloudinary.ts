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

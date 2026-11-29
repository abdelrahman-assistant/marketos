import type { ImageLoader } from 'next/image'

/**
 * Global next/image loader.
 * - Cloudinary URLs: insert an on-the-fly transformation (auto format/quality +
 *   requested width) so the CDN does the resizing, not our 2 GB VPS.
 * - Everything else: pass through unchanged (next/image still gives lazy
 *   loading and layout stability, but no server-side optimization).
 */
const cloudinaryLoader: ImageLoader = ({ src, width, quality }) => {
  if (src && src.includes('res.cloudinary.com') && src.includes('/upload/')) {
    const transform = `f_auto,q_${quality ?? 'auto'},w_${width},c_limit`
    return src.replace('/upload/', `/upload/${transform}/`)
  }
  return src ?? ""
}

export default cloudinaryLoader

'use client'

import { useEffect, useRef, useState } from 'react'

export type MediaInfo = { kind: 'image' | 'video'; w: number; h: number; duration?: number; bytes?: number }

const VIDEO_RE = /\.(mp4|mov|m4v|webm)(\?|$)/i

/** Reads width, height, length and file size of each attached file in the browser. */
export function useMediaInfo(urls: string[]): Record<string, MediaInfo> {
  const [info, setInfo] = useState<Record<string, MediaInfo>>({})
  const asked = useRef(new Set<string>())
  useEffect(() => {
    for (const url of urls) {
      if (asked.current.has(url)) continue
      asked.current.add(url)
      const done = (m: MediaInfo) => setInfo((p) => ({ ...p, [url]: { ...p[url], ...m } }))
      if (VIDEO_RE.test(url)) {
        const v = document.createElement('video')
        v.preload = 'metadata'
        v.onloadedmetadata = () => done({ kind: 'video', w: v.videoWidth, h: v.videoHeight, duration: v.duration })
        v.src = url
      } else {
        const im = new Image()
        im.onload = () => done({ kind: 'image', w: im.naturalWidth, h: im.naturalHeight })
        im.src = url
      }
      fetch(url, { method: 'HEAD' }).then((r) => {
        const n = Number(r.headers.get('content-length'))
        if (n > 0) setInfo((p) => ({ ...p, [url]: { ...(p[url] ?? { kind: VIDEO_RE.test(url) ? 'video' : 'image', w: 0, h: 0 }), bytes: n } }))
      }).catch(() => {})
    }
  }, [urls])
  return info
}

export function fmtBytes(n?: number) {
  if (!n) return ''
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`
}
export function fmtDuration(s?: number) {
  if (!s || !Number.isFinite(s)) return ''
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.round(s % 60)).padStart(2, '0')}`
}

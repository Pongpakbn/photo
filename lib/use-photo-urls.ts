import { useEffect, useState } from 'react'
import { getPhotoBlobs } from './store'

export type PhotoUrls = Record<string, string>

// คืน object URL ของรูปชุดหนึ่ง และ revoke เมื่อเลิกใช้ คืน undefined ระหว่างโหลด
export function usePhotoUrls(photoIds: string[] | undefined, size: 'full' | 'thumb'): PhotoUrls | undefined {
  const key = photoIds?.join(',')
  const [loaded, setLoaded] = useState<{ key: string; urls: PhotoUrls }>()

  useEffect(() => {
    if (key === undefined) return
    let isCancelled = false
    let urls: PhotoUrls = {}
    getPhotoBlobs(key ? key.split(',') : [], size).then((blobs) => {
      if (isCancelled) return
      urls = Object.fromEntries(Object.entries(blobs).map(([id, blob]) => [id, URL.createObjectURL(blob)]))
      setLoaded({ key, urls })
    })
    return () => {
      isCancelled = true
      Object.values(urls).forEach((url) => URL.revokeObjectURL(url))
    }
  }, [key, size])

  return loaded && loaded.key === key ? loaded.urls : undefined
}

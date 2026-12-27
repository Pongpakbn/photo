import { useEffect, useRef, useState } from 'react'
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

// แบบเก็บของเดิมไว้: เปลี่ยนชุดรูปแล้วโหลดเฉพาะใบใหม่ และคืน object URL เฉพาะใบที่ไม่ใช้แล้ว
// รูปที่ยังอยู่บนจอจึงไม่กะพริบ urls เป็น undefined จนกว่าชุดแรกจะโหลดเสร็จ isCurrent คือชุดล่าสุดมาครบแล้ว
export function usePhotoUrlCache(photoIds: string[] | undefined, size: 'full' | 'thumb'): { urls?: PhotoUrls; isCurrent: boolean } {
  const key = photoIds?.join(',')
  const cache = useRef(new Map<string, string>())
  const [loaded, setLoaded] = useState<{ key: string; urls: PhotoUrls }>()

  useEffect(() => {
    const urls = cache.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [size])

  useEffect(() => {
    if (key === undefined) return
    let isCancelled = false
    const wanted = new Set(key ? key.split(',') : [])
    const missing = [...wanted].filter((id) => !cache.current.has(id))
    getPhotoBlobs(missing, size).then((blobs) => {
      if (isCancelled) return
      for (const [id, url] of cache.current) {
        if (wanted.has(id)) continue
        URL.revokeObjectURL(url)
        cache.current.delete(id)
      }
      for (const [id, blob] of Object.entries(blobs)) {
        if (!cache.current.has(id)) cache.current.set(id, URL.createObjectURL(blob))
      }
      setLoaded({ key, urls: Object.fromEntries(cache.current) })
    })
    return () => {
      isCancelled = true
    }
  }, [key, size])

  return { urls: loaded?.urls, isCurrent: loaded !== undefined && loaded.key === key }
}

// รูปเต็มของใบที่แสดงใหญ่ใบเดียว รูปที่ยังไม่บันทึกส่ง blob มา รูปที่บันทึกแล้วอ่านจากฐานข้อมูล
// คืน undefined ระหว่างรอ และคืน object URL เมื่อเปลี่ยนใบ
export function useFullPhotoUrl(photoId: string | undefined, blob?: Blob): string | undefined {
  const [loaded, setLoaded] = useState<{ id: string; url: string }>()

  useEffect(() => {
    if (!photoId) return
    let isCancelled = false
    let url: string | undefined
    Promise.resolve(blob ?? getPhotoBlobs([photoId], 'full').then((blobs) => blobs[photoId])).then((full) => {
      if (isCancelled || !full) return
      url = URL.createObjectURL(full)
      setLoaded({ id: photoId, url })
    })
    return () => {
      isCancelled = true
      if (url) URL.revokeObjectURL(url)
      setLoaded(undefined) // URL ที่คืนแล้วห้ามถูกใช้อีกตอนสลับกลับมาใบเดิมเร็วๆ
    }
  }, [photoId, blob])

  return loaded && loaded.id === photoId ? loaded.url : undefined
}

// รูปในฟอร์มที่ยังไม่บันทึก รูปใหม่เตรียมทีละไฟล์ตามลำดับ
import { useEffect, useRef, useState } from 'react'
import { newId } from './id'
import { preparePhoto } from './photo'
import type { PhotoToSave } from './store'

export type DraftPhoto = PhotoToSave & { url?: string } // url มีเฉพาะรูปที่เพิ่งเพิ่ม

export function useDraftPhotos(initial: DraftPhoto[], placeId: string) {
  const [photos, setPhotos] = useState(initial)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [skipped, setSkipped] = useState<string[]>([])
  const queue = useRef(Promise.resolve())
  const createdUrls = useRef<string[]>([])
  const isMounted = useRef(true)
  const lastCreatedAt = useRef(0)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      createdUrls.current.forEach((url) => URL.revokeObjectURL(url))
      createdUrls.current = []
    }
  }, [])

  async function addOne(file: File) {
    if (!isMounted.current) return
    try {
      const { full, thumb, takenAt, location, width, height } = await preparePhoto(file)
      if (!isMounted.current) return
      const url = URL.createObjectURL(thumb)
      createdUrls.current.push(url)
      const createdAt = Math.max(Date.now(), lastCreatedAt.current + 1)
      lastCreatedAt.current = createdAt
      setPhotos((current) => {
        // เคยลากสลับแล้ว รูปใหม่ต่อท้าย
        const orders = current.flatMap((photo) => (photo.order === undefined ? [] : [photo.order]))
        const order = orders.length ? Math.max(...orders) + 1 : undefined
        const photo = { id: newId(), placeId, takenAt, location, width, height, order, createdAt, url, blobs: { full, thumb } }
        return [...current, photo]
      })
    } catch {
      if (!isMounted.current) return
      setSkipped((current) => [...current, file.name])
    }
    if (!isMounted.current) return
    setProgress(({ done, total }) => (done + 1 === total ? { done: 0, total: 0 } : { done: done + 1, total }))
  }

  function addFiles(files: File[]) {
    setSkipped([])
    setProgress(({ done, total }) => ({ done, total: total + files.length }))
    for (const file of files) queue.current = queue.current.then(() => addOne(file))
  }

  return { photos, setPhotos, addFiles, progress, skipped }
}

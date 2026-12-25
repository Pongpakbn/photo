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

  useEffect(() => {
    const urls = createdUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  async function addOne(file: File) {
    try {
      const { full, thumb, takenAt, width, height } = await preparePhoto(file)
      const url = URL.createObjectURL(thumb)
      createdUrls.current.push(url)
      setPhotos((current) => {
        // เคยลากสลับแล้ว รูปใหม่ต่อท้าย
        const orders = current.flatMap((photo) => (photo.order === undefined ? [] : [photo.order]))
        const order = orders.length ? Math.max(...orders) + 1 : undefined
        const photo = { id: newId(), placeId, takenAt, width, height, order, createdAt: Date.now(), url, blobs: { full, thumb } }
        return [...current, photo]
      })
    } catch {
      setSkipped((current) => [...current, file.name])
    }
    setProgress(({ done, total }) => (done + 1 === total ? { done: 0, total: 0 } : { done: done + 1, total }))
  }

  function addFiles(files: File[]) {
    setSkipped([])
    setProgress(({ done, total }) => ({ done, total: total + files.length }))
    for (const file of files) queue.current = queue.current.then(() => addOne(file))
  }

  return { photos, setPhotos, addFiles, progress, skipped }
}

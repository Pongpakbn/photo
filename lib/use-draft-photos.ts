// รูปในฟอร์มที่ยังไม่บันทึก รูปใหม่เตรียมทีละไฟล์ตามลำดับ
import { useEffect, useRef, useState } from 'react'
import { newId } from './id'
import { hasFileHash, hashFile, preparePhoto } from './photo'
import { otherPlacesWithFile, type PhotoToSave } from './store'

export type DraftPhoto = PhotoToSave & { url?: string } // url มีเฉพาะรูปที่เพิ่งเพิ่ม

// here คือจำนวนที่ข้ามไป elsewhere คือชื่อสถานที่อื่นกับจำนวนรูปที่มีอยู่แล้วที่นั่น (เพิ่มให้ตามปกติ)
export type Duplicates = { here: number; elsewhere: ReadonlyMap<string, number> }
const NO_DUPLICATES: Duplicates = { here: 0, elsewhere: new Map() }

export function useDraftPhotos(initial: DraftPhoto[], placeId: string) {
  const [photos, setPhotoState] = useState(initial)
  const latest = useRef(initial) // รายการล่าสุดก่อน React วาดใหม่ ใช้เทียบรูปซ้ำ
  const [duplicates, setDuplicates] = useState(NO_DUPLICATES)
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

  // ทุกการแก้รายการต้องผ่านตรงนี้ latest จะได้ตรงเสมอ
  function setPhotos(change: (current: DraftPhoto[]) => DraftPhoto[]) {
    latest.current = change(latest.current)
    setPhotoState(latest.current)
  }

  async function addOne(file: File) {
    if (!isMounted.current) return
    try {
      const fileHash = await hashFile(file) // ก่อนย่อ รูปซ้ำจะได้ไม่เสียเวลา
      if (hasFileHash(latest.current, fileHash)) setDuplicates((found) => ({ ...found, here: found.here + 1 }))
      else await append(file, fileHash)
    } catch {
      if (!isMounted.current) return
      setSkipped((current) => [...current, file.name])
    }
    if (!isMounted.current) return
    setProgress(({ done, total }) => (done + 1 === total ? { done: 0, total: 0 } : { done: done + 1, total }))
  }

  async function append(file: File, fileHash: string | undefined) {
    if (!isMounted.current) return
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
      const photo = { id: newId(), placeId, takenAt, location, fileHash, width, height, order, createdAt, url, blobs: { full, thumb } }
      return [...current, photo]
    })
    if (!fileHash) return
    const places = await otherPlacesWithFile(fileHash, placeId).catch(() => []) // หาไม่ได้ก็แค่ไม่บอก รูปเพิ่มแล้ว
    if (!isMounted.current || places.length === 0) return
    setDuplicates((found) => {
      const elsewhere = new Map(found.elsewhere)
      for (const name of places) elsewhere.set(name, (elsewhere.get(name) ?? 0) + 1)
      return { ...found, elsewhere }
    })
  }

  function addFiles(files: File[]) {
    setSkipped([])
    setDuplicates(NO_DUPLICATES)
    setProgress(({ done, total }) => ({ done, total: total + files.length }))
    for (const file of files) queue.current = queue.current.then(() => addOne(file))
  }

  return { photos, setPhotos, addFiles, progress, skipped, duplicates }
}

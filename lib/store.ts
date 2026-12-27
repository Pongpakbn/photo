// หน้าจออ่านเขียนข้อมูลผ่านไฟล์นี้เท่านั้น เปลี่ยนที่เก็บทีหลังจะแก้ที่นี่ที่เดียว
import { unzip, type Unzipped } from 'fflate'
import { BackupError, fullPath, parseBook, thumbPath } from './backup-format'
import { recordChange, recordExport } from './backup-reminder'
import { db } from './db'
import { sortPhotos, sortPlaces } from './sort'
import type { Photo, Place } from './types'
import { nextUpdatedAt } from './updated-at'
import { yearColor } from './year-color'
import { createBookZip } from './zip-archive'

export type PlaceWithPhotos = Place & { photos: Photo[] }
export type YearSummary = { year: number; places: PlaceWithPhotos[] }
export type PhotoToSave = Photo & { blobs?: { full: Blob; thumb: Blob } } // blobs มีเฉพาะรูปที่เพิ่งเพิ่ม
export type ExportOptions = { year?: number; onProgress?: (done: number, total: number) => void }
export type StorageEstimate = { usageBytes?: number; quotaBytes?: number }

// ไม่ใช้ Map.groupBy เพื่อให้ทำงานได้บน Safari รุ่นเก่ากว่า 17.4 ด้วย
function groupBy<T, K>(items: T[], keyOf: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const list = map.get(key)
    if (list) list.push(item)
    else map.set(key, [item])
  }
  return map
}

// ดึงรูปของทุกสถานที่ในคิวรีเดียว ไม่วนถามทีละที่
async function withPhotos(places: Place[]): Promise<PlaceWithPhotos[]> {
  if (places.length === 0) return []
  const photos = await db.photos.where('placeId').anyOf(places.map((place) => place.id)).toArray()
  const byPlace = groupBy(photos, (photo) => photo.placeId)
  return sortPlaces(places.map((place) => ({ ...place, photos: sortPhotos(byPlace.get(place.id) ?? []) })))
}

export async function listYears(): Promise<YearSummary[]> {
  const places = await withPhotos(await db.places.toArray())
  return [...groupBy(places, (place) => place.year)]
    .map(([year, yearPlaces]) => ({ year, places: yearPlaces }))
    .sort((a, b) => a.year - b.year)
}

export async function getYear(year: number): Promise<PlaceWithPhotos[]> {
  return withPhotos(await db.places.where('year').equals(year).toArray())
}

export async function getPlace(id: string): Promise<PlaceWithPhotos | null> {
  const place = await db.places.get(id)
  return place ? (await withPhotos([place]))[0] : null
}

export async function getPhotoBlobs(photoIds: string[], size: 'full' | 'thumb'): Promise<Record<string, Blob>> {
  if (photoIds.length === 0) return {}
  const rows = await db.blobs.bulkGet(photoIds)
  return Object.fromEntries(rows.filter((row) => row !== undefined).map((row) => [row.photoId, row[size]]))
}

export async function getYearColor(year: number): Promise<string> {
  return (await db.years.get(year))?.color ?? yearColor(year)
}

export async function setYearColor(year: number, color: string): Promise<void> {
  await db.years.put({ year, color, updatedAt: Date.now() })
  recordChange()
}

export async function getStorageEstimate(): Promise<StorageEstimate> {
  try {
    const estimate = await navigator.storage?.estimate?.()
    return { usageBytes: estimate?.usage, quotaBytes: estimate?.quota }
  } catch {
    return {}
  }
}

export async function getMissingPhotoIds(photoIds: string[]): Promise<string[]> {
  const rows = await db.photos.bulkGet(photoIds)
  return photoIds.filter((_, index) => !rows[index])
}

// ยอดเปิดรูปเป็นข้อมูลของเครื่องนี้ ไม่เข้าไฟล์สำรอง และไม่นับเป็นการเปลี่ยนแปลงที่ต้องสำรอง
export async function getViewCounts(): Promise<Map<string, number>> {
  return new Map((await db.views.toArray()).map((row) => [row.photoId, row.count]))
}

// นับเมื่อเปิดหน้าดูรูป นับไม่ได้ก็ดูรูปต่อได้ตามปกติ
export async function countView(photoId: string): Promise<void> {
  try {
    await db.transaction('rw', db.photos, db.views, async () => {
      if (!(await db.photos.get(photoId))) return // รูปถูกลบไปแล้ว ไม่สร้างแถวค้าง
      const row = await db.views.get(photoId)
      await db.views.put({ photoId, count: (row?.count ?? 0) + 1 })
    })
  } catch (error) {
    console.warn(error)
  }
}

// ต้องเรียกภายใน transaction ที่ครอบ places, photos, blobs, views
async function writePlace(place: Place, photos: PhotoToSave[]): Promise<void> {
  const keptIds = new Set(photos.map((photo) => photo.id))
  const oldIds = await db.photos.where('placeId').equals(place.id).primaryKeys()
  const removedIds = oldIds.filter((id) => !keptIds.has(id))

  await db.photos.bulkDelete(removedIds)
  await db.blobs.bulkDelete(removedIds)
  await db.views.bulkDelete(removedIds)
  await db.blobs.bulkPut(photos.flatMap((photo) => (photo.blobs ? [{ photoId: photo.id, ...photo.blobs }] : [])))
  await db.photos.bulkPut(photos.map(toPhotoRow))
  await db.places.put(place)
}

// ทำใน transaction เดียว ถ้าพื้นที่เต็มกลางทาง ของเดิมยังอยู่ครบ
// editedNoteIds คือรูปที่แก้โน้ตหลังรูปในฟอร์ม
export async function savePlace(place: Place, photos: PhotoToSave[], editedNoteIds: ReadonlySet<string> = new Set()): Promise<void> {
  await db.transaction('rw', db.places, db.photos, db.blobs, db.views, async () => {
    // รูปที่ไม่ได้แก้โน้ตในฟอร์ม ใช้ค่าล่าสุดในเครื่อง ไม่ใช่ค่าตอนเปิดฟอร์ม
    const current = await db.photos.bulkGet(photos.map((photo) => photo.id))
    const saved = await db.places.get(place.id)
    await writePlace(
      { ...place, updatedAt: nextUpdatedAt(saved?.updatedAt, place.updatedAt) },
      photos.map((photo, index) => {
        const saved = current[index]
        if (saved && !editedNoteIds.has(photo.id)) return { ...photo, note: saved.note }
        return { ...photo, note: photo.note?.trim() ? photo.note : undefined }
      }),
    )
  })
  recordChange()
  // ขอให้เบราว์เซอร์ไม่ล้างข้อมูลเอง ถูกปฏิเสธก็ยังใช้งานได้
  await navigator.storage?.persist?.()
}

// เก็บเฉพาะฟิลด์ของ Photo ไม่ให้ blob หรือ URL ชั่วคราวติดไปในตาราง
function toPhotoRow({ id, placeId, caption, note, takenAt, order, location, fileHash, width, height, createdAt }: Photo): Photo {
  return { id, placeId, caption, note, takenAt, order, location, fileHash, width, height, createdAt }
}

// ชื่อสถานที่อื่นที่มีรูปจากไฟล์เดียวกัน fileHash ไม่ได้ทำ index จึงไล่ทั้งตาราง (แถวเล็ก เพราะ blob อยู่อีกตาราง)
export async function otherPlacesWithFile(fileHash: string, placeId: string): Promise<string[]> {
  const rows = await db.photos.filter((photo) => photo.fileHash === fileHash && photo.placeId !== placeId).toArray()
  const places = await db.places.bulkGet([...new Set(rows.map((photo) => photo.placeId))])
  return [...new Set(places.flatMap((place) => (place ? [place.name] : [])))]
}

// โน้ตหลังรูปบันทึกแยกจากฟอร์ม place.updatedAt ต้องใหม่ขึ้นด้วย เพราะการนำเข้าตัดสินจากค่านี้
export async function savePhotoNote(photoId: string, note: string): Promise<void> {
  const text = note.trim() ? note : undefined
  const isChanged = await db.transaction('rw', db.places, db.photos, async () => {
    const photo = await db.photos.get(photoId)
    if (!photo || photo.note === text) return false // รูปถูกลบไปแล้วก็ไม่มีอะไรให้บันทึก
    const place = await db.places.get(photo.placeId)
    await db.photos.put(toPhotoRow({ ...photo, note: text }))
    if (place) await db.places.put({ ...place, updatedAt: nextUpdatedAt(place.updatedAt, Date.now()) })
    return true
  })
  if (isChanged) recordChange()
}

export async function deletePlace(id: string): Promise<void> {
  await db.transaction('rw', db.places, db.photos, db.blobs, db.views, async () => {
    const photoIds = await db.photos.where('placeId').equals(id).primaryKeys()
    await db.blobs.bulkDelete(photoIds)
    await db.views.bulkDelete(photoIds)
    await db.photos.bulkDelete(photoIds)
    await db.places.delete(id)
  })
  recordChange()
}

export async function exportZip({ year, onProgress }: ExportOptions = {}): Promise<Blob> {
  const book = await db.transaction('r', [db.places, db.photos, db.years], async () => {
    if (year === undefined) {
      const [places, photos, years] = await Promise.all([db.places.toArray(), db.photos.toArray(), db.years.toArray()])
      return { places, photos, years }
    }
    const places = await db.places.where('year').equals(year).toArray()
    const photos = places.length ? await db.photos.where('placeId').anyOf(places.map((place) => place.id)).toArray() : []
    const cover = await db.years.get(year)
    return { places, photos, years: cover ? [cover] : [] }
  })

  const blob = await createBookZip(book, (photoId) => db.blobs.get(photoId), onProgress)
  if (year === undefined) recordExport()
  return blob
}

export type ImportResult = { added: number; updated: number; skipped: number }

// ตรวจให้ครบก่อน แล้วเขียนทั้งหมดใน transaction เดียว พลาดกลางทางไม่เหลือข้อมูลครึ่งๆ
export async function importZip(file: File): Promise<ImportResult> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const files = await new Promise<Unzipped>((resolve, reject) =>
    unzip(bytes, (error, data) => (error ? reject(new BackupError('เปิดไฟล์ zip ไม่ได้')) : resolve(data))),
  )
  if (!files['book.json']) throw new BackupError('ไฟล์นี้ไม่มี book.json')
  const { places, photos, years } = parseBook(new TextDecoder().decode(files['book.json']), new Set(Object.keys(files)))

  const toJpeg = (path: string) => new Blob([files[path] as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })
  const photosByPlace = groupBy(photos, (photo) => photo.placeId)

  const result = await db.transaction('rw', [db.places, db.photos, db.blobs, db.years, db.views], async () => {
    const counts = { added: 0, updated: 0, skipped: 0 }
    const existing = await db.places.bulkGet(places.map((place) => place.id))
    for (const [index, place] of places.entries()) {
      const current = existing[index]
      // id ซ้ำ ใช้ตัวที่ updatedAt ใหม่กว่า
      if (current && current.updatedAt >= place.updatedAt) {
        counts.skipped += 1
        continue
      }
      const withBlobs = (photosByPlace.get(place.id) ?? []).map((photo) => ({
        ...photo,
        blobs: { full: toJpeg(fullPath(photo.id)), thumb: toJpeg(thumbPath(photo.id)) },
      }))
      await writePlace(place, withBlobs)
      counts[current ? 'updated' : 'added'] += 1
    }
    const savedYears = await db.years.bulkGet(years.map((cover) => cover.year))
    await db.years.bulkPut(years.filter((cover, index) => (savedYears[index]?.updatedAt ?? 0) < cover.updatedAt))
    return counts
  })

  // ย้ายมาเครื่องใหม่แล้วนำเข้าอย่างเดียว ก็ควรขอ persistent storage ด้วย
  await navigator.storage?.persist?.()
  return result
}

// Dexie อาจห่อ error จริงไว้ใน inner
export function isQuotaError(error: unknown): boolean {
  const { name, inner } = error as { name?: string; inner?: { name?: string } }
  return name === 'QuotaExceededError' || inner?.name === 'QuotaExceededError'
}

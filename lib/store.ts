// หน้าจออ่านเขียนข้อมูลผ่านไฟล์นี้เท่านั้น เปลี่ยนที่เก็บทีหลังจะแก้ที่นี่ที่เดียว
import { unzip, zip, type Unzipped, type Zippable } from 'fflate'
import { BACKUP_VERSION, BackupError, fullPath, parseBook, thumbPath } from './backup-format'
import { recordChange, recordExport } from './backup-reminder'
import { currentColor } from './cover-colors'
import { db } from './db'
import { sortPhotos, sortPlaces } from './sort'
import type { Photo, Place } from './types'
import { yearColor } from './year-color'

export type PlaceWithPhotos = Place & { photos: Photo[] }
export type YearSummary = { year: number; places: PlaceWithPhotos[] }
export type PhotoToSave = Photo & { blobs?: { full: Blob; thumb: Blob } } // blobs มีเฉพาะรูปที่เพิ่งเพิ่ม

// ดึงรูปของทุกสถานที่ในคิวรีเดียว ไม่วนถามทีละที่
async function withPhotos(places: Place[]): Promise<PlaceWithPhotos[]> {
  const photos = await db.photos.where('placeId').anyOf(places.map((place) => place.id)).toArray()
  const byPlace = Map.groupBy(photos, (photo) => photo.placeId)
  return sortPlaces(places.map((place) => ({ ...place, color: currentColor(place.color), photos: sortPhotos(byPlace.get(place.id) ?? []) })))
}

export async function listYears(): Promise<YearSummary[]> {
  const places = await withPhotos(await db.places.toArray())
  return [...Map.groupBy(places, (place) => place.year)]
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

// ต้องเรียกภายใน transaction ที่ครอบ places, photos, blobs
async function writePlace(place: Place, photos: PhotoToSave[]): Promise<void> {
  const keptIds = new Set(photos.map((photo) => photo.id))
  const oldIds = await db.photos.where('placeId').equals(place.id).primaryKeys()
  const removedIds = oldIds.filter((id) => !keptIds.has(id))

  await db.photos.bulkDelete(removedIds)
  await db.blobs.bulkDelete(removedIds)
  await db.blobs.bulkPut(photos.flatMap((photo) => (photo.blobs ? [{ photoId: photo.id, ...photo.blobs }] : [])))
  await db.photos.bulkPut(photos.map(toPhotoRow))
  await db.places.put(place)
}

// ทำใน transaction เดียว ถ้าพื้นที่เต็มกลางทาง ของเดิมยังอยู่ครบ
export async function savePlace(place: Place, photos: PhotoToSave[]): Promise<void> {
  await db.transaction('rw', db.places, db.photos, db.blobs, () => writePlace(place, photos))
  recordChange()
  // ขอให้เบราว์เซอร์ไม่ล้างข้อมูลเอง ถูกปฏิเสธก็ยังใช้งานได้
  await navigator.storage?.persist?.()
}

// เก็บเฉพาะฟิลด์ของ Photo ไม่ให้ blob หรือ URL ชั่วคราวติดไปในตาราง
function toPhotoRow({ id, placeId, caption, takenAt, order, width, height, createdAt }: Photo): Photo {
  return { id, placeId, caption, takenAt, order, width, height, createdAt }
}

export async function deletePlace(id: string): Promise<void> {
  await db.transaction('rw', db.places, db.photos, db.blobs, async () => {
    const photoIds = await db.photos.where('placeId').equals(id).primaryKeys()
    await db.blobs.bulkDelete(photoIds)
    await db.photos.bulkDelete(photoIds)
    await db.places.delete(id)
  })
  recordChange()
}

export async function exportZip(): Promise<Blob> {
  const [places, photos, blobs, years] = await db.transaction('r', [db.places, db.photos, db.blobs, db.years], () =>
    Promise.all([db.places.toArray(), db.photos.toArray(), db.blobs.toArray(), db.years.toArray()]),
  )
  const files: Zippable = {
    'book.json': new TextEncoder().encode(JSON.stringify({ version: BACKUP_VERSION, places, photos, years })),
  }
  for (const { photoId, full, thumb } of blobs) {
    files[fullPath(photoId)] = new Uint8Array(await full.arrayBuffer())
    files[thumbPath(photoId)] = new Uint8Array(await thumb.arrayBuffer())
  }
  // level 0: JPEG บีบต่อไม่ได้แล้ว
  const bytes = await new Promise<Uint8Array>((resolve, reject) =>
    zip(files, { level: 0 }, (error, data) => (error ? reject(error) : resolve(data))),
  )
  recordExport()
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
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
  const photosByPlace = Map.groupBy(photos, (photo) => photo.placeId)

  return db.transaction('rw', [db.places, db.photos, db.blobs, db.years], async () => {
    const result = { added: 0, updated: 0, skipped: 0 }
    const existing = await db.places.bulkGet(places.map((place) => place.id))
    for (const [index, place] of places.entries()) {
      const current = existing[index]
      // id ซ้ำ ใช้ตัวที่ updatedAt ใหม่กว่า
      if (current && current.updatedAt >= place.updatedAt) {
        result.skipped += 1
        continue
      }
      const withBlobs = (photosByPlace.get(place.id) ?? []).map((photo) => ({
        ...photo,
        blobs: { full: toJpeg(fullPath(photo.id)), thumb: toJpeg(thumbPath(photo.id)) },
      }))
      await writePlace(place, withBlobs)
      result[current ? 'updated' : 'added'] += 1
    }
    const savedYears = await db.years.bulkGet(years.map((cover) => cover.year))
    await db.years.bulkPut(years.filter((cover, index) => (savedYears[index]?.updatedAt ?? 0) < cover.updatedAt))
    return result
  })
}

// Dexie อาจห่อ error จริงไว้ใน inner
export function isQuotaError(error: unknown): boolean {
  const { name, inner } = error as { name?: string; inner?: { name?: string } }
  return name === 'QuotaExceededError' || inner?.name === 'QuotaExceededError'
}

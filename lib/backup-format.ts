// รูปแบบไฟล์สำรอง และการตรวจ book.json ก่อนเขียนลงเครื่อง ไฟล์ที่นำเข้าเชื่อไม่ได้ ต้องตรวจทุกฟิลด์
import { isLatLngInRange, toLatLng } from './location'
import { countLetters } from './thai-date'
import type { LatLng, Photo, Place, YearCover } from './types'

export const BACKUP_VERSION = 1
export const MAX_NAME_LETTERS = 14
export const MAX_NAME_UNITS = 30
export const MAX_NOTE_LENGTH = 1000

export function isValidPlaceName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length > 0 && trimmed.length <= MAX_NAME_UNITS && countLetters(trimmed) <= MAX_NAME_LETTERS
}

export type Book = { places: Place[]; photos: Photo[]; years: YearCover[] }

export class BackupError extends Error {}

export const fullPath = (photoId: string) => `photos/${photoId}.jpg`
export const thumbPath = (photoId: string) => `thumbs/${photoId}.jpg`

type Fields = Record<string, unknown>

function check(isValid: boolean, what: string): void {
  if (!isValid) throw new BackupError(`ไฟล์สำรองไม่ถูกต้อง: ${what}`)
}

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value)
const isId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]+$/.test(value)
const isText = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isWholeBetween = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
const isOptional = (value: unknown, isValid: (value: unknown) => boolean) => value === undefined || isValid(value)

// ไม่มีก็ได้ แต่ถ้ามีต้องอยู่ในช่วง
function readLatLng(value: unknown, what: string): LatLng | undefined {
  if (value === undefined) return undefined
  check(isObject(value) && isLatLngInRange(value.lat, value.lng), what)
  const { lat, lng } = value as Fields
  return toLatLng(lat, lng)
}

// คืน object ใหม่ที่มีเฉพาะฟิลด์ที่รู้จัก
function readPlace(value: unknown): Place {
  check(isObject(value), 'สถานที่')
  const { id, name, year, month, color, coverPhotoId, story, pin, createdAt, updatedAt } = value as Fields
  check(isId(id), 'id ของสถานที่')
  check(typeof name === 'string' && isValidPlaceName(name), 'ชื่อสถานที่')
  check(isWholeBetween(year, 1000, 9999) && isWholeBetween(month, 1, 12), 'เดือนหรือปี')
  check(isColor(color), 'สีปก')
  check(isOptional(coverPhotoId, isId) && isOptional(story, (text) => isText(text, 500)), 'รูปปกหรือเรื่องเล่า')
  check(isNumber(createdAt) && isNumber(updatedAt), 'เวลาที่บันทึก')
  return { id, name: (name as string).trim(), year, month, color, coverPhotoId, story, pin: readLatLng(pin, 'หมุดสถานที่'), createdAt, updatedAt } as Place
}

function readPhoto(value: unknown): Photo {
  check(isObject(value), 'รูป')
  const { id, placeId, caption, note, takenAt, order, location, fileHash, width, height, createdAt } = value as Fields
  check(isId(id) && isId(placeId), 'id ของรูป')
  check(isOptional(caption, (text) => isText(text, 60)), 'ข้อความใต้รูป')
  check(isOptional(note, (text) => isText(text, MAX_NOTE_LENGTH)), 'โน้ตหลังรูป')
  check(isOptional(takenAt, (text) => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(text)), 'วันถ่าย')
  check(isOptional(order, isNumber), 'ลำดับรูป')
  check(isOptional(fileHash, (text) => typeof text === 'string' && /^[0-9a-f]{64}$/.test(text)), 'ลายนิ้วมือไฟล์รูป')
  check(isNumber(width) && isNumber(height) && width > 0 && height > 0 && isNumber(createdAt), 'ขนาดรูป')
  return { id, placeId, caption, note, takenAt, order, location: readLatLng(location, 'พิกัดรูป'), fileHash, width, height, createdAt } as Photo
}

function readYearCover(value: unknown): YearCover {
  check(isObject(value), 'ปกปี')
  const { year, color, updatedAt } = value as Fields
  check(isWholeBetween(year, 1000, 9999) && isColor(color) && isNumber(updatedAt), 'ปกปี')
  return { year, color, updatedAt } as YearCover
}

export function parseBook(json: string, fileNames: Set<string>): Book {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    check(false, 'อ่าน book.json ไม่ได้')
  }
  check(isObject(data) && data.version === BACKUP_VERSION, 'ไม่ใช่ไฟล์สำรองรุ่นที่รองรับ')
  // ไฟล์สำรองที่ทำก่อนมีการเลือกสีปกปีไม่มี years
  const { places: rawPlaces, photos: rawPhotos, years: rawYears = [] } = data as Fields
  check(Array.isArray(rawPlaces) && Array.isArray(rawPhotos) && Array.isArray(rawYears), 'ไม่มีรายการสถานที่หรือรูป')

  const places = (rawPlaces as unknown[]).map(readPlace)
  const photos = (rawPhotos as unknown[]).map(readPhoto)
  const years = (rawYears as unknown[]).map(readYearCover)
  const placeIds = new Set(places.map((place) => place.id))
  check(placeIds.size === places.length && new Set(photos.map((photo) => photo.id)).size === photos.length, 'มี id ซ้ำ')

  for (const photo of photos) {
    check(placeIds.has(photo.placeId), 'มีรูปที่ไม่รู้ว่าเป็นของสถานที่ไหน')
    check(fileNames.has(fullPath(photo.id)) && fileNames.has(thumbPath(photo.id)), 'ไฟล์รูปไม่ครบ')
  }
  return { places, photos, years }
}

// นำเข้ารูปทีละไฟล์: อ่านวันถ่ายกับพิกัดจากต้นฉบับก่อน แล้วย่อเป็น JPEG ใหม่ (EXIF รวมทั้ง GPS ไม่ติดไป)
import ExifReader, { type ExpandedTags } from 'exifreader'
import { toLatLng } from './location'
import type { LatLng } from './types'

const FULL = { maxSide: 2000, quality: 0.85 }
const THUMB = { maxSide: 480, quality: 0.8 }

export type ExifInfo = { takenAt?: string; location?: LatLng }
export type PreparedPhoto = ExifInfo & { width: number; height: number; full: Blob; thumb: Blob }

// "2026:04:12 17:40:00" -> "2026-04-12T17:40:00" แก้ข้อความตรงๆ ไม่ผ่าน Date วันจะได้ไม่เลื่อน
export function exifDateToLocal(text: string | undefined): string | undefined {
  const match = text?.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})/)
  if (!match || match[1] === '0000') return undefined
  return `${match[1]}-${match[2]}-${match[3]}T${match[4]}`
}

// gps.Latitude และ Longitude ติดลบให้แล้วสำหรับซีกใต้และตะวันตก
export function readExifTags({ exif, gps }: ExpandedTags): ExifInfo {
  return {
    takenAt: exifDateToLocal(exif?.DateTimeOriginal?.description),
    location: toLatLng(gps?.Latitude, gps?.Longitude),
  }
}

async function readExif(file: File): Promise<ExifInfo> {
  try {
    return readExifTags(await ExifReader.load(file, { expanded: true }))
  } catch {
    return {} // ไฟล์ไม่มี EXIF ไม่ใช่ข้อผิดพลาด
  }
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    if (!/\.(heic|heif)$/i.test(file.name) && !/hei[cf]/.test(file.type)) throw error
    const { heicTo } = await import('heic-to') // โหลดตัวแปลงเฉพาะตอนต้องใช้
    return heicTo({ blob: file, type: 'bitmap' })
  }
}

function resizeToJpeg(bitmap: ImageBitmap, { maxSide, quality }: typeof FULL) {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height)) // ไม่ขยายรูปเล็ก
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const context = canvas.getContext('2d')!
  context.fillStyle = '#ffffff' // พื้นใสของ PNG จะกลายเป็นสีดำใน JPEG
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  return new Promise<{ blob: Blob; width: number; height: number }>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve({ blob, width: canvas.width, height: canvas.height }) : reject(new Error('ย่อรูปไม่สำเร็จ'))),
      'image/jpeg',
      quality,
    )
  })
}

// SHA-256 ของไฟล์ต้นฉบับ คำนวณในเครื่อง crypto.subtle มีเฉพาะ https กับ localhost ที่อื่นคืน undefined แล้วเพิ่มรูปได้โดยไม่ตรวจซ้ำ
export async function hashFile(file: Blob): Promise<string | undefined> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  } catch {
    return undefined // อ่านไฟล์ไม่ได้จริง preparePhoto จะบอกเอง
  }
}

export const hasFileHash = (photos: { fileHash?: string }[], fileHash: string | undefined) =>
  fileHash !== undefined && photos.some((photo) => photo.fileHash === fileHash)

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const exif = await readExif(file)
  const bitmap = await decode(file)
  try {
    const full = await resizeToJpeg(bitmap, FULL)
    const thumb = await resizeToJpeg(bitmap, THUMB)
    return { ...exif, width: full.width, height: full.height, full: full.blob, thumb: thumb.blob }
  } finally {
    bitmap.close()
  }
}

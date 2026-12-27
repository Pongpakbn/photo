import ExifReader from 'exifreader'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { heicWithExif, jpegWithExif, type FixtureExif } from './exif-fixture'
import { exifDateToLocal, hasFileHash, hashFile, readExifTags } from './photo'

const read = (file: Uint8Array<ArrayBuffer>) => readExifTags(ExifReader.load(file.buffer, { expanded: true }))
const takenAt = '2026:04:12 00:10:00'

describe.each([
  ['JPEG', jpegWithExif],
  ['HEIC', heicWithExif],
])('readExifTags จาก %s', (_, build: (exif: FixtureExif) => Uint8Array<ArrayBuffer>) => {
  it.each([
    ['เหนือ ตะวันออก', 35.5011, 138.7675],
    ['ใต้ ตะวันออก', -33.85678, 151.2153],
    ['เหนือ ตะวันตก', 40.6892, -74.0445],
    ['ใต้ ตะวันตก', -22.95192, -43.21049],
  ])('พิกัด %s', (_, lat, lng) => {
    expect(read(build({ takenAt, gps: { lat, lng } }))).toEqual({ takenAt: '2026-04-12T00:10:00', location: { lat, lng } })
  })

  it('ไม่มี GPS ได้แต่วันถ่าย', () => {
    expect(read(build({ takenAt }))).toEqual({ takenAt: '2026-04-12T00:10:00', location: undefined })
  })

  it('GPS 0,0 ถือว่าไม่มี', () => {
    expect(read(build({ gps: { lat: 0, lng: 0 } })).location).toBeUndefined()
  })

  it('วันถ่ายตรงกับการอ่านแบบเดิม', () => {
    const file = build({ takenAt, gps: { lat: 35.5011, lng: 138.7675 } })
    const before = exifDateToLocal(ExifReader.load(file.buffer).DateTimeOriginal?.description)
    expect(before).toBeDefined()
    expect(read(file).takenAt).toBe(before)
  })
})

describe('exifDateToLocal', () => {
  it('แก้เป็นรูปแบบเก็บ โดยเวลาไม่เลื่อน', () => {
    expect(exifDateToLocal('2026:04:12 00:10:00')).toBe('2026-04-12T00:10:00')
  })

  it.each([undefined, '', '0000:00:00 00:00:00', 'ไม่ใช่วันที่'])('ค่า %s ถือว่าไม่มีวันถ่าย', (text) => {
    expect(exifDateToLocal(text)).toBeUndefined()
  })
})

describe('กันรูปซ้ำ', () => {
  afterEach(() => vi.unstubAllGlobals())

  const file = (text: string) => new Blob([text])

  it('ไฟล์เดียวกันได้ค่าเดียวกัน คนละไฟล์ได้คนละค่า', async () => {
    const first = await hashFile(file('หนึ่ง'))
    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(await hashFile(file('หนึ่ง'))).toBe(first)
    expect(await hashFile(file('สอง'))).not.toBe(first)
  })

  it('ซ้ำเมื่อมีอยู่ในรายการ ลบออกแล้วเพิ่มใหม่ได้', async () => {
    const fileHash = await hashFile(file('หนึ่ง'))
    const photos = [{ fileHash }, {}]
    expect(hasFileHash(photos, fileHash)).toBe(true)
    expect(hasFileHash(photos.slice(1), fileHash)).toBe(false)
  })

  it('ไม่มี crypto.subtle ไม่ได้ค่า และไม่ถือว่าซ้ำกับรูปเก่าที่ไม่มีค่า', async () => {
    vi.stubGlobal('crypto', {})
    expect(await hashFile(file('หนึ่ง'))).toBeUndefined()
    expect(hasFileHash([{}], undefined)).toBe(false)
  })
})

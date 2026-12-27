import { describe, expect, it } from 'vitest'
import { fullPath, parseBook, thumbPath } from './backup-format'

const place = { id: 'p1', name: 'กระบี่', year: 2026, month: 4, color: '#0b7378', createdAt: 1, updatedAt: 1 }
const photo = { id: 'a', placeId: 'p1', width: 4, height: 3, createdAt: 1 }
const files = new Set([fullPath('a'), thumbPath('a')])
const book = (changes: object = {}) => JSON.stringify({ version: 1, places: [place], photos: [photo], ...changes })

describe('parseBook', () => {
  it('อ่านไฟล์ที่ถูกต้อง และตัดฟิลด์ที่ไม่รู้จักทิ้ง', () => {
    const parsed = parseBook(book({ places: [{ ...place, extra: 'x' }] }), files)
    expect(parsed.places[0]).not.toHaveProperty('extra')
    expect(parsed.photos).toHaveLength(1)
    expect(parsed.years).toEqual([]) // ไฟล์รุ่นก่อนไม่มี years
  })

  it('รองรับชื่อภาษาไทยที่มีสระบนล่างและวรรณยุกต์เกิน 14 code units แต่ไม่เกิน 14 ตัวฐาน', () => {
    const parsed = parseBook(book({ places: [{ ...place, name: 'ประจวบคีรีขันธ์' }] }), files)
    expect(parsed.places[0].name).toBe('ประจวบคีรีขันธ์')
  })

  it.each([
    ['ไม่ใช่ JSON', 'abc'],
    ['คนละรุ่น', book({ version: 2 })],
    ['ชื่อว่างหรือมีแต่ช่องว่าง', book({ places: [{ ...place, name: '   ' }] })],
    ['ชื่อเกิน 14 ตัวฐาน', book({ places: [{ ...place, name: 'กขคงจฉชซฌญฎฏฐฑฒ' }] })],
    ['เดือนเกิน', book({ places: [{ ...place, month: 13 }] })],
    ['สีไม่ใช่ hex', book({ places: [{ ...place, color: 'url(x)' }] })],
    ['รูปไม่มีสถานที่', book({ photos: [{ ...photo, placeId: 'other' }] })],
    ['สีปกปีผิด', book({ years: [{ year: 2026, color: 'red', updatedAt: 1 }] })],
    ['id ซ้ำ', book({ photos: [photo, photo] })],
  ])('ปฏิเสธ: %s', (_, json) => {
    expect(() => parseBook(json, files)).toThrow()
  })

  it('fileHash อยู่ครบ และไฟล์เก่าที่ไม่มีก็อ่านได้', () => {
    const fileHash = 'ab12'.repeat(16)
    expect(parseBook(book({ photos: [{ ...photo, fileHash }] }), files).photos[0].fileHash).toBe(fileHash)
    expect(parseBook(book(), files).photos[0].fileHash).toBeUndefined()
  })

  it.each([
    ['สั้นไป', 'ab12'],
    ['ไม่ใช่เลขฐานสิบหก', 'zz12'.repeat(16)],
    ['ไม่ใช่ข้อความ', 5],
    ['null', null],
  ])('ปฏิเสธ fileHash: %s', (_, fileHash) => {
    expect(() => parseBook(book({ photos: [{ ...photo, fileHash }] }), files)).toThrow('ลายนิ้วมือไฟล์รูป')
  })

  it('พิกัดรูปและหมุดอยู่ครบ', () => {
    const location = { lat: -22.95192, lng: -43.21049 }
    const pin = { lat: 35.5011, lng: 138.7675 }
    const parsed = parseBook(book({ places: [{ ...place, pin }], photos: [{ ...photo, location }] }), files)
    expect(parsed.places[0].pin).toEqual(pin)
    expect(parsed.photos[0].location).toEqual(location)
  })

  it('ไฟล์สำรองเก่าที่ไม่มีพิกัดยังอ่านได้ และ 0,0 ถือว่าไม่มี', () => {
    const old = parseBook(book(), files)
    expect(old.places[0].pin).toBeUndefined()
    expect(old.photos[0].location).toBeUndefined()
    expect(parseBook(book({ photos: [{ ...photo, location: { lat: 0, lng: 0 } }] }), files).photos[0].location).toBeUndefined()
  })

  it.each([
    ['lat เกิน', { lat: 91, lng: 0 }],
    ['lng เกิน', { lat: 0, lng: -181 }],
    ['ไม่ใช่ตัวเลข', { lat: '35', lng: '138' }],
    ['ขาด lng', { lat: 35 }],
    ['ไม่ใช่ object', '35,138'],
    ['null', null],
  ])('ปฏิเสธพิกัดรูปและหมุด: %s', (_, point) => {
    expect(() => parseBook(book({ photos: [{ ...photo, location: point }] }), files)).toThrow('พิกัดรูป')
    expect(() => parseBook(book({ places: [{ ...place, pin: point }] }), files)).toThrow('หมุดสถานที่')
  })

  it('โน้ตหลังรูปอยู่ครบ รวมขึ้นบรรทัดใหม่ ยาวได้ถึง 1,000 ตัวอักษร และไฟล์เก่าไม่มีก็ได้', () => {
    const note = `บรรทัดหนึ่ง\n${'ก'.repeat(988)}`
    expect(note).toHaveLength(1000)
    expect(parseBook(book({ photos: [{ ...photo, note }] }), files).photos[0].note).toBe(note)
    expect(parseBook(book(), files).photos[0].note).toBeUndefined()
  })

  it.each([
    ['ยาวเกิน', 'ก'.repeat(1001)],
    ['ไม่ใช่ข้อความ', 5],
    ['null', null],
  ])('ปฏิเสธโน้ตหลังรูป: %s', (_, note) => {
    expect(() => parseBook(book({ photos: [{ ...photo, note }] }), files)).toThrow('โน้ตหลังรูป')
  })

  it('ปฏิเสธเมื่อไฟล์รูปไม่ครบ', () => {
    expect(() => parseBook(book(), new Set([fullPath('a')]))).toThrow('ไฟล์รูปไม่ครบ')
  })
})

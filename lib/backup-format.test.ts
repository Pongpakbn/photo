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

  it.each([
    ['ไม่ใช่ JSON', 'abc'],
    ['คนละรุ่น', book({ version: 2 })],
    ['เดือนเกิน', book({ places: [{ ...place, month: 13 }] })],
    ['สีไม่ใช่ hex', book({ places: [{ ...place, color: 'url(x)' }] })],
    ['รูปไม่มีสถานที่', book({ photos: [{ ...photo, placeId: 'other' }] })],
    ['สีปกปีผิด', book({ years: [{ year: 2026, color: 'red', updatedAt: 1 }] })],
    ['id ซ้ำ', book({ photos: [photo, photo] })],
  ])('ปฏิเสธ: %s', (_, json) => {
    expect(() => parseBook(json, files)).toThrow()
  })

  it('ปฏิเสธเมื่อไฟล์รูปไม่ครบ', () => {
    expect(() => parseBook(book(), new Set([fullPath('a')]))).toThrow('ไฟล์รูปไม่ครบ')
  })
})

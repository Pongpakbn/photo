import { unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { BackupError, fullPath, parseBook, thumbPath, type Book } from './backup-format'
import { createBookZip } from './zip-archive'

const book: Book = {
  places: [{ id: 'p1', name: 'ประจวบคีรีขันธ์', year: 2026, month: 4, color: '#1596a8', pin: { lat: -33.85678, lng: 151.2153 }, createdAt: 1, updatedAt: 2 }],
  photos: [
    { id: 'img1', placeId: 'p1', caption: 'ทะเลตอนเช้า', takenAt: '2026-04-12T08:00:00', location: { lat: 40.6892, lng: -74.0445 }, width: 1600, height: 1200, createdAt: 1 },
    { id: 'img2', placeId: 'p1', width: 1200, height: 1600, createdAt: 2 },
  ],
  years: [{ year: 2026, color: '#2b4bb5', updatedAt: 2 }],
}

const blobStore = new Map([
  ['img1', { full: new Blob([new Uint8Array([1, 2, 3, 4])]), thumb: new Blob([new Uint8Array([5, 6])]) }],
  ['img2', { full: new Blob([new Uint8Array([7, 8, 9])]), thumb: new Blob([new Uint8Array([10])]) }],
])

describe('createBookZip', () => {
  it('สร้าง zip แบบทีละไฟล์ แตกกลับด้วย unzip และผ่าน parseBook พร้อมรายงานความคืบหน้า', async () => {
    const progress: [number, number][] = []
    const zipBlob = await createBookZip(
      book,
      async (id) => blobStore.get(id),
      (done, total) => progress.push([done, total]),
    )

    expect(progress).toEqual([
      [1, 2],
      [2, 2],
    ])

    const files = unzipSync(new Uint8Array(await zipBlob.arrayBuffer()))
    const parsed = parseBook(new TextDecoder().decode(files['book.json']), new Set(Object.keys(files)))

    expect(parsed).toEqual(book)
    expect([...files[fullPath('img1')]]).toEqual([1, 2, 3, 4])
    expect([...files[thumbPath('img2')]]).toEqual([10])
  })

  it('แจ้ง BackupError เมื่อไฟล์รูปหายจากฐานข้อมูล', async () => {
    await expect(createBookZip(book, async () => undefined)).rejects.toThrow(BackupError)
  })
})

import { describe, expect, it } from 'vitest'
import { CAPTION, coverFirst, GAP, insideSpreads, mosaicRows, openBook, openPage, pageLayout, ROW_GAP, singlePages, type LayoutPhoto, type PageLayout } from './layout'

const SHAPES = { แนวตั้ง: [[900, 1600]], แนวนอน: [[1600, 1067]], ปนกัน: [[900, 1600], [1600, 1067], [1200, 1200]], พาโนรามา: [[1600, 1067], [4000, 1000], [900, 1600]] }

const photosOf = (shape: number[][], count: number): LayoutPhoto[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, width: shape[index % shape.length][0], height: shape[index % shape.length][1] }))

const heightOf = ({ rows }: PageLayout) => rows.reduce((sum, row) => sum + row.height + CAPTION, 0) + ROW_GAP * (rows.length - 1)

// ที่ว่างของเล่มบนจอ 1024x768, 1280x720, 1440x900, 1920x1080
const ROOMS = [{ width: 911, height: 580 }, { width: 1139, height: 520 }, { width: 1281, height: 690 }, { width: 1708, height: 880 }]

it.each(ROOMS)('หนังสือพอดีที่ว่าง $width x $height สองหน้าเท่ากัน', (room) => {
  const book = openBook(room)
  expect(book.width).toBeLessThanOrEqual(room.width)
  expect(book.height).toBeLessThanOrEqual(room.height)
  expect(book.width % 2).toBe(0)
  expect(book.inner.height).toBeGreaterThan(300)
})

describe.each(ROOMS)('จอที่มีที่ว่าง $width x $height', (room) => {
  const { inner } = openBook(room)

  it.each([0, 2, 3, 4, 5, 7, 40])('%i รูปครบตามลำดับ มีรูปทั้งสองหน้า ไม่ตัดรูปและไม่ล้นหน้า', (count) => {
    for (const shape of Object.values(SHAPES)) {
      const photos = photosOf(shape, count)
      const pages = insideSpreads(photos, inner.width, inner.height).flat()
      expect(pages.flatMap(({ rows }) => rows.flatMap((row) => row.ids))).toEqual(photos.map(({ id }) => id))
      for (const page of pages) {
        expect(page.rows.length).toBeGreaterThan(0)
        expect(page.width).toBeLessThanOrEqual(inner.width)
        expect(heightOf(page)).toBeLessThanOrEqual(inner.height)
        for (const row of page.rows) {
          expect(row.widths.reduce((sum, width) => sum + width, 0) + GAP * (row.widths.length - 1)).toBeLessThanOrEqual(page.width)
          row.ids.forEach((id, index) => {
            const { width, height } = photos.find((photo) => photo.id === id)!
            expect(Math.abs(row.widths[index] / row.height / (width / height) - 1)).toBeLessThan(0.03)
            expect(Math.min(row.widths[index], row.height)).toBeGreaterThan(60) // พาโนรามากับรูปผอมก็ยังดูออก
          })
        }
      }
    }
  })
})

// ที่ว่างของหน้าเดียวบนจอ 390x844, 360x740 และ 768x1024
it.each([{ width: 351, height: 600 }, { width: 324, height: 500 }, { width: 684, height: 790 }])('เปิดทีละหน้า $width x $height รูปครบตามลำดับ ไม่ล้นหน้า รูปแนวตั้งอยู่คนเดียว', (room) => {
  const { inner, width, height } = openPage(room)
  expect(width).toBeLessThanOrEqual(room.width)
  expect(height).toBeLessThanOrEqual(room.height)
  for (const shape of Object.values(SHAPES)) {
    const photos = photosOf(shape, 11)
    const pages = singlePages(photos, inner.width, inner.height)
    expect(pages.flatMap(({ rows }) => rows.flatMap((row) => row.ids))).toEqual(photos.map(({ id }) => id))
    for (const page of pages) {
      expect(page.width).toBeLessThanOrEqual(inner.width)
      expect(heightOf(page)).toBeLessThanOrEqual(inner.height)
      const ids = page.rows.flatMap((row) => row.ids)
      if (ids.length > 1) expect(photos.filter(({ id }) => ids.includes(id)).every((photo) => photo.width >= photo.height)).toBe(true)
    }
  }
  expect(singlePages([], inner.width, inner.height)).toEqual([])
})

it('รูปแนวนอนสัดส่วนต่างกันเล็กน้อย ขอบซ้ายขวาตรงกันทุกแถว', () => {
  const { rows } = pageLayout(photosOf([[1370, 1000], [1500, 1000]], 2), 450, 550)
  expect(rows).toHaveLength(2)
  expect(Math.abs(rows[0].widths[0] - rows[1].widths[0])).toBeLessThanOrEqual(1)
})

it('รูปเดียวใหญ่สุดที่ลงหน้าได้', () => {
  expect(pageLayout(photosOf([[1500, 1000]], 1), 420, 600)).toEqual({ width: 420, rows: [{ ids: ['p0'], height: 280, widths: [420] }] })
  expect(pageLayout([], 420, 600).rows).toEqual([])
})

it.each(Array.from({ length: 13 }, (_, count) => count))('รูปปก %i ใบเต็มหน้าไม่มีช่องว่าง ครบตามลำดับ', (count) => {
  const items = Array.from({ length: count }, (_, index) => index)
  const rows = mosaicRows(items)
  expect(rows.flat().map(({ item }) => item)).toEqual(items)
  const spans = rows.map((row) => row.reduce((total, { span }) => total + span, 0))
  expect(new Set(spans).size).toBeLessThanOrEqual(1)
})

it('สิบสองเดือนเป็นแถวละ 3 สี่แถว', () => {
  expect(mosaicRows(Array.from({ length: 12 })).map((row) => row.length)).toEqual([3, 3, 3, 3])
})

describe('coverFirst', () => {
  const photos = photosOf(SHAPES.ปนกัน, 5)

  it('ปกขึ้นก่อน ที่เหลือลำดับเดิม', () => {
    expect(coverFirst(photos, 'p3').map((photo) => photo.id)).toEqual(['p3', 'p0', 'p1', 'p2', 'p4'])
  })

  it('ไม่ได้เลือกปกใช้รูปแรก ไม่มีรูปได้รายการว่าง', () => {
    expect(coverFirst(photos).map((photo) => photo.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4'])
    expect(coverFirst([], 'p1')).toEqual([])
  })
})

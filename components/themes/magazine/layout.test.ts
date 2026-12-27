import { describe, expect, it } from 'vitest'
import { CAPTION, coverFirst, DAY_LINE, GAP, insideSpreads, mosaicRows, openingBox, ROW_GAP, type LayoutPhoto } from './layout'

const SHAPES = { แนวตั้ง: [[900, 1600]], แนวนอน: [[1600, 1067]], ปนกัน: [[900, 1600], [1600, 1067], [1200, 1200]], พาโนรามา: [[1600, 1067], [4000, 1000], [900, 1600]] }

const photosOf = (shape: number[][], count: number): LayoutPhoto[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, width: shape[index % shape.length][0], height: shape[index % shape.length][1] }))

it.each([[371, 430], [557, 594], [880, 860]])('หน้ากว้าง %i สูง %i ภาพเปิดเรื่องไม่ถูกตัดและไม่ล้นหน้า', (width, height) => {
  for (const photo of photosOf([...SHAPES.ปนกัน, ...SHAPES.พาโนรามา], 6)) {
    const box = openingBox(photo, width, height)
    expect(box.width).toBeLessThanOrEqual(width)
    expect(box.height).toBeLessThanOrEqual(height + 1)
    expect(Math.abs(box.width / box.height - photo.width / photo.height)).toBeLessThan(0.05)
  }
})

describe('insideSpreads', () => {
  const heightOf = (rows: ReturnType<typeof insideSpreads>[number]['pages'][number]) =>
    rows.reduce((sum, row) => sum + row.height + CAPTION + ROW_GAP + (row.hasDay ? DAY_LINE : 0), 0)
  const inputs = (ratios: number[], count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index}`, ratio: ratios[index % ratios.length], isStart: index % 4 === 0 }))

  it.each([0, 2, 3, 4, 5, 7, 40])('%i รูปครบตามลำดับ สองหน้ามีรูปทั้งคู่ และทุกแถวกว้างเต็มหน้า', (count) => {
    for (const ratios of [[1.5], [0.75], [0.75, 1.5, 1, 1.78]]) {
      const spreads = insideSpreads(inputs(ratios, count), 557, 740)
      expect(spreads.flatMap(({ pages }) => pages.flat().flatMap((row) => row.ids))).toEqual(Array.from({ length: count }, (_, index) => `p${index}`))
      for (const { width, pages } of spreads) {
        for (const rows of pages) {
          expect(rows.length).toBeGreaterThan(0)
          for (const row of rows) {
            const used = row.widths.reduce((sum, item) => sum + item, 0) + GAP * (row.widths.length - 1)
            expect(used).toBeLessThanOrEqual(width)
            expect(used).toBeGreaterThan(width - 8)
          }
        }
      }
    }
  })

  it('รูปแนวนอนสี่ใบได้หน้าละสองใบ สูงเท่ากัน', () => {
    const [{ pages }] = insideSpreads(inputs([1.5], 4).map((photo) => ({ ...photo, isStart: false })), 557, 900)
    expect(pages.map((rows) => rows.map((row) => row.ids.length))).toEqual([[1, 1], [1, 1]])
    expect(heightOf(pages[0])).toBe(heightOf(pages[1]))
  })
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

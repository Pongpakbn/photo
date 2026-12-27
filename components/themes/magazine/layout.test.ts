import { describe, expect, it } from 'vitest'
import { coverFirst, mosaicRows, openingBox, splitSpreads, type LayoutPhoto } from './layout'

const SHAPES = { แนวตั้ง: [[900, 1600]], แนวนอน: [[1600, 1067]], ปนกัน: [[900, 1600], [1600, 1067], [1200, 1200]], พาโนรามา: [[1600, 1067], [4000, 1000], [900, 1600]] }

const photosOf = (shape: number[][], count: number): LayoutPhoto[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, width: shape[index % shape.length][0], height: shape[index % shape.length][1] }))

describe('openingBox', () => {
  it.each([[800, 768], [1140, 900], [1700, 1080]])('หน้ากว้าง %i จอสูง %i ภาพเปิดเรื่องไม่ถูกตัด และเหลือที่ให้ตัวหนังสือ', (width, screen) => {
    for (const photo of photosOf(SHAPES.พาโนรามา, 3)) {
      const box = openingBox(photo, width, screen)
      expect(box.width / box.height).toBeCloseTo(photo.width / photo.height)
      if (box.isWide) expect(box.width).toBe(width)
      else expect(box.width).toBeLessThanOrEqual(width * 0.63 + 0.001)
    }
  })
})

it.each([0, 1, 2, 5, 40])('%i แถวแบ่งหน้าคู่ละไม่เกินสองแถว ครบตามลำดับ', (count) => {
  const rows = Array.from({ length: count }, (_, index) => index)
  const spreads = splitSpreads(rows)
  expect(spreads.flat()).toEqual(rows)
  for (const spread of spreads) expect([1, 2]).toContain(spread.length)
})

it.each(Array.from({ length: 13 }, (_, count) => count))('รูปปก %i ใบเต็มหน้าไม่มีช่องว่าง ครบตามลำดับ', (count) => {
  const items = Array.from({ length: count }, (_, index) => index)
  const rows = mosaicRows(items)
  expect(rows.flat().map(({ item }) => item)).toEqual(items)
  const spans = rows.map((row) => row.reduce((total, { span }) => total + span, 0))
  expect(new Set(spans).size).toBeLessThanOrEqual(1)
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

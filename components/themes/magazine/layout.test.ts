import { describe, expect, it } from 'vitest'
import { coverFirst, layoutRows, type LayoutPhoto } from './layout'

const SIZE = { width: 1100, gap: 24, maxHeight: 560 }
const SHAPES = { แนวตั้ง: [[900, 1600]], แนวนอน: [[1600, 1067]], ปนกัน: [[900, 1600], [1600, 1067], [1200, 1200]], พาโนรามา: [[1600, 1067], [4000, 1000], [900, 1600]] }

const photosOf = (shape: number[][], count: number): LayoutPhoto[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, width: shape[index % shape.length][0], height: shape[index % shape.length][1] }))

const groupsOf = (photos: LayoutPhoto[]) => [
  { key: 'a', label: 'วันแรก', photos: photos.slice(0, Math.ceil(photos.length / 3)) },
  { key: 'b', label: 'วันสอง', photos: photos.slice(Math.ceil(photos.length / 3)) },
]

describe.each(Object.entries(SHAPES))('layoutRows %s', (_, shape) => {
  it.each([1, 2, 7, 40])('%i รูปครบทุกใบตามลำดับ ไม่ล้นแถว ไม่สูงเกิน และได้ผลเดิม', (count) => {
    const photos = photosOf(shape, count)
    const rows = layoutRows(groupsOf(photos), SIZE)

    expect(rows.flatMap((row) => row.items.map((item) => item.photo.id))).toEqual(photos.map((photo) => photo.id))
    for (const row of rows) {
      const used = row.items.reduce((total, item) => total + item.width, 0) + SIZE.gap * (row.items.length - 1)
      expect(used).toBeLessThanOrEqual(SIZE.width + 0.001)
      expect(row.height).toBeLessThanOrEqual(SIZE.maxHeight)
    }
    expect(layoutRows(groupsOf(photos), SIZE)).toEqual(rows)
  })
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

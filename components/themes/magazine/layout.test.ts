import { describe, expect, it } from 'vitest'
import { coverFirst, GAP, layoutSpreads, type LayoutPhoto } from './layout'

const WIDTH = 1100
const SHAPES = { แนวตั้ง: [[900, 1600]], แนวนอน: [[1600, 1067]], ปนกัน: [[900, 1600], [1600, 1067], [1200, 1200]], พาโนรามา: [[1600, 1067], [4000, 1000], [900, 1600]] }

const photosOf = (shape: number[][], count: number): LayoutPhoto[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, width: shape[index % shape.length][0], height: shape[index % shape.length][1] }))

const groupsOf = (photos: LayoutPhoto[]) => [
  { key: 'a', label: 'วันแรก', photos: photos.slice(0, Math.ceil(photos.length / 3)) },
  { key: 'b', label: 'วันสอง', photos: photos.slice(Math.ceil(photos.length / 3)) },
]

describe.each(Object.entries(SHAPES))('layoutSpreads %s', (_, shape) => {
  it.each([1, 2, 7, 40])('%i รูปครบทุกใบตามลำดับ ไม่ล้นหน้า ไม่ตัดรูป', (count) => {
    const photos = photosOf(shape, count)
    const spreads = layoutSpreads(groupsOf(photos), WIDTH, 220)
    const items = spreads.flatMap((spread) => spread.rows.flatMap((row) => row.items.map((item) => ({ ...item, height: row.height }))))

    expect(items.map(({ item }) => item.id)).toEqual(photos.map((photo) => photo.id))
    for (const { item, width, height } of items) expect(width / height).toBeCloseTo(item.width / item.height)
    for (const row of spreads.flatMap((spread) => spread.rows)) {
      expect(row.items.reduce((total, item) => total + item.width, GAP * (row.items.length - 1))).toBeLessThanOrEqual(WIDTH + 0.001)
    }
  })
})

it('วันที่รูปเยอะแบ่งเป็นหลายหน้าคู่ ป้ายวันอยู่หน้าคู่แรกของวันเท่านั้น', () => {
  const spreads = layoutSpreads(groupsOf(photosOf(SHAPES.แนวนอน, 60)), WIDTH, 220)
  expect(spreads.length).toBeGreaterThan(4)
  expect(Math.max(...spreads.map((spread) => spread.rows.length))).toBe(3)
  expect(spreads.filter((spread) => spread.label).map((spread) => spread.day)).toEqual(['a', 'b'])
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

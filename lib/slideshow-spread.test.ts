import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { placeNumbers, sample, spreadBoxes, spreadPhotos, SPREAD_LIMIT } from './slideshow-spread'

const slides = (count: number, places = 1) =>
  Array.from({ length: count }, (_, index) => ({ photoId: `p${index}`, placeId: `place${Math.floor((index * places) / count)}`, width: 1600, height: 1067 }) as Slide)

describe('ภาพรวมตอนจบ', () => {
  it('ไม่เกินเพดานแสดงทุกใบ เกินแล้วหลายที่เป็นกอง ที่เดียวเลือกกระจาย', () => {
    expect(spreadPhotos(slides(24, 3))).toMatchObject({ isPiles: false })
    expect(spreadPhotos(slides(24, 3)).groups).toHaveLength(24)
    const piles = spreadPhotos(slides(25, 3))
    expect(piles.isPiles).toBe(true)
    expect(piles.groups).toHaveLength(3)
    const one = spreadPhotos(slides(40))
    expect(one.isPiles).toBe(false)
    expect(one.groups).toHaveLength(SPREAD_LIMIT)
    expect(one.groups[0]).toEqual([0])
    expect(one.groups.at(-1)).toEqual([39])
  })

  it('นับที่ตามลำดับ', () => {
    expect(placeNumbers(slides(6, 3))).toEqual([0, 0, 1, 1, 2, 2])
    expect(placeNumbers([])).toEqual([])
  })

  it('เลือกกระจายคงลำดับและมีใบแรกกับใบสุดท้าย', () => {
    expect(sample([1, 2, 3, 4, 5], 3)).toEqual([1, 3, 5])
    expect(sample([1, 2], 3)).toEqual([1, 2])
  })

  it.each([1, 2, 7, 14, 24, 40])('%i ช่องอยู่ในพื้นที่ ไม่ทับกัน สัดส่วนเดิม', (count) => {
    const ratios = Array.from({ length: count }, (_, index) => [1.5, 0.67, 1, 3.2][index % 4])
    const area = { x: 700, y: 400, w: 1200, h: 700 }
    const boxes = spreadBoxes(ratios, area, 10, 12)
    expect(boxes).toHaveLength(count)
    boxes.forEach((box, index) => {
      expect(box.w / box.h).toBeCloseTo(ratios[index])
      expect(box.x - box.w / 2).toBeGreaterThanOrEqual(area.x - area.w / 2 - 0.01)
      expect(box.x + box.w / 2).toBeLessThanOrEqual(area.x + area.w / 2 + 0.01)
      expect(box.y - box.h / 2).toBeGreaterThanOrEqual(area.y - area.h / 2 - 0.01)
      expect(box.y + box.h / 2 + 12).toBeLessThanOrEqual(area.y + area.h / 2 + 0.01)
      const next = boxes[index + 1]
      if (next) expect(next.x - next.w / 2 >= box.x + box.w / 2 + 9.9 || next.y > box.y + box.h).toBe(true)
    })
  })
})

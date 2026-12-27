import { describe, expect, it } from 'vitest'
import { attachOf, splitLeaves, tiltOf } from './layout'

const ids = Array.from({ length: 200 }, (_, index) => `photo-${index}`)

describe('หน้าสมุดของสแครปบุ๊ก', () => {
  it.each([0, 1, 2, 3, 5, 6, 40])('%i แถวครบตามลำดับ หน้าแรกไม่เกินสองแถว หน้าต่อไปไม่เกินสาม', (count) => {
    const rows = Array.from({ length: count }, (_, index) => index)
    const leaves = splitLeaves(rows)
    expect(leaves.flat()).toEqual(rows)
    leaves.forEach((leaf, index) => {
      expect(leaf.length).toBeGreaterThan(0)
      expect(leaf.length).toBeLessThanOrEqual(index === 0 ? 2 : 3)
    })
  })

  it('เอียงจากรหัสรูป เรียกซ้ำได้มุมเดิม ไม่เกิน 1.2 องศา', () => {
    const tilts = ids.map(tiltOf)
    expect(tilts).toEqual(ids.map(tiltOf))
    expect(Math.max(...tilts.map(Math.abs))).toBeLessThanOrEqual(1.2)
    expect(new Set(tilts).size).toBeGreaterThan(10)
  })

  it('วิธีติดรูปมาจากรหัสรูปและใช้ครบทุกแบบ', () => {
    expect(ids.map(attachOf)).toEqual(ids.map(attachOf))
    expect(new Set(ids.map(attachOf))).toEqual(new Set(['tape', 'corner', 'clip', 'slant']))
  })
})

import { describe, expect, it } from 'vitest'
import { frameRatio, groupByDay, isEveningHour, MAX_RATIO, MIN_RATIO, packRows } from './wall'

describe('กรอบรูปบนผนัง', () => {
  it('อยู่ในช่วง 3:4 ถึง 16:9 รูปนอกช่วงใช้ขอบของช่วง', () => {
    expect(frameRatio(900, 1600)).toBe(MIN_RATIO) // 9:16
    expect(frameRatio(1000, 1000)).toBe(1)
    expect(frameRatio(1600, 1200)).toBeCloseTo(4 / 3)
    expect(frameRatio(3000, 900)).toBe(MAX_RATIO) // พาโนรามา
    expect(frameRatio(0, 0)).toBe(1)
  })
})

describe('แบ่งราวตามวัน', () => {
  const at = (takenAt?: string, order?: number) => ({ takenAt, order })

  it('หนึ่งกลุ่มต่อวัน รูปไม่มีวันอยู่ท้ายสุด', () => {
    const groups = groupByDay([at('2026-04-11T10:00:00'), at('2026-04-11T18:00:00'), at('2026-04-12T09:00:00'), at()])
    expect(groups.map((group) => [group.label, group.photos.length])).toEqual([
      ['11 เม.ย.', 2],
      ['12 เม.ย.', 1],
      ['ไม่ทราบวัน', 1],
    ])
  })

  it('เคยลากสลับเอง คงลำดับเดิมและไม่แบ่งวัน', () => {
    const photos = [at('2026-04-12T09:00:00', 0), at('2026-04-11T10:00:00', 1)]
    expect(groupByDay(photos)).toEqual([{ key: 'manual', photos }])
  })

  it('ไม่มีรูป ไม่มีกลุ่ม', () => {
    expect(groupByDay([])).toEqual([])
  })
})

describe('จัดรูปลงราว', () => {
  const rows = (widths: number[], max: number, gap: number) => packRows(widths, (width) => width, max, gap)

  it('ใส่ตามลำดับจนเต็ม รวมช่องว่างสองข้าง', () => {
    expect(rows([100, 100, 100, 100], 340, 10)).toEqual([[100, 100, 100], [100]])
    expect(rows([100, 100, 100], 339, 10)).toEqual([[100, 100], [100]])
  })

  it('ใบที่กว้างเกินราวได้ราวของตัวเอง ไม่มีราวว่าง', () => {
    expect(rows([500, 100], 300, 10)).toEqual([[500], [100]])
    expect(rows([], 300, 10)).toEqual([])
  })
})

it('เช้า 06:00 ถึง 17:59 นอกนั้นเป็นค่ำ', () => {
  expect([0, 5, 6, 17, 18, 23].map(isEveningHour)).toEqual([true, true, false, false, true, true])
})

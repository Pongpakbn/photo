import { describe, expect, it } from 'vitest'
import { frameRatio, groupByDay, isEveningHour, MAX_RATIO, MIN_RATIO, packDayRows, packRows } from './wall'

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

describe('จัดวันลงราว', () => {
  type Shot = { id: string; takenAt?: string; order?: number }
  const day = (date: number, count: number): Shot[] =>
    Array.from({ length: count }, (_, index) => ({ id: `${date}-${index}`, takenAt: `2026-04-${String(date).padStart(2, '0')}T10:00:00` }))
  // ทุกใบกว้าง 100 ช่องว่าง 10 ราวกว้าง 450 จึงแขวนได้ 4 ใบ
  const ropes = (photos: Shot[]) =>
    packDayRows(groupByDay(photos), () => 100, 450, 10).map((row) =>
      row.map((segment) => `${segment.label ?? '-'}${segment.isStart ? '' : ' (ต่อ)'} x${segment.photos.length}`),
    )

  it('วันสั้นหลายวันอยู่ราวเดียวกันตามเวลา', () => {
    expect(ropes([...day(1, 1), ...day(2, 2), ...day(3, 1)])).toEqual([['1 เม.ย. x1', '2 เม.ย. x2', '3 เม.ย. x1']])
  })

  it('วันสั้นที่ใส่ไม่พอยกไปราวใหม่ทั้งวัน ไม่ผ่าคร่อมสองราว', () => {
    expect(ropes([...day(1, 3), ...day(2, 2), ...day(3, 2)])).toEqual([['1 เม.ย. x3'], ['2 เม.ย. x2', '3 เม.ย. x2']])
  })

  it('วันยาวได้ราวของตัวเอง ไม่ต่อท้ายวันก่อน และไม่เอาวันถัดไปมาต่อท้าย', () => {
    expect(ropes([...day(1, 1), ...day(2, 5), ...day(3, 1), ...day(4, 1)])).toEqual([
      ['1 เม.ย. x1'],
      ['2 เม.ย. x4'],
      ['2 เม.ย. (ต่อ) x1'],
      ['3 เม.ย. x1', '4 เม.ย. x1'],
    ])
  })

  it('รูปไม่ทราบวันอยู่ท้ายสุดพร้อมป้าย', () => {
    expect(ropes([{ id: 'x' }, ...day(1, 1)])).toEqual([['1 เม.ย. x1', 'ไม่ทราบวัน x1']])
    expect(ropes([{ id: 'x' }, ...day(1, 4)])).toEqual([['1 เม.ย. x4'], ['ไม่ทราบวัน x1']])
  })

  it('ลำดับที่ลากเองไม่แบ่งวันและไม่มีป้าย', () => {
    const manual = [...day(2, 3), ...day(1, 3)].map((shot, order) => ({ ...shot, order }))
    expect(ropes(manual)).toEqual([['- x4'], ['- (ต่อ) x2']])
  })

  it('รูปใบเดียว แม้กว้างเกินราว ก็ได้หนึ่งราว', () => {
    expect(ropes(day(1, 1))).toEqual([['1 เม.ย. x1']])
    expect(packDayRows(groupByDay(day(1, 1)), () => 900, 450, 10)).toHaveLength(1)
    expect(ropes([])).toEqual([])
  })
})

it('เช้า 06:00 ถึง 17:59 นอกนั้นเป็นค่ำ', () => {
  expect([0, 5, 6, 17, 18, 23].map(isEveningHour)).toEqual([true, true, false, false, true, true])
})

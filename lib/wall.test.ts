import { describe, expect, it } from 'vitest'
import { fillDayRows, fillHeight, frameRatio, groupByDay, justifyRows, MAX_RATIO, MIN_RATIO, packDayRows, packRows, singleRows } from './wall'

describe('กรอบรูปบนผนัง', () => {
  it('อยู่ในช่วง 3:4 ถึง 16:9 รูปนอกช่วงใช้ขอบของช่วง', () => {
    expect(frameRatio(900, 1600)).toBe(MIN_RATIO) // 9:16
    expect(frameRatio(1000, 1000)).toBe(1)
    expect(frameRatio(1600, 1200)).toBeCloseTo(4 / 3)
    expect(frameRatio(3000, 900)).toBe(MAX_RATIO) // พาโนรามา
    expect(frameRatio(0, 0)).toBe(1)
  })
})

describe('ขยายแถวให้เต็มความกว้าง', () => {
  it('ความกว้างรวมขอบกับช่องว่างไม่เกินกล่อง และใกล้เต็ม', () => {
    const ratios = [4 / 3, 1, 3 / 4]
    const height = fillHeight(ratios, 800, 180, 20, 16)
    const used = ratios.reduce((sum, ratio) => sum + Math.floor(height * ratio) + 16, 40)
    expect(height).toBeGreaterThan(180)
    expect(used).toBeLessThanOrEqual(800)
    expect(used).toBeGreaterThan(790)
  })

  it('ต้องขยายเกินหนึ่งเท่าครึ่งใช้ความสูงเดิม', () => {
    expect(fillHeight([1], 1200, 180, 20, 16)).toBe(180)
  })

  it('แถวที่แน่นกว่าความสูงเดิมไม่ถูกย่อ', () => {
    expect(fillHeight([16 / 9, 16 / 9], 500, 180, 20, 16)).toBe(180)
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

describe('justifyRows', () => {
  const run = (ratios: number[], width = 1000, target = 200) => justifyRows(ratios, (ratio) => ratio, width, target, 10)
  const widthOfRow = (row: ReturnType<typeof run>[number]) => row.items.reduce((total, item) => total + item.width, 0) + 10 * (row.items.length - 1)
  const mixed = [1.5, 0.75, 1.5, 1.33, 0.5625, 1.78, 1, 1.5, 0.75, 4, 1.5]

  it('ครบทุกใบ ลำดับเดิม ไม่เกินความกว้าง และแถวที่ไม่ใช่แถวสุดท้ายเต็มพอดี', () => {
    const rows = run(mixed)
    expect(rows.flatMap((row) => row.items.map((item) => item.item))).toEqual(mixed)
    rows.forEach((row, index) => {
      expect(widthOfRow(row)).toBeLessThanOrEqual(1000.001)
      if (index < rows.length - 1) expect(widthOfRow(row)).toBeCloseTo(1000)
    })
    for (const row of rows) for (const { item, width } of row.items) expect(width / row.height).toBeCloseTo(item)
  })

  it('แถวสุดท้ายไม่ยืด และรูปใบเดียวไม่สูงเกินที่กำหนด', () => {
    expect(run([1.5, 1.5])).toMatchObject([{ height: 200 }])
    expect(run([0.5])).toMatchObject([{ height: 200, items: [{ width: 100 }] }])
    for (const row of run([1.5, 1.5, 1.5, 1.5])) expect(row.height).toBeLessThanOrEqual(300)
  })

  it('พาโนรามาที่กว้างเกินแถวถูกย่อให้พอดีความกว้าง', () => {
    const [row] = run([8])
    expect(row.height).toBeCloseTo(125)
    expect(row.items[0].width).toBeCloseTo(1000)
  })

  it('รูปไม่มีขนาดใช้สัดส่วนจัตุรัส และไม่มีรูปได้รายการว่าง', () => {
    expect(run([Number.NaN, 0])[0].items.map((item) => item.width)).toEqual([200, 200])
    expect(run([])).toEqual([])
  })
})

describe('fillDayRows', () => {
  const SIZES = [[1600, 1200], [900, 1600], [1200, 1200], [4000, 1000]]
  const run = (counts: number[], width = 1100) => {
    let next = 0
    const groups = counts.map((count, day) => ({
      key: `d${day}`,
      label: `วันที่ ${day}`,
      photos: Array.from({ length: count }, () => ({ id: `p${next}`, width: SIZES[next % 4][0], height: SIZES[next++ % 4][1] })),
    }))
    return fillDayRows(groups, width, 240, 20, 14, 1.9)
  }

  it.each([[[1]], [[4, 1, 2]], [[1, 1, 1, 1, 1]], [[60, 2, 140]]])('วันละ %j รูป ครบตามลำดับ ไม่ล้นความกว้าง ป้ายวันละครั้ง', (counts) => {
    const { rows, widths } = run(counts)
    const total = counts.reduce((sum, count) => sum + count, 0)
    expect(rows.flatMap((row) => row.ids)).toEqual(Array.from({ length: total }, (_, index) => `p${index}`))
    expect(rows.flatMap((row) => row.segments).filter((segment) => segment.isStart).map((segment) => segment.key)).toEqual(counts.map((_, day) => `d${day}`))
    for (const row of rows) {
      expect(row.ids.reduce((sum, id) => sum + widths.get(id)! + 14, 20 * (row.ids.length - 1))).toBeLessThanOrEqual(1100)
      expect(row.height).toBeLessThanOrEqual(240 * 1.9)
    }
  })

  it('วันที่มีรูปเดียวก่อนวันยาวได้รูปใหญ่ขึ้น แถวสุดท้ายไม่ยืด', () => {
    const { rows } = run([1, 12])
    expect(rows[0].height).toBe(456)
    expect(rows.at(-1)!.height).toBe(240)
  })

  it('ยังไม่รู้ความกว้าง ยังไม่จัดแถว', () => {
    expect(run([3], 0).rows).toEqual([])
  })
})

describe('singleRows', () => {
  const photo = (id: string, width: number, height: number) => ({ id, width, height })

  it('แถวละใบ กว้างเต็ม ใบสูงไม่เกินที่กำหนด ป้ายวันอยู่ใบแรกของวัน', () => {
    const groups = [
      { key: 'd1', label: '1 ม.ค.', photos: [photo('a', 1500, 1000), photo('b', 1000, 2000)] },
      { key: 'd2', label: '2 ม.ค.', photos: [photo('c', 1000, 1000)] },
    ]
    const { rows, widths } = singleRows(groups, 316, 16, 350)
    expect(rows.map((row) => row.ids)).toEqual([['a'], ['b'], ['c']])
    expect(rows.map((row) => row.segments[0].isStart)).toEqual([true, false, true])
    expect(rows.map((row) => row.height)).toEqual([200, 350, 300])
    expect([...widths.values()]).toEqual([300, 262, 300])
  })

  it('ยังไม่รู้ความกว้าง ยังไม่จัดแถว', () => {
    expect(singleRows([{ key: 'd1', photos: [photo('a', 1, 1)] }], 0, 16, 350).rows).toEqual([])
  })
})

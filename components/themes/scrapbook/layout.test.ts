import { describe, expect, it } from 'vitest'
import { GAP, layoutSheets, PRINT_EDGE, SHEET_GAP, SHEET_PAD, tiltOf, type LayoutPhoto } from './layout'

const WIDTH = 1200
const photo = (index: number): LayoutPhoto => ({
  id: `p${index}`,
  width: [1600, 1200, 900, 4000][index % 4],
  height: [1200, 1200, 1600, 1000][index % 4],
})
// counts คือจำนวนรูปของแต่ละวัน
function groupsOf(counts: number[]) {
  let next = 0
  return counts.map((count, day) => ({ key: `d${day}`, label: `วันที่ ${day}`, photos: Array.from({ length: count }, () => photo(next++)) }))
}

describe('layoutSheets', () => {
  it.each([[[1]], [[4, 1, 2]], [[1, 1, 1, 1, 1]], [[60, 2, 140]]])('วันละ %j รูป โผล่ครั้งเดียวตามลำดับ ไม่ล้นแผ่นและไม่ล้นหน้า', (counts) => {
    const lines = layoutSheets(groupsOf(counts), WIDTH, 210)
    const sheets = lines.flat()
    expect(sheets.map((sheet) => sheet.key)).toEqual(counts.map((_, day) => `d${day}`))
    const items = sheets.flatMap((sheet) => sheet.rows.flatMap((row) => row.items))
    expect(items.map(({ item }) => item.id)).toEqual(Array.from({ length: items.length }, (_, index) => `p${index}`))
    for (const line of lines) expect(line.reduce((sum, sheet) => sum + sheet.width, SHEET_GAP * (line.length - 1))).toBeLessThanOrEqual(WIDTH)
    for (const sheet of sheets) {
      for (const row of sheet.rows) {
        const used = row.items.reduce((sum, item) => sum + item.width + PRINT_EDGE, GAP * (row.items.length - 1))
        expect(used).toBeLessThanOrEqual(sheet.width - SHEET_PAD * 2 + 1)
        for (const { item, width } of row.items) expect(width / row.height).toBeCloseTo(item.width / item.height) // ไม่ตัดรูป
      }
    }
  })

  it('วันสั้นวางข้างกัน วันที่รูปเยอะได้แผ่นของตัวเองเต็มความกว้าง', () => {
    const lines = layoutSheets(groupsOf([1, 1, 12, 1]), WIDTH, 210)
    expect(lines.map((line) => line.map((sheet) => sheet.key))).toEqual([['d0', 'd1'], ['d2'], ['d3']])
    expect(lines[1][0]).toMatchObject({ width: WIDTH, tilt: 0 })
  })

  it('เอียงจากรหัสรูป เรียกซ้ำได้มุมเดิม ไม่เกิน 1.2 องศา', () => {
    const tilts = Array.from({ length: 200 }, (_, index) => tiltOf(`photo-${index}`))
    expect(tilts).toEqual(Array.from({ length: 200 }, (_, index) => tiltOf(`photo-${index}`)))
    expect(Math.max(...tilts.map(Math.abs))).toBeLessThanOrEqual(1.2)
    expect(new Set(tilts).size).toBeGreaterThan(10)
  })
})

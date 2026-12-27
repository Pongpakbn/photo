// จัดรูปลงแผ่นคราฟต์ของธีมสแครปบุ๊ก เป็น pure function ผลขึ้นกับข้อมูลกับขนาดหน้าเท่านั้น
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { justifyRows, type DayGroup, type JustifiedRow } from '../../../lib/wall'

export const PRINT_EDGE = 14 // ขอบขาวซ้ายรวมขวา ต้องตรงกับ .sb-mount
export const SHEET_PAD = 22 // ขอบแผ่นคราฟต์แต่ละข้าง
export const SHEET_GAP = 26
export const GAP = 20
const SHEET_MIN = 190 // แผ่นแคบสุด ให้วันที่กับคำบรรยายพออ่าน

export type LayoutPhoto = { id: string; width: number; height: number }
export type Sheet<T> = { key: string; label?: string; width: number; tilt: number; rows: (JustifiedRow<T> & { key: string })[] }

// ตัวเลขคงที่จากรหัส ใช้แทนการสุ่ม รูปเดิมจึงเอียงเท่าเดิมเสมอ
function seedOf(id: string): number {
  let hash = 2166136261
  for (let index = 0; index < id.length; index++) hash = Math.imul(hash ^ id.charCodeAt(index), 16777619) >>> 0
  return hash
}

export const tiltOf = (id: string) => ((seedOf(id) % 25) - 12) / 10 // -1.2 ถึง 1.2 องศา

// หนึ่งวันหนึ่งแผ่น วันสั้นที่ติดกันวางข้างกันถ้ากว้างพอ วันที่รูปเยอะได้แผ่นเต็มความกว้างหลายแถว
export function layoutSheets<T extends LayoutPhoto>(groups: DayGroup<T>[], width: number, target: number): Sheet<T>[][] {
  const lines: Sheet<T>[][] = []
  let room = 0
  for (const { key, label, photos } of groups) {
    const rows = justifyRows(photos, (photo) => photo.width / photo.height, width - SHEET_PAD * 2 - PRINT_EDGE, target, GAP + PRINT_EDGE)
    const content = Math.max(...rows.map((row) => row.items.reduce((sum, item) => sum + item.width + PRINT_EDGE, GAP * (row.items.length - 1))))
    const sheet: Sheet<T> = {
      key,
      label,
      width: rows.length > 1 ? width : Math.min(width, Math.max(SHEET_MIN, Math.ceil(content) + SHEET_PAD * 2)),
      // แผ่นกว้างเอียงน้อยกว่า ไม่งั้นมุมยกสูงไปทับแผ่นถัดไป
      tilt: rows.length > 1 ? 0 : tiltOf(key) * Math.min(1, 420 / Math.max(1, content)),
      rows: rows.map((row) => ({ ...row, key: row.items[0].item.id })),
    }
    if (rows.length === 1 && lines.length > 0 && sheet.width + SHEET_GAP <= room) {
      lines[lines.length - 1].push(sheet)
      room -= sheet.width + SHEET_GAP
    } else {
      lines.push([sheet])
      room = width - sheet.width
    }
  }
  return lines
}

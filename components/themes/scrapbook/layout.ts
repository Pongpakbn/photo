// จัดรูปลงหน้าสมุดของธีมสแครปบุ๊ก เป็น pure function ผลขึ้นกับข้อมูลเท่านั้น

export const PRINT_EDGE = 14 // ขอบขาวซ้ายรวมขวา ต้องตรงกับ .sb-mount
export const LEAF_LEFT = 62 // ขอบหน้าสมุดด้านที่ร้อยห่วง
export const LEAF_RIGHT = 34
export const PHONE_LEAF = [34, 14] // ขอบซ้ายกับขวาของมือถือ
export const GAP = 26

// ตัวเลขคงที่จากรหัส ใช้แทนการสุ่ม รูปเดิมจึงเอียงและติดแบบเดิมเสมอ
function seedOf(id: string): number {
  let hash = 2166136261
  for (let index = 0; index < id.length; index++) hash = Math.imul(hash ^ id.charCodeAt(index), 16777619) >>> 0
  return hash
}

export const tiltOf = (id: string) => ((seedOf(id) % 25) - 12) / 10 // -1.2 ถึง 1.2 องศา

const WAYS = ['tape', 'corner', 'clip', 'corner', 'slant'] as const
export const attachOf = (id: string) => WAYS[(seedOf(id) >>> 7) % WAYS.length]

// หน้าแรกมีหัวเรื่องจึงใส่ได้สองแถว หน้าต่อไปสามแถว
export function splitLeaves<T>(rows: T[]): T[][] {
  const leaves: T[][] = []
  for (let at = 0; at < rows.length; at += leaves.length === 1 ? 2 : 3) leaves.push(rows.slice(at, at + (leaves.length ? 3 : 2)))
  return leaves
}

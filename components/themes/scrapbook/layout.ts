// จัดรูปลงหน้าสมุดของธีมสแครปบุ๊ก เป็น pure function ผลขึ้นกับข้อมูลกับขนาดหน้าเท่านั้น
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { justifyRows, type DayGroup } from '../../../lib/wall'

export const PRINT_EDGE = 16 // ขอบกระดาษของรูป ซ้ายรวมขวา
export const PRINT_FOOT = 46 // ขอบบนล่างกับบรรทัดคำบรรยาย
export const LABEL_HEIGHT = 40
export const GAP = 18

export type LayoutPhoto = { id: string; width: number; height: number }
export type LayoutItem<T> = { photo: T; width: number; tilt: number; tape: { left: number; angle: number } }
export type LayoutRow<T> = { key: string; label?: string; dayKey?: string; height: number; items: LayoutItem<T>[] }
export type LayoutPage<T> = { key: string; rows: LayoutRow<T>[] }

// ตัวเลขคงที่จากรหัสรูป ใช้แทนการสุ่ม รูปเดิมจึงได้มุมและเทปที่เดิมเสมอ
function seedOf(id: string): number {
  let hash = 2166136261
  for (let index = 0; index < id.length; index++) hash = Math.imul(hash ^ id.charCodeAt(index), 16777619) >>> 0
  return hash
}

export const tiltOf = (id: string) => ((seedOf(id) % 41) - 20) / 10 // -2 ถึง 2 องศา

export function tapeOf(id: string) {
  const seed = seedOf(id)
  return { left: 22 + ((seed >>> 8) % 37), angle: ((seed >>> 16) % 17) - 8 }
}

// ที่ที่ชื่อสถานที่กับเรื่องเล่าใช้บนหน้าแรก ประมาณจากจำนวนตัวอักษร
export function introHeight(story: string, pageWidth: number): number {
  const perLine = Math.max(10, Math.floor(pageWidth / 8.5))
  const lines = story ? story.split('\n').reduce((total, line) => total + Math.max(1, Math.ceil(line.length / perLine)), 0) : 0
  return 130 + lines * 27
}

type PageSize = { width: number; height: number; intro: number }

// วันใหม่เริ่มแถวใหม่พร้อมป้าย หน้าไหนใส่แถวต่อไปไม่พอก็ขึ้นหน้าใหม่ หน้าแรกเหลือที่น้อยกว่าเพราะมีเรื่องเล่า
export function layoutBook<T extends LayoutPhoto>(groups: DayGroup<T>[], { width, height, intro }: PageSize): LayoutPage<T>[] {
  const target = Math.round(Math.min(280, Math.max(150, height * 0.34)))
  const pages: LayoutPage<T>[] = [{ key: 'page-0', rows: [] }]
  let room = height - intro

  for (const group of groups) {
    const rows = justifyRows(group.photos, (photo) => photo.width / photo.height, width - PRINT_EDGE, target, GAP + PRINT_EDGE)
    rows.forEach((row, index) => {
      const label = index === 0 ? group.label : undefined
      const need = row.height + PRINT_FOOT + GAP + (label ? LABEL_HEIGHT : 0)
      let page = pages[pages.length - 1]
      // หน้าเปล่ารับแถวเสมอแม้จอเตี้ยกว่าแถว ยกเว้นหน้าแรกที่เรื่องเล่ากินที่ไปแล้ว
      if (need > room && (page.rows.length > 0 || pages.length === 1)) {
        page = { key: `page-${pages.length}`, rows: [] }
        pages.push(page)
        room = height
      }
      room -= need
      page.rows.push({
        key: row.items[0].item.id,
        label,
        dayKey: label ? group.key : undefined,
        height: row.height,
        items: row.items.map(({ item, width: itemWidth }) => ({ photo: item, width: itemWidth, tilt: tiltOf(item.id), tape: tapeOf(item.id) })),
      })
    })
  }
  return pages
}

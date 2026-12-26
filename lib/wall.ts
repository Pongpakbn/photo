// คำนวณของผนังรูป (ธีมโพลารอยด์) เป็น pure function ธีมจึง import ได้
import { shortDate } from './thai-date'

export const MIN_RATIO = 3 / 4
export const MAX_RATIO = 16 / 9

// สัดส่วนกรอบรูป รูปที่ผอมหรือกว้างกว่าช่วงนี้อยู่ในกรอบแบบเว้นขอบขาว ไม่ตัดขอบ
export function frameRatio(width: number, height: number): number {
  if (!(width > 0 && height > 0)) return 1
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height))
}

export type DayGroup<T> = { key: string; label?: string; photos: T[] }

// รูปที่ส่งเข้ามาเรียงแล้ว เคยลากสลับเองคงลำดับนั้นและไม่แบ่งวัน
export function groupByDay<T extends { takenAt?: string; order?: number }>(photos: T[]): DayGroup<T>[] {
  if (photos.length === 0) return []
  if (photos.some((photo) => photo.order !== undefined)) return [{ key: 'manual', photos }]

  const groups = new Map<string, DayGroup<T>>()
  for (const photo of photos) {
    const key = photo.takenAt?.slice(0, 10) ?? 'undated'
    const group = groups.get(key)
    if (group) group.photos.push(photo)
    else groups.set(key, { key, label: photo.takenAt ? shortDate(photo.takenAt) : 'ไม่ทราบวัน', photos: [photo] })
  }
  // ไม่ทราบวันอยู่ท้ายสุดเสมอ
  const all = [...groups.values()]
  return [...all.filter((group) => group.key !== 'undated'), ...all.filter((group) => group.key === 'undated')]
}

// จัดของกว้างไม่เท่ากันลงราว ไล่ตามลำดับ เว้นช่องอย่างน้อย gap ทั้งสองข้างของทุกใบ
export function packRows<T>(items: T[], widthOf: (item: T) => number, maxWidth: number, gap: number): T[][] {
  const rows: T[][] = []
  let row: T[] = []
  let used = 0
  for (const item of items) {
    const width = widthOf(item)
    if (row.length > 0 && used + width + gap * (row.length + 2) > maxWidth) {
      rows.push(row)
      row = []
      used = 0
    }
    row.push(item)
    used += width
  }
  if (row.length > 0) rows.push(row)
  return rows
}

// แสงห้อง: เช้า 06:00 ถึง 17:59 นอกนั้นเป็นค่ำ ตามเวลาเครื่อง
export function isEveningHour(hour: number): boolean {
  return hour < 6 || hour >= 18
}

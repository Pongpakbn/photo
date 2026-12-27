// คำนวณการวางรูปเป็นแถวและแบ่งวันของหน้าสถานที่ เป็น pure function ทุกธีม import ได้
import { shortDate } from './thai-date'

export const MIN_RATIO = 3 / 4
export const MAX_RATIO = 16 / 9
export const THUMB_WIDTH = 480 // รูปย่อยาวเท่านี้ ใบที่แสดงกว้างกว่าควรใช้รูปเต็ม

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

// ช่วงของวันหนึ่งบนราวหนึ่ง isStart คือช่วงแรกของวันนั้น (ที่ติดป้ายวันที่)
export type RowSegment<T> = { key: string; label?: string; isStart: boolean; photos: T[] }

// วันที่ใส่ในราวเดียวได้เป็นวันสั้น วันสั้นที่ติดกันเรียงต่อบนราวเดียวกัน ใส่ไม่พอทั้งวันก็ยกไปราวใหม่
// วันที่ใช้เกินหนึ่งราวได้ราวของตัวเอง ไม่เอาวันอื่นมาต่อท้าย
export function packDayRows<T>(groups: DayGroup<T>[], widthOf: (item: T) => number, maxWidth: number, gap: number): RowSegment<T>[][] {
  const rows: RowSegment<T>[][] = []
  let shared: RowSegment<T>[] | undefined // ราวล่าสุดที่ยังต่อวันสั้นได้
  for (const { key, label, photos } of groups) {
    const own = packRows(photos, widthOf, maxWidth, gap)
    if (own.length > 1) {
      own.forEach((part, index) => rows.push([{ key, label, isStart: index === 0, photos: part }]))
      shared = undefined
      continue
    }
    const segment = { key, label, isStart: true, photos }
    if (shared && packRows([...shared.flatMap((item) => item.photos), ...photos], widthOf, maxWidth, gap).length === 1) {
      shared.push(segment)
    } else {
      shared = [segment]
      rows.push(shared)
    }
  }
  return rows
}

// ความสูงรูปที่ทำให้แถวที่จัดไว้แล้วกว้างเต็มพอดี edge คือขอบกระดาษซ้ายรวมขวาของแต่ละใบ
// ต้องขยายเกิน maxHeight คือแถวโหว่เกินไป ใช้ความสูงเดิมเหมือนแถวสุดท้าย
export function fillHeight(ratios: number[], width: number, base: number, gap: number, edge: number, maxHeight = base * 1.5): number {
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0)
  const height = Math.floor((width - edge * ratios.length - gap * (ratios.length - 1)) / total)
  return height > base && height <= maxHeight ? height : base
}

export type FilledRow<T> = { key: string; ids: string[]; segments: RowSegment<T>[]; height: number }

// แถวแบ่งวันที่ขยายเต็มความกว้าง ยกเว้นแถวสุดท้าย widths คือความกว้างรูปไม่รวมขอบกระดาษ
export function fillDayRows<T extends { id: string; width: number; height: number }>(groups: DayGroup<T>[], width: number, base: number, gap: number, edge = 0, stretch = 1.5) {
  const widths = new Map<string, number>()
  const ratioOf = (photo: T) => frameRatio(photo.width, photo.height)
  const packed = width > 0 ? packDayRows(groups, (photo) => Math.round(base * ratioOf(photo)) + edge, width, gap) : []
  const rows = packed.map((segments, index): FilledRow<T> => {
    const photos = segments.flatMap((segment) => segment.photos)
    // แถวที่ขยายจนเต็มไม่ได้ (วันที่มีรูปเดียว) ขยายเท่าที่ขยายได้ ไม่ปล่อยรูปเล็กค้างในแถวโล่ง
    const full = fillHeight(photos.map(ratioOf), width, base, gap, edge, Infinity)
    const height = index < packed.length - 1 ? Math.min(full, Math.floor(base * stretch)) : base
    for (const photo of photos) widths.set(photo.id, Math.floor(height * ratioOf(photo)))
    return { key: photos[0].id, ids: photos.map((photo) => photo.id), segments, height }
  })
  return { rows, widths }
}

// มือถือ: แถวละใบ กว้างเต็ม สูงไม่เกิน maxHeight
export function singleRows<T extends { id: string; width: number; height: number }>(groups: DayGroup<T>[], width: number, edge: number, maxHeight: number) {
  const widths = new Map<string, number>()
  if (width <= edge) return { rows: [], widths }
  const rows = groups.flatMap(({ key, label, photos }) =>
    photos.map((photo, index): FilledRow<T> => {
      const ratio = frameRatio(photo.width, photo.height)
      const height = Math.floor(Math.min((width - edge) / ratio, maxHeight))
      widths.set(photo.id, Math.floor(height * ratio))
      return { key: photo.id, ids: [photo.id], segments: [{ key, label, isStart: index === 0, photos: [photo] }], height }
    }),
  )
  return { rows, widths }
}

export type JustifiedRow<T> = { height: number; items: { item: T; width: number }[] }

// จัดรูปเป็นแถวเต็มความกว้าง ทุกใบในแถวสูงเท่ากันและกว้างตามสัดส่วนจริง (กว้าง/สูง) จึงไม่ต้องตัดขอบ
// แถวสุดท้ายไม่ยืด และไม่มีแถวไหนสูงเกิน maxHeight
export function justifyRows<T>(
  items: T[],
  ratioOf: (item: T) => number,
  width: number,
  targetHeight: number,
  gap: number,
  maxHeight = targetHeight * 1.5,
): JustifiedRow<T>[] {
  const ratios = items.map((item) => {
    const ratio = ratioOf(item)
    return ratio > 0 && Number.isFinite(ratio) ? ratio : 1
  })
  const sum = (from: number, to: number) => ratios.slice(from, to).reduce((total, ratio) => total + ratio, 0)
  // ความสูงที่ทำให้รูปช่วง [from, to) กว้างพอดีแถว
  const fitHeight = (from: number, to: number) => (width - gap * (to - from - 1)) / sum(from, to)

  const rows: JustifiedRow<T>[] = []
  function push(from: number, to: number, height: number) {
    rows.push({ height, items: items.slice(from, to).map((item, index) => ({ item, width: ratios[from + index] * height })) })
  }

  let start = 0
  for (let end = 1; end <= items.length; end++) {
    const height = fitHeight(start, end)
    if (height > targetHeight) continue
    // ใส่ใบนี้แล้วแถวเต็ม เลือกระหว่างรวมใบนี้กับไม่รวม อันที่สูงใกล้เป้ากว่า
    const without = end - 1 > start ? fitHeight(start, end - 1) : Infinity
    if (without <= maxHeight && without - targetHeight < targetHeight - height) {
      push(start, end - 1, without)
      start = end - 1
      end -= 1
    } else {
      push(start, end, height)
      start = end
    }
  }
  if (start < items.length) push(start, items.length, Math.min(targetHeight, fitHeight(start, items.length)))
  return rows
}

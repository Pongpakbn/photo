// จัดรูปลงหน้านิตยสาร เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'

export const GAP = 16
const ROWS_PER_SPREAD = 2 // เกินนี้ขึ้นหน้าคู่ใหม่ จะได้ไม่เป็นกระดาษแผ่นยาว
const WIDE = 2 // กว้างเกินนี้ภาพเปิดเรื่องกินทั้งสองหน้า

export type LayoutPhoto = { id: string; width: number; height: number }

export const ratioOf = ({ width, height }: LayoutPhoto) => (width > 0 && height > 0 ? width / height : 1)

// รูปปกขึ้นก่อนเสมอ ที่เหลือคงลำดับในสมุด
export function coverFirst<T extends { id: string }>(photos: T[], coverPhotoId?: string): T[] {
  const cover = coverPhotoOf({ coverPhotoId, photos })
  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : []
}

// ภาพเปิดเรื่องสูงเท่าหน้ากระดาษ ชนขอบบน ขวา และล่างโดยไม่ตัดรูป รูปกว้างมากกินทั้งความกว้างแล้วตัวหนังสืออยู่ใต้รูป
export function openingBox(cover: LayoutPhoto, width: number, screen: number) {
  const ratio = ratioOf(cover)
  if (ratio > WIDE) return { isWide: true, width, height: width / ratio }
  const height = Math.min(Math.max(400, Math.min(680, screen * 0.66)), (width * 0.63) / ratio)
  return { isWide: false, width: height * ratio, height }
}

export function splitSpreads<T>(rows: T[]): T[][] {
  return Array.from({ length: Math.ceil(rows.length / ROWS_PER_SPREAD) }, (_, at) => rows.slice(at * ROWS_PER_SPREAD, (at + 1) * ROWS_PER_SPREAD))
}

// รูปเรียงเต็มหน้าไม่มีช่องว่าง จำนวนไม่ลงตัวให้บางใบกว้างสองช่อง สลับซ้ายขวาทีละแถว
export function mosaicRows<T>(items: T[]): { item: T; span: number }[][] {
  const columns = Math.ceil(Math.sqrt(items.length))
  const count = columns && Math.ceil(items.length / columns)
  const extra = columns * count - items.length
  const rows: { item: T; span: number }[][] = []
  let at = 0
  for (let row = 0; row < count; row++) {
    const cells = columns - (row < extra ? 1 : 0)
    const wide = row < extra ? (row % 2 ? cells - 1 : 0) : -1
    rows.push(items.slice(at, at + cells).map((item, index) => ({ item, span: index === wide ? 2 : 1 })))
    at += cells
  }
  return rows
}

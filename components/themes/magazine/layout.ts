// จัดรูปลงหน้านิตยสาร เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'
import { justifyRows, type DayGroup, type JustifiedRow } from '../../../lib/wall'

export const GAP = 16
const ROWS_PER_SPREAD = 3 // วันที่รูปเยอะขึ้นหน้าคู่ใหม่ จะได้ไม่เป็นกระดาษแผ่นยาว

export type LayoutPhoto = { id: string; width: number; height: number }
export type SpreadPart<T> = { key: string; day: string; label?: string; rows: (JustifiedRow<T> & { key: string })[] } // label มีเฉพาะหน้าคู่แรกของวัน

export const ratioOf = ({ width, height }: LayoutPhoto) => (width > 0 && height > 0 ? width / height : 1)

// รูปปกขึ้นก่อนเสมอ ที่เหลือคงลำดับในสมุด
export function coverFirst<T extends { id: string }>(photos: T[], coverPhotoId?: string): T[] {
  const cover = coverPhotoOf({ coverPhotoId, photos })
  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : []
}

// วันละหน้าคู่ รูปเป็นแถวเต็มความกว้าง ไม่ตัดขอบ
export function layoutSpreads<T extends LayoutPhoto>(groups: DayGroup<T>[], width: number, target: number): SpreadPart<T>[] {
  return groups.flatMap(({ key, label, photos }) => {
    const rows = justifyRows(photos, ratioOf, width, target, GAP).map((row) => ({ ...row, key: row.items[0].item.id }))
    return Array.from({ length: Math.ceil(rows.length / ROWS_PER_SPREAD) }, (_, part) => ({
      key: `${key}-${part}`,
      day: key,
      label: part === 0 ? label : undefined,
      rows: rows.slice(part * ROWS_PER_SPREAD, (part + 1) * ROWS_PER_SPREAD),
    }))
  })
}

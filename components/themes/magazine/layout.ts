// จัดจังหวะแถวของธีมนิตยสาร เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'
import type { DayGroup } from '../../../lib/wall'

export const PANORAMA = 2.2 // กว้างเกินนี้ได้แถวของตัวเองเต็มความกว้าง
const BEATS = [1, 2, 1, 3] // จำนวนใบต่อแถว วนไปเรื่อยๆ

export type LayoutPhoto = { id: string; width: number; height: number }
export type MagazineRow<T> = {
  key: string
  align: 'left' | 'right' | 'full'
  label?: string
  dayKey?: string
  height: number
  items: { photo: T; width: number }[]
}

export const ratioOf = ({ width, height }: LayoutPhoto) => (width > 0 && height > 0 ? width / height : 1)

// รูปปกขึ้นก่อนเสมอ ที่เหลือคงลำดับในสมุด
export function coverFirst<T extends { id: string }>(photos: T[], coverPhotoId?: string): T[] {
  const cover = coverPhotoOf({ coverPhotoId, photos })
  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : []
}

type RowSize = { width: number; gap: number; maxHeight: number }

// แถวหนึ่งมีรูปของวันเดียว ใบเดียวกว้าง 8 ใน 12 ช่องสลับชิดซ้ายขวา หลายใบสูงเท่ากันเต็มความกว้าง ไม่ตัดขอบ
export function layoutRows<T extends LayoutPhoto>(groups: DayGroup<T>[], { width, gap, maxHeight }: RowSize): MagazineRow<T>[] {
  const rows: MagazineRow<T>[] = []
  let beat = 0
  let singles = 0

  for (const group of groups) {
    for (let start = 0; start < group.photos.length; ) {
      const isPanorama = ratioOf(group.photos[start]) > PANORAMA
      let photos = group.photos.slice(start, start + (isPanorama ? 1 : BEATS[beat % BEATS.length]))
      const cut = photos.findIndex((photo, index) => index > 0 && ratioOf(photo) > PANORAMA)
      if (cut > 0) photos = photos.slice(0, cut)

      const isSingle = photos.length === 1
      const room = isSingle ? (isPanorama ? width : (width * 8) / 12) : width - gap * (photos.length - 1)
      const height = Math.min(maxHeight, room / photos.reduce((total, photo) => total + ratioOf(photo), 0))
      rows.push({
        key: photos[0].id,
        align: !isSingle || isPanorama ? 'full' : singles++ % 2 ? 'right' : 'left',
        label: start === 0 ? group.label : undefined,
        dayKey: start === 0 ? group.key : undefined,
        height,
        items: photos.map((photo) => ({ photo, width: ratioOf(photo) * height })),
      })
      if (!isPanorama) beat++
      start += photos.length
    }
  }
  return rows
}

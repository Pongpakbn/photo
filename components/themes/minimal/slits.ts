// รูปในช่องภาพข้างปีของธีมมินิมอล เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'

export const SLITS = 3

type Place<T> = { coverPhotoId?: string; photos: T[] }

// รูปปกของคนละสถานที่ก่อน ยังไม่ครบจึงเติมรูปอื่น ปีที่มีรูปไม่ถึงสามใบได้ช่องเท่าที่มี
export function slitPhotos<T extends { id: string }>(places: Place<T>[]): T[] {
  const covers = places.flatMap((place) => coverPhotoOf(place) ?? [])
  const others = places.flatMap((place) => place.photos).filter((photo) => !covers.includes(photo))
  return [...covers, ...others].slice(0, SLITS)
}

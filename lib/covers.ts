// เลือกรูปปกของปีและของเดือน ใช้ทั้งตอนบอกส่วนกลางว่าต้องโหลดรูปไหนและตอนวาด
import { coverPhotoOf } from './sort'
import type { PlaceWithPhotos } from './store'

export const STACK_LIMIT = 3 // จำนวนที่แสดงต่อเดือนก่อนต้องกด "ดูทั้งหมด"

// ปกปีใช้สถานที่แรกของปี
export function yearPrintPlace(places: PlaceWithPhotos[]): PlaceWithPhotos | undefined {
  return places.filter((place) => place.photos.length > 0).sort((a, b) => a.month - b.month)[0]
}

export function yearCoverPhoto(places: PlaceWithPhotos[]) {
  const place = yearPrintPlace(places)
  return place && coverPhotoOf(place)
}

// รูปปกของเดือน ไม่เกิน 3 ใบ ตามลำดับสถานที่
export function coversOfMonth(places: PlaceWithPhotos[], month: number) {
  return places
    .filter((place) => place.month === month)
    .slice(0, STACK_LIMIT)
    .flatMap((place) => coverPhotoOf(place) ?? [])
}

export const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

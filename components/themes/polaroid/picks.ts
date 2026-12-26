// เลือกรูปที่จะขึ้นบนราว ใช้ทั้งตอนบอกส่วนกลางว่าต้องโหลดรูปไหนและตอนวาด
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos } from '@/lib/store'

export const STACK_LIMIT = 3

// ปกปีใช้สถานที่แรกของปี
export function yearPrintPlace(places: PlaceWithPhotos[]): PlaceWithPhotos | undefined {
  return places.filter((place) => place.photos.length > 0).sort((a, b) => a.month - b.month)[0]
}

// รูปปกที่ซ้อนกันของเดือน ไม่เกิน 3 ใบ ตามลำดับสถานที่
export function coversOfMonth(places: PlaceWithPhotos[], month: number) {
  return places
    .filter((place) => place.month === month)
    .slice(0, STACK_LIMIT)
    .flatMap((place) => coverPhotoOf(place) ?? [])
}

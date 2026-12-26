// เลือกและเรียงรูปสำหรับ "ฉายรูป" เป็น pure function
import { coverPhotoOf } from './sort'
import type { PlaceWithPhotos } from './store'
import { coverDate, longDate, MONTH_ABBRS } from './thai-date'

export const YEAR_LIMIT = 40
export const PLACE_LIMIT = 5 // ฉายทั้งปี ที่ละไม่เกินเท่านี้

export type Slide = {
  photoId: string
  placeId: string
  placeName: string
  color: string // สีประจำสถานที่
  placeStory?: string
  placeDates: string // ช่วงวันของทุกรูปในสถานที่ ไม่ใช่เฉพาะใบที่เลือกมาฉาย
  month: number
  year: number
  takenAt?: string
  caption?: string
  note?: string // โน้ตหลังรูป อาจเป็นเรื่องส่วนตัว ส่วนกลางส่งให้ฉากเฉพาะเมื่อกดเปิดปุ่ม "โน้ต"
  width: number
  height: number
}

// เอา count ชิ้นให้กระจายเท่าๆ กันตลอดรายการ คงลำดับเดิม
export function pickEvenly<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items
  return Array.from({ length: count }, (_, index) => items[Math.floor(((index + 0.5) * items.length) / count)])
}

function toSlide(place: PlaceWithPhotos, { id, takenAt, caption, note, width, height }: PlaceWithPhotos['photos'][number]): Slide {
  const takenAts = place.photos.map((photo) => photo.takenAt)
  const dates = coverDate(takenAts, place.year, place.month)
  return {
    photoId: id,
    placeId: place.id,
    placeName: place.name,
    color: place.color,
    placeStory: place.story,
    placeDates: takenAts.some(Boolean) ? `${dates} ${place.year}` : dates,
    month: place.month,
    year: place.year,
    takenAt,
    caption,
    note,
    width,
    height,
  }
}

// ทุกรูปตามลำดับในเล่ม
export function placeSlides(place: PlaceWithPhotos): Slide[] {
  return place.photos.map((photo) => toSlide(place, photo))
}

// ทั้งปี: เรียงตามเดือน ในเดือนเดียวกันคงลำดับที่ได้มา (ตามวันถ่าย)
// ที่ละรูปปกกับรูปอื่นที่กระจายเท่าๆ กัน รวมเกินเพดานให้ลดจำนวนต่อที่ก่อน มีที่เกินเพดานจึงเลือกที่กระจายตลอดปี
export function yearSlides(places: PlaceWithPhotos[]): Slide[] {
  const ordered = places.filter((place) => place.photos.length > 0).sort((a, b) => a.month - b.month)
  const chosen = pickEvenly(ordered, YEAR_LIMIT)
  const totalAt = (perPlace: number) => chosen.reduce((sum, place) => sum + Math.min(perPlace, place.photos.length), 0)
  let perPlace = PLACE_LIMIT
  while (perPlace > 1 && totalAt(perPlace) > YEAR_LIMIT) perPlace -= 1

  return chosen.flatMap((place) => {
    const cover = coverPhotoOf(place)!
    const others = place.photos.filter((photo) => photo !== cover)
    const picked = new Set([cover, ...pickEvenly(others, perPlace - 1)])
    return place.photos.filter((photo) => picked.has(photo)).map((photo) => toSlide(place, photo))
  })
}

// รูปนี้เริ่มที่ใหม่หรือวันใหม่ ต้องขึ้นชื่อที่กับวันที่
export function startsChapter(slides: Slide[], index: number): boolean {
  const slide = slides[index]
  const previous = slides[index - 1]
  if (!slide) return false
  if (!previous || previous.placeId !== slide.placeId) return true
  const day = slide.takenAt?.slice(0, 10)
  return day !== undefined && day !== previous.takenAt?.slice(0, 10)
}

export function slideDate(slide: Slide): string {
  return slide.takenAt ? longDate(slide.takenAt) : `${MONTH_ABBRS[slide.month - 1]} ${slide.year}`
}

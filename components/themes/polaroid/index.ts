// ธีม "โพลารอยด์": รูปแขวนบนราวหน้าผนัง ต้นแบบคือ docs/design/polaroid.html
// ฟอนต์กับสไตล์ import ที่นี่ จึงโหลดเฉพาะเมื่อใช้ธีมนี้ (ตัวแปรสีอยู่ใน app/globals.css)
import '@fontsource/anuphan/400.css'
import '@fontsource/anuphan/600.css'
import './polaroid.css'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { ViewPhoto } from '@/lib/themes'
import { coversOfMonth, yearPrintPlace } from './picks'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => {
    const place = yearPrintPlace(year.places)
    const cover = place && coverPhotoOf(place)
    return cover ? [cover.id] : []
  })
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return Array.from({ length: 12 }, (_, index) => coversOfMonth(places, index + 1)).flatMap((covers) => covers.map((photo) => photo.id))
}

// บนผนังเรียงตามลำดับในสมุดอยู่แล้ว
export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

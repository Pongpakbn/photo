// ธีม "โพลารอยด์": รูปแขวนบนราวหน้าผนัง ต้นแบบคือ docs/design/polaroid.html
// ฟอนต์กับสไตล์ import ที่นี่ จึงโหลดเฉพาะเมื่อใช้ธีมนี้ (ตัวแปรสีอยู่ใน app/globals.css)
import '@fontsource/anuphan/400.css'
import '@fontsource/anuphan/600.css'
import './polaroid.css'
import { coversOfMonth, MONTHS, yearCoverPhoto } from '@/lib/covers'
import { buildTableScene } from '@/lib/slideshow-table'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { SlideshowStage, ViewPhoto } from '@/lib/themes'
import Stage from './SlideshowStage'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const slideshow: SlideshowStage = { buildTimeline: (slides) => buildTableScene(slides).timeline, Stage, hasNotes: true }
export const fonts = ['400 16px Anuphan', '600 16px Anuphan', '400 16px Chonburi']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => coversOfMonth(places, month).map((photo) => photo.id))
}

// บนผนังเรียงตามลำดับในสมุดอยู่แล้ว
export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

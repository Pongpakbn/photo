// ธีม "ม้วนฟิล์ม": ฉากมืด ปีเป็นแถบภาพ หน้าสถานที่เป็นฟิล์มเส้นเดียว ต้นแบบคือ docs/design/b.html
import '@fontsource/bai-jamjuree/400.css'
import '@fontsource/bai-jamjuree/600.css'
import '../../theme-base.css'
import './film.css'
import { coversOfMonth, MONTHS, yearCoverPhoto } from '@/lib/covers'
import { buildFilm } from '@/lib/slideshow-film'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { SlideshowStage, ViewPhoto } from '@/lib/themes'
import Stage from './SlideshowStage'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const slideshow: SlideshowStage = { buildTimeline: (slides) => buildFilm(slides).timeline, Stage, hasNotes: true }
export const fonts = ['400 16px "Bai Jamjuree"', '600 16px "Bai Jamjuree"']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => coversOfMonth(places, month).map((photo) => photo.id))
}

export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

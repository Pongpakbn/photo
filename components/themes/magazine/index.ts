// ธีม "นิตยสาร": นิตยสารท่องเที่ยวเล่มจริง หนึ่งปีเป็นหนึ่งฉบับ ต้นแบบคือ docs/design/v2/magazine.html
import '../../theme-base.css'
import './magazine.css'
import { coversOfMonth, MONTHS, yearCoverPhoto } from '@/lib/covers'
import { buildMagazine } from '@/lib/slideshow-magazine'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { SlideshowStage } from '@/lib/themes'
import Stage from './SlideshowStage'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'
export { coverFirst as viewOrder } from './layout'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const fonts = ['400 16px "IBM Plex Sans Thai"', '600 16px "IBM Plex Sans Thai"', '400 16px Chonburi']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => coversOfMonth(places, month).map((photo) => photo.id))
}

export const slideshow: SlideshowStage = { buildTimeline: (slides, isTall) => buildMagazine(slides, isTall).timeline, Stage, hasNotes: true }

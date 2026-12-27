// ธีม "ไทม์ไลน์": ปฏิทินฉีกรายวัน หนึ่งเดือนหนึ่งใบ ต้นแบบคือ docs/design/v2/timeline.html
import '../../theme-base.css'
import './timeline.css'
import { coversOfMonth, MONTHS, yearCoverPhoto } from '@/lib/covers'
import { buildCalendar } from '@/lib/slideshow-calendar'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { SlideshowStage, ViewPhoto, YearContext } from '@/lib/themes'
import Stage from './SlideshowStage'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const needsAllYears = true // เทียบเดือนเดียวกันข้ามปีในหน้าปี
export const slideshow: SlideshowStage = { buildTimeline: (slides) => buildCalendar(slides).timeline, Stage, hasNotes: true }
export const fonts = ['400 16px "IBM Plex Sans Thai"', '600 16px "IBM Plex Sans Thai"', '400 16px Chonburi', '500 16px "Playpen Sans Thai"']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

export function yearThumbIds(places: PlaceWithPhotos[], { allYears, compareMonth }: YearContext = {}): string[] {
  const shown = compareMonth ? (allYears ?? []).map((year) => year.places) : [places]
  const months = compareMonth ? [compareMonth] : MONTHS
  return shown.flatMap((list) => months.flatMap((month) => coversOfMonth(list, month).map((photo) => photo.id)))
}

export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

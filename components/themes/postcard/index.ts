// ธีม "โปสการ์ด": ภาพประจำวันเป็นโปสการ์ดติดตราไปรษณีย์ ต้นแบบคือ docs/design/a.html
import '../../theme-base.css'
import './postcard.css'
import { coversOfMonth, MONTHS, yearCoverPhoto } from '@/lib/covers'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { ViewPhoto } from '@/lib/themes'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const fonts = ['400 16px "IBM Plex Sans Thai"', '600 16px "IBM Plex Sans Thai"', '400 16px Chonburi']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => coversOfMonth(places, month).map((photo) => photo.id))
}

export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

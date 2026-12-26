// ธีม "มินิมอล": ภาพหนึ่งใบกับเส้นบาง ต้นแบบคือ docs/design/minimal.html
import '../../theme-base.css'
import './minimal.css'
import { MONTHS } from '@/lib/covers'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { ViewPhoto } from '@/lib/themes'
import { slitPhotos } from './slits'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const fonts = ['400 16px "IBM Plex Sans Thai"', '600 16px "IBM Plex Sans Thai"']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => slitPhotos(year.places).map((photo) => photo.id))
}

export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => places.filter((place) => place.month === month).flatMap((place) => coverPhotoOf(place)?.id ?? []))
}

export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

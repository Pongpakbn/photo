// ธีม "นิตยสาร": หนึ่งปีเป็นหนึ่งฉบับ ต้นแบบคือ docs/design/magazine.html
import '@fontsource/noto-serif-thai/400.css'
import '../../theme-base.css'
import './magazine.css'
import { MONTHS, yearCoverPhoto } from '@/lib/covers'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'
export { coverFirst as viewOrder } from './layout'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const fonts = ['400 16px "IBM Plex Sans Thai"', '600 16px "IBM Plex Sans Thai"', '400 16px Chonburi', '400 16px "Noto Serif Thai"']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

// สารบัญมีภาพเล็กทุกที่ รวมที่ซ่อนอยู่หลัง "ดูทั้งหมด"
export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => places.filter((place) => place.month === month).flatMap((place) => coverPhotoOf(place)?.id ?? []))
}

// ธีม "สแครปบุ๊ก": สมุดห่วงกางบนโต๊ะ ต้นแบบคือ docs/design/scrapbook.html
import '@fontsource/anuphan/400.css'
import '@fontsource/anuphan/600.css'
import '../../theme-base.css'
import './scrapbook.css'
import { MONTHS, yearCoverPhoto } from '@/lib/covers'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import type { ViewPhoto } from '@/lib/themes'

export { default as Home } from './Home'
export { default as Place } from './Place'
export { default as Year } from './Year'

export const placeImages = 'thumbs'
export const hasTimePair = true
export const fonts = ['400 16px Anuphan', '600 16px Anuphan', '400 16px Chonburi']

export function homeThumbIds(years: YearSummary[]): string[] {
  return years.flatMap((year) => yearCoverPhoto(year.places)?.id ?? [])
}

// หน้าปีมีภาพเล็กหน้าชื่อทุกที่ รวมที่ซ่อนอยู่หลัง "ดูทั้งหมด"
export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  return MONTHS.flatMap((month) => places.filter((place) => place.month === month).flatMap((place) => coverPhotoOf(place)?.id ?? []))
}

export function viewOrder(photos: ViewPhoto[]): ViewPhoto[] {
  return photos
}

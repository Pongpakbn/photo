import { createContext, useContext } from 'react'
import Cover from '@/components/Cover'
import type { PlaceWithPhotos } from '@/lib/store'
import { coverDate } from '@/lib/thai-date'
import type { PhotoUrls } from '@/lib/use-photo-urls'

// กองแสดงไม่เกินเท่านี้ เล่มที่เกินไม่มี layoutId จึงจางเข้าในแถวแทนการบิน
export const STACK_LIMIT = 4

const SPRING = { type: 'spring', stiffness: 260, damping: 28 } as const
const STAGGER_SECONDS = 0.06

// ใช้ค่าเดียวกันทั้งตอนอยู่ในกองและในแถว ตัวที่เพิ่ง mount เป็นตัวกำหนดจังหวะการบิน
export function flightProps(place: PlaceWithPhotos, index: number) {
  const transition = { ...SPRING, delay: index * STAGGER_SECONDS }
  return {
    layoutId: index < STACK_LIMIT ? `cover-${place.id}` : undefined,
    transition: { layout: transition, rotate: transition },
  }
}

// URL รูปย่อโหลดครั้งเดียวที่ YearView ปกที่ย้ายจากกองไปแถวจะได้ไม่กะพริบ
export const ThumbUrlsContext = createContext<PhotoUrls>({})

export function coverPhotoOf(place: PlaceWithPhotos) {
  return place.photos.find((photo) => photo.id === place.coverPhotoId) ?? place.photos[0]
}

export function PlaceCover({ place }: { place: PlaceWithPhotos }) {
  const urls = useContext(ThumbUrlsContext)
  const coverPhoto = coverPhotoOf(place)
  return (
    <Cover
      name={place.name}
      date={coverDate(place.photos.map((photo) => photo.takenAt), place.year, place.month)}
      color={place.color}
      photoUrl={coverPhoto && urls[coverPhoto.id]}
    />
  )
}

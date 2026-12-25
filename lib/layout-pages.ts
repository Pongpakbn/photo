// จัดรูปลงหน้าอ่านเล่ม ทุกรูปปรากฏหนึ่งครั้ง
// สองหน้าแรกคือรูปปก กับหน้าชื่อเรื่องที่มีรูปเล็กหนึ่งรูป หน้าต่อไปจัดกลุ่มไม่เกิน 4 รูปต่อหน้า
import { shortDate } from './thai-date'
import type { Photo } from './types'

export const MAX_PHOTOS_PER_PAGE = 4

type LayoutPhoto = Pick<Photo, 'id' | 'width' | 'height' | 'takenAt'>

export type PagePhoto<T> = { photo: T; dayLabel?: string }

export type Page<T> =
  | { kind: 'cover'; photo?: PagePhoto<T> }
  | { kind: 'intro'; photo?: PagePhoto<T> }
  | { kind: 'photos'; photos: PagePhoto<T>[] } // 1 ถึง 4 รูปต่อหน้า

// ติดวันที่ให้รูปแรกของแต่ละวัน
function withDayLabels<T extends LayoutPhoto>(photos: T[]): PagePhoto<T>[] {
  let previousDay: string | undefined
  return photos.map((photo) => {
    const day = photo.takenAt?.slice(0, 10)
    const isNewDay = day !== undefined && day !== previousDay
    previousDay = day ?? previousDay
    return { photo, dayLabel: isNewDay ? shortDate(photo.takenAt!) : undefined }
  })
}

function layoutRest<T extends LayoutPhoto>(items: PagePhoto<T>[]): Page<T>[] {
  const pages: Page<T>[] = []
  for (let index = 0; index < items.length; index += MAX_PHOTOS_PER_PAGE) {
    pages.push({ kind: 'photos', photos: items.slice(index, index + MAX_PHOTOS_PER_PAGE) })
  }
  return pages
}

export function layoutPages<T extends LayoutPhoto>(photos: T[], coverPhotoId?: string): Page<T>[] {
  const cover = photos.find((photo) => photo.id === coverPhotoId) ?? photos[0]
  const [small, ...rest] = photos.filter((photo) => photo !== cover)

  return [
    { kind: 'cover', photo: cover && { photo: cover } },
    { kind: 'intro', photo: small && { photo: small } },
    ...layoutRest(withDayLabels(rest)),
  ]
}

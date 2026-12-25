// จัดรูปลงหน้าอ่านเล่ม ทุกรูปปรากฏหนึ่งครั้ง
// สองหน้าแรกคือรูปปก กับหน้าชื่อเรื่องที่มีรูปเล็กหนึ่งรูป หน้าต่อไปเรียงตามลำดับรูป
import { shortDate } from './thai-date'
import type { Photo } from './types'

type LayoutPhoto = Pick<Photo, 'id' | 'width' | 'height' | 'takenAt'>

export type PagePhoto<T> = { photo: T; dayLabel?: string }

export type Page<T> =
  | { kind: 'cover'; photo?: PagePhoto<T> }
  | { kind: 'intro'; photo?: PagePhoto<T> }
  | { kind: 'full'; photo: PagePhoto<T> } // แนวตั้ง
  | { kind: 'pair'; photos: [PagePhoto<T>, PagePhoto<T>] } // แนวนอนสองรูปติดกัน
  | { kind: 'single'; photo: PagePhoto<T> } // แนวนอนเดี่ยว

// รูปจัตุรัสนับเป็นแนวนอน จะได้ไม่ถูกตัดตอนขยายเต็มหน้า
function isPortrait(photo: LayoutPhoto): boolean {
  return photo.height > photo.width
}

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
  let index = 0
  while (index < items.length) {
    const current = items[index]
    const next = items[index + 1]
    if (isPortrait(current.photo)) {
      pages.push({ kind: 'full', photo: current })
      index += 1
    } else if (next && !isPortrait(next.photo)) {
      pages.push({ kind: 'pair', photos: [current, next] })
      index += 2
    } else {
      pages.push({ kind: 'single', photo: current })
      index += 1
    }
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

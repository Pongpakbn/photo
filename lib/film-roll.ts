// รูปบนฟิล์มที่โผล่ออกจากกลักของปี (หน้าแรกของธีมม้วนฟิล์ม)
import { yearCoverPhoto } from './covers'
import { pickEvenly } from './slideshow'
import { coverPhotoOf } from './sort'
import type { PlaceWithPhotos } from './store'

export const ROLL_LIMIT = 6

// ใบแรกคือปกปี ต่อด้วยปกของที่อื่นตามเดือน ที่น้อยก็เติมด้วยรูปอื่นของปีนั้น
export function rollPhotos(places: PlaceWithPhotos[]) {
  const first = yearCoverPhoto(places)
  if (!first) return []
  const byMonth = [...places].sort((a, b) => a.month - b.month)
  const covers = byMonth.flatMap((place) => coverPhotoOf(place) ?? []).filter((photo) => photo.id !== first.id)
  const roll = [first, ...pickEvenly(covers, ROLL_LIMIT - 1)]
  if (roll.length === ROLL_LIMIT) return roll
  const taken = new Set(roll.map((photo) => photo.id))
  const others = byMonth.flatMap((place) => place.photos).filter((photo) => !taken.has(photo.id))
  return [...roll, ...pickEvenly(others, ROLL_LIMIT - roll.length)]
}

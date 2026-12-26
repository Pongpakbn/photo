// "เวลาซ้อน": จับคู่รูปวันนี้กับรูปต่างปีที่ถ่ายเวลาใกล้กัน เป็น pure function
import type { PlaceWithPhotos } from './store'
import { clockTime } from './thai-date'
import type { Photo } from './types'

export type TimePairMatch = { place: PlaceWithPhotos; photo: PlaceWithPhotos['photos'][number]; minutes: number } // minutes คือเวลาที่ห่างกันบนนาฬิกา

const MAX_GAP_MINUTES = 60
const POOL_SIZE = 16
const DAY_MINUTES = 24 * 60

// นาทีนับจากเที่ยงคืน ไม่มีวันถ่าย หรือเป็น 12:00:00 ที่แอปเติมให้ ถือว่าไม่รู้เวลา
function minuteOfDay(takenAt: string | undefined): number | undefined {
  const time = takenAt && clockTime(takenAt)
  return time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : undefined
}

// รูปขวาต้องต่างปี ต่างสถานที่ และเวลาห่างไม่เกิน 60 นาที (วนข้ามเที่ยงคืน)
// จาก 16 ใบที่เวลาใกล้สุด เลือกใบที่เปิดดูน้อยที่สุด เท่ากันเลือกใบที่เวลาใกล้กว่า
// keptId คือใบที่กำลังแสดงอยู่ ยังจับคู่ได้ก็ใช้ใบเดิม
export function pickPair(
  left: Photo,
  years: { places: PlaceWithPhotos[] }[],
  viewCounts: ReadonlyMap<string, number>,
  keptId?: string,
): TimePairMatch | undefined {
  const from = minuteOfDay(left.takenAt)
  if (from === undefined) return
  const leftYear = left.takenAt!.slice(0, 4)
  const matches: TimePairMatch[] = []
  for (const { places } of years) {
    for (const place of places) {
      if (place.id === left.placeId) continue
      for (const photo of place.photos) {
        const to = minuteOfDay(photo.takenAt)
        if (to === undefined || photo.takenAt!.slice(0, 4) === leftYear) continue
        const apart = Math.abs(from - to)
        const minutes = Math.min(apart, DAY_MINUTES - apart)
        if (minutes <= MAX_GAP_MINUTES) matches.push({ place, photo, minutes })
      }
    }
  }
  const kept = matches.find((match) => match.photo.id === keptId)
  if (kept) return kept
  const views = (match: TimePairMatch) => viewCounts.get(match.photo.id) ?? 0
  // เวลาเท่ากันเรียงตาม id ผลจึงไม่ขึ้นกับลำดับที่ส่งข้อมูลมา
  const nearest = matches.sort((a, b) => a.minutes - b.minutes || a.photo.id.localeCompare(b.photo.id)).slice(0, POOL_SIZE)
  return nearest.sort((a, b) => views(a) - views(b))[0] // sort คงลำดับเดิม ยอดเท่ากันใบที่ใกล้กว่าจึงอยู่หน้า
}

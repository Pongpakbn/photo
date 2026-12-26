// ข้อความและลิงก์ของ "วันนี้ในสมุด" กับ "เวลาซ้อน" ที่ทุกธีมใช้ตรงกัน
import { clockTime, longDate, MONTH_ABBRS } from './thai-date'
import type { MemoryPhoto, PairPhoto } from './themes'

export const photoHref = (place: { year: number; id: string }, photoId: string) => `/${place.year}/${place.id}?photo=${photoId}`

// ไม่มีวันถ่ายใช้เดือนปีของสถานที่
export function photoDate(photo: { takenAt?: string }, place: { year: number; month: number }): string {
  return photo.takenAt ? longDate(photo.takenAt) : `${MONTH_ABBRS[place.month - 1]} ${place.year}`
}

export const memoryName = ({ label, place, photo }: Pick<MemoryPhoto, 'label' | 'place' | 'photo'>) =>
  `${label} ${place.name} ${photoDate(photo, place)} เปิดรูป`

export const pairGapText = (minutes: number) => (minutes ? `เวลาต่างกัน ${minutes} นาที` : 'ถ่ายเวลาเดียวกัน')

// สองฝั่งของคู่เวลา ซ้ายคือรูปของวันนี้ ขวาคือปีอื่น จับคู่ได้แปลว่ามีวันและเวลาถ่ายทั้งสองใบ
export function pairSides(left: MemoryPhoto, right: PairPhoto) {
  return [left, right].map((side) => {
    const takenAt = side.photo.takenAt!
    const date = longDate(takenAt)
    const time = `${clockTime(takenAt)} น.`
    return {
      place: side.place,
      photo: side.photo,
      url: side.url,
      date,
      time,
      href: photoHref(side.place, side.photo.id),
      label: `เปิดรูป ${side.place.name} ${date} ${time}`,
    }
  })
}

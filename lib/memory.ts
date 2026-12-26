// "วันนี้ในสมุด": เลือกรูปเก่าหนึ่งใบของวันนี้ เป็น pure function
// วันเวลาอ่านจากข้อความตรงๆ ใช้ Date.UTC นับจำนวนวันเท่านั้น ผลจึงไม่เลื่อนตาม timezone
import type { PlaceWithPhotos } from './store'

export type Memory = { place: PlaceWithPhotos; photo: PlaceWithPhotos['photos'][number]; label: string }

const NEARBY_DAYS = 3
const MIN_AGE_DAYS = 30

// วันที่ตามเวลาเครื่อง (toISOString เป็น UTC ช่วงเช้าในไทยจะได้เมื่อวาน)
export function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function dayNumber(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86_400_000
}

const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

// วันครบรอบที่ใกล้วันนี้ที่สุด มองทั้งปีก่อน ปีนี้ และปีหน้า ช่วงปลายปีต่อกับต้นปีได้
function nearestAnniversary(taken: string, today: string): { yearsAgo: number; days: number } | undefined {
  const takenYear = Number(taken.slice(0, 4))
  const todayYear = Number(today.slice(0, 4))
  let nearest: { yearsAgo: number; days: number } | undefined
  for (const year of [todayYear - 1, todayYear, todayYear + 1]) {
    if (year <= takenYear) continue // ต้องผ่านมาอย่างน้อยหนึ่งรอบ รูปเมื่อไม่กี่วันก่อนไม่นับ
    const monthDay = taken.slice(5, 10)
    const inYear = monthDay === '02-29' && !isLeapYear(year) ? '02-28' : monthDay
    const days = Math.abs(dayNumber(today) - dayNumber(`${year}-${inYear}`))
    if (!nearest || days < nearest.days) nearest = { yearsAgo: year - takenYear, days }
  }
  return nearest
}

// FNV-1a แล้วเกลี่ยบิตแบบ MurmurHash3 ค่าของแต่ละรูปขึ้นกับวันที่และ id เท่านั้น
function rankOfDay(today: string, photoId: string): number {
  let hash = 0x811c9dc5
  for (const char of `${today} ${photoId}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193)
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
  return (hash ^ (hash >>> 16)) >>> 0
}

const ago = (years: number) => (years === 1 ? 'เมื่อปีก่อน' : `เมื่อ ${years} ปีก่อน`)

// today เป็น "YYYY-MM-DD" ตามเวลาเครื่อง ลำดับ: ตรงวัน > ห่างไม่เกิน 3 วัน > รูปเก่า ไม่มีเลยคืน undefined
export function pickMemory(years: { places: PlaceWithPhotos[] }[], today: string): Memory | undefined {
  const sameDay: Memory[] = []
  const nearby: Memory[] = []
  const older: Memory[] = []
  const thisMonth = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7))

  for (const { places } of years) {
    for (const place of places) {
      const fromBook = `เปิดเจอจากเล่ม ${place.year}`
      for (const photo of place.photos) {
        if (!photo.takenAt) {
          if (place.year * 12 + place.month < thisMonth) older.push({ place, photo, label: fromBook })
          continue
        }
        const taken = photo.takenAt.slice(0, 10)
        const anniversary = nearestAnniversary(taken, today)
        if (anniversary?.days === 0) sameDay.push({ place, photo, label: `วันนี้${ago(anniversary.yearsAgo)}` })
        else if (anniversary && anniversary.days <= NEARBY_DAYS) nearby.push({ place, photo, label: `ช่วงนี้${ago(anniversary.yearsAgo)}` })
        else if (dayNumber(today) - dayNumber(taken) > MIN_AGE_DAYS) older.push({ place, photo, label: fromBook })
      }
    }
  }

  const candidates = [sameDay, nearby, older].find((tier) => tier.length > 0)
  // ใบที่ค่าของวันนี้ต่ำสุด: คงที่ทั้งวันไม่ว่าส่งข้อมูลเรียงมาอย่างไร และเพิ่มรูปใหม่แทบไม่ทำให้ใบเดิมเปลี่ยน
  return candidates?.reduce((best, next) => (rankOfDay(today, next.photo.id) < rankOfDay(today, best.photo.id) ? next : best))
}

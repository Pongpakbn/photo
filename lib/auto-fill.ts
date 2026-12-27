// ค่าในฟอร์มสถานที่ที่แอปเติมให้จากรูป ค่าที่เจ้าของพิมพ์หรือเลือกเอง รวมถึงที่ลบจนว่าง ชนะเสมอ
import { citiesOfPhotos, type City } from './cities'
import { formatLatLng } from './location'
import { earliestTakenAt } from './sort'
import type { LatLng } from './types'

export type YearMonth = { year: number; month: number }
// เดือนและปีมาจากไหน today คือยังไม่รู้เดือนจริง
export type DateSource = 'saved' | 'slot' | 'photo' | 'picked' | 'today'

type AutoFillPhoto = { id: string; takenAt?: string; location?: LatLng; blobs?: unknown } // blobs มีเฉพาะรูปที่เพิ่งเพิ่ม

export type AutoFillInput = {
  saved?: YearMonth & { name: string; pin?: LatLng } // สถานที่เดิมเมื่อแก้ไข
  queryYear?: number
  queryMonth?: number // เข้ามาจากช่องของเดือน
  typedName?: string // undefined = ยังไม่ได้แตะ
  typedPin?: string
  pickedDate?: YearMonth
  photos: AutoFillPhoto[] // เรียงตามที่แสดง
  coverPhotoId?: string
  cities?: City[] // ยังโหลดไม่เสร็จหรือไม่ต้องใช้
  today: Date
}

export function autoFill({ saved, queryYear, queryMonth, typedName, typedPin, pickedDate, photos, coverPhotoId, cities, today }: AutoFillInput) {
  const cover = photos.find((photo) => photo.id === coverPhotoId) ?? photos[0]
  const coverFirst = cover ? [cover, ...photos.filter((photo) => photo !== cover)] : photos

  // ชื่อ: เดาเฉพาะสถานที่ใหม่ ชื่อของสถานที่เดิมเป็นของเจ้าของ
  const found = !saved && cities ? citiesOfPhotos(cities, coverFirst) : []
  const name = typedName ?? saved?.name ?? found[0]?.name ?? ''
  const isNameFilled = typedName === undefined && !saved && found.length > 0
  const otherCities = found.filter((city) => city.name !== name.trim())

  // เดือนและปี: ของเดิมหรือของช่องที่กดมาก่อน ไม่มีจึงใช้วันถ่ายที่เก่าที่สุด
  const earliest = earliestTakenAt(photos)
  const photoDate = earliest ? { year: Number(earliest.slice(0, 4)), month: Number(earliest.slice(5, 7)) } : undefined
  const slotDate = queryMonth ? { year: queryYear ?? today.getFullYear(), month: queryMonth } : undefined
  const fixedDate = saved ? { year: saved.year, month: saved.month } : slotDate
  const date = pickedDate ?? fixedDate ?? photoDate ?? { year: queryYear ?? today.getFullYear(), month: today.getMonth() + 1 }
  const dateSource: DateSource = pickedDate ? 'picked' : saved ? 'saved' : slotDate ? 'slot' : photoDate ? 'photo' : 'today'
  // ไม่มีรูปใบไหนถ่ายในเดือนที่เลือก: คงเดือนไว้ แล้วให้กดใช้เดือนจากรูปได้ ทริปคร่อมสองเดือนจึงไม่ถูกเตือน
  // สถานที่เดิมไม่เตือน เพราะเจ้าของเลือกไว้แล้ว
  const prefix = `${date.year}-${String(date.month).padStart(2, '0')}-`
  const otherDate = !saved && photoDate && !photos.some((photo) => photo.takenAt?.startsWith(prefix)) ? photoDate : undefined

  // หมุด: เติมเมื่อช่องว่าง ตอนแก้ไขใช้เฉพาะรูปที่เพิ่งเพิ่ม หมุดที่เคยลบไว้จะได้ไม่กลับมาเอง
  const pinPhotos = saved ? coverFirst.filter((photo) => photo.blobs) : coverFirst
  const cityPin = (found.find((city) => city.name === name.trim()) ?? found[0])?.location
  const autoPin = saved?.pin ? undefined : (cityPin ?? pinPhotos.find((photo) => photo.location)?.location)
  const pinText = typedPin ?? (saved?.pin ? formatLatLng(saved.pin) : autoPin ? formatLatLng(autoPin) : '')
  const isPinFilled = typedPin === undefined && autoPin !== undefined

  return { name, isNameFilled, otherCities, date, dateSource, otherDate, pinText, isPinFilled }
}

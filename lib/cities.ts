// เดาชื่อเมืองจากพิกัดด้วยรายชื่อเมืองที่เก็บในแอป (public/cities.json) พิกัดไม่ออกจากเครื่อง
import type { LatLng } from './types'

export type City = [name: string, lat: number, lng: number, population: number]

export type CityInPhotos = { name: string; count: number; location: LatLng } // location ของรูปแรกในเมืองนั้น

export const MAX_CITY_GAP_KM = 40 // ไกลจากขอบเมืองเกินนี้ถือว่าไม่เจอ ปล่อยชื่อว่าง

const MAX_RADIUS_KM = 30

export function distanceKm(a: LatLng, b: LatLng): number {
  const toRadians = Math.PI / 180
  const haversine =
    Math.sin(((b.lat - a.lat) * toRadians) / 2) ** 2 +
    Math.cos(a.lat * toRadians) * Math.cos(b.lat * toRadians) * Math.sin(((b.lng - a.lng) * toRadians) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, haversine))) // ปัดเศษอาจเกิน 1 แล้วได้ NaN
}

// เมืองใหญ่กินพื้นที่กว้าง ไม่อย่างนั้นรูปชานโตเกียวจะได้ชื่อย่านข้างๆ แทน โตเกียวราว 29 กม. เมืองหมื่นคนไม่ถึง 1 กม.
const radiusKm = (population: number) => Math.min(MAX_RADIUS_KM, Math.sqrt(population) / 130)

export function nearestCity(cities: City[], point: LatLng): string | undefined {
  const maxLatGap = (MAX_CITY_GAP_KM + MAX_RADIUS_KM) / 111 // 1 องศาละติจูดราว 111 กม.
  let best: string | undefined
  let bestGap = MAX_CITY_GAP_KM
  for (const [name, lat, lng, population] of cities) {
    if (Math.abs(lat - point.lat) > maxLatGap) continue // ตัดเมืองไกลก่อนคำนวณจริง
    const gap = distanceKm(point, { lat, lng }) - radiusKm(population)
    if (gap > bestGap) continue
    best = name
    bestGap = gap
  }
  return best
}

// ฟอร์มคำนวณใหม่ทุกครั้งที่พิมพ์ จำผลต่อพิกัดไว้ รูปหลายร้อยใบจะได้ไม่หน่วง
const nearestCache = new WeakMap<City[], WeakMap<LatLng, string | undefined>>()

function cachedNearestCity(cities: City[], point: LatLng): string | undefined {
  let byPoint = nearestCache.get(cities)
  if (!byPoint) nearestCache.set(cities, (byPoint = new WeakMap()))
  if (!byPoint.has(point)) byPoint.set(point, nearestCity(cities, point))
  return byPoint.get(point)
}

// เมืองที่พบในรูป มากสุดก่อน จำนวนเท่ากันเรียงตามรูปที่ส่งมาก่อน (ฟอร์มส่งรูปปกมาเป็นใบแรก)
export function citiesOfPhotos(cities: City[], photos: { location?: LatLng }[]): CityInPhotos[] {
  const found = new Map<string, CityInPhotos>()
  for (const { location } of photos) {
    const name = location && cachedNearestCity(cities, location)
    if (!name) continue
    const city = found.get(name)
    if (city) city.count++
    else found.set(name, { name, count: 1, location: location! })
  }
  return [...found.values()].sort((a, b) => b.count - a.count)
}

let loading: Promise<City[]> | undefined

// โหลดครั้งเดียวเมื่อมีรูปที่มีพิกัด คำขอนี้ไม่มีข้อมูลของรูป Service Worker เก็บไฟล์ไว้ใช้ตอนไม่มีเน็ต
export function loadCities(): Promise<City[]> {
  loading ??= fetch('/cities.json')
    .then((response) => {
      if (!response.ok) throw new Error('โหลดรายชื่อเมืองไม่สำเร็จ')
      return response.json() as Promise<City[]>
    })
    .catch((error) => {
      loading = undefined // ลองใหม่ได้ครั้งหน้า
      throw error
    })
  return loading
}

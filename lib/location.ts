// ตรวจและแปลงพิกัด ใช้ร่วมกันทั้งตอนอ่าน EXIF, นำเข้าไฟล์สำรอง และช่องหมุดสถานที่
import type { LatLng } from './types'

export function isLatLngInRange(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}

const round = (value: number) => Math.round(value * 1e5) / 1e5 // 5 ตำแหน่ง ละเอียดราว 1 เมตร

// 0,0 คือค่าที่กล้องใส่ไว้ตอนยังจับตำแหน่งไม่ได้ ถือว่าไม่มี
export function toLatLng(lat: unknown, lng: unknown): LatLng | undefined {
  if (!isLatLngInRange(lat, lng)) return undefined
  const point = { lat: round(lat as number), lng: round(lng as number) }
  return point.lat === 0 && point.lng === 0 ? undefined : point
}

function readPair(text: string): [number, number] | undefined {
  const match = text.match(/^\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*$/)
  return match ? [Number(match[1]), Number(match[2])] : undefined
}

// ข้อความที่คัดลอกจากแอปแผนที่ เช่น "35.5011, 138.7675"
export function parseLatLng(text: string): LatLng | undefined {
  const pair = readPair(text)
  return pair && toLatLng(...pair)
}

// อยู่ในช่วงแต่ถูกทิ้งเพราะเป็น 0,0 (หรือปัดแล้วเป็น 0,0) ใช้บอกผู้ใช้ให้ตรงสาเหตุ
export function isZeroLatLng(text: string): boolean {
  const pair = readPair(text)
  return pair !== undefined && isLatLngInRange(...pair) && !toLatLng(...pair)
}

export const formatLatLng = ({ lat, lng }: LatLng) => `${lat}, ${lng}`

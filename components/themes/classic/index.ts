// ธีม "เล่มเดิม": กองหนังสือเล่มเล็กและเล่มปกผ้า
export { default as Home } from './Home'

export const homeThumbIds = () => [] // ปกปีไม่ใช้รูป
export const placeImages = 'full'
export const fonts: string[] = [] // ฟอนต์ของเล่มเดิมโหลดจาก layout อยู่แล้ว
export const hasTimePair = false
export { default as Place, viewOrder } from './Place'
export { default as Year, yearThumbIds } from './Year'

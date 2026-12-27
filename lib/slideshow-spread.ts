// ของที่ฉากฉายรูปหลายธีมใช้ร่วมกัน: จังหวะพื้นฐาน และภาพรวมตอนจบ เป็น pure function
import type { Slide } from './slideshow'
import { countLetters } from './thai-date'

export const SPREAD_LIMIT = 24 // แผ่ทีละใบได้ไม่เกินเท่านี้ เกินแล้วหลายที่แผ่เป็นกอง ที่เดียวเลือกกระจาย
export const PILE_TOP = 3 // ใบต่อกองในภาพรวมแบบกอง
export const SPREAD_MOVE = 1.2 // วินาทีที่แต่ละช่องใช้บินเข้าที่
export const END_READY = 1.5 // ข้อความตอนจบขึ้นครบหลังเข้าช่วงจบเท่านี้ (ดู showEnd)
export const STAGGER = 0.03 // ช่องถัดไปเริ่มช้ากว่ากันเท่านี้

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export function ease(x: number): number {
  const t = clamp(x)
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

// ข้อความยาวได้เวลาอ่านเพิ่ม ไม่เกิน most วินาที
export const readTime = (text: string | undefined, most: number) => (text ? Math.min(most, countLetters(text) * 0.025) : 0)

// องศาพลิกหลังรูปให้อ่านโน้ตแล้วพลิกกลับก่อนหมดช่วง
const FLIP_AT = 1.6
const FLIP_TIME = 0.8
export const noteTurn = (since: number, duration: number) =>
  180 * (ease((since - FLIP_AT) / FLIP_TIME) - ease((since - (duration - FLIP_TIME - 0.3)) / FLIP_TIME))
export const noteTime = (note: string | undefined) => (note ? 3.6 + readTime(note, 6) : 0) // เวลาที่เพิ่มให้รูปที่มีโน้ต

export const ratioOf = ({ width, height }: Pick<Slide, 'width' | 'height'>) => (width > 0 && height > 0 ? width / height : 1.5)

export type View = { width: number; height: number }
export const isTall = ({ width, height }: View) => width < 1024 && height > width // มือถือหรือแท็บเล็ตแนวตั้ง ฉากจัดใหม่ให้รูปกว้างเกือบเต็มจอ
export type PrintSize = { w: number; h: number; pic: { w: number; h: number }; pad: number; band: number }

// รูปขอบขาวที่ใหญ่สุดในกรอบ most (สัดส่วนของจอ) ไม่ตัดรูป band คือแถบคำบรรยายล่าง
// isUpright คือจอตั้ง คำบรรยายอยู่เหนือวันที่ แถบจึงสูงขึ้น
export function printSize(slide: Slide, { width, height }: View, most: { w: number; h: number }, isUpright = false): PrintSize {
  const ratio = ratioOf(slide)
  const pad = Math.round(Math.max(12, height * 0.018))
  const band = Math.round(Math.max(isUpright ? 78 : 48, height * 0.072))
  const room = { w: width * most.w - pad * 2, h: height * most.h - pad - band }
  const picW = Math.min(room.w, room.h * ratio)
  const pic = { w: Math.round(picW), h: Math.round(picW / ratio) }
  // กระดาษต้องกว้างพอให้คำบรรยาย และสูงพอให้โน้ตหลังรูป รูปแคบหรือเตี้ยอยู่กลางกระดาษ
  const w = Math.round(Math.max(pic.w + pad * 2, Math.min(340, width * (isUpright ? 0.7 : 0.34))))
  const h = Math.round(Math.max(pic.h + pad + band, Math.min(height * 0.5, w * 0.62)))
  return { w, h, pic, pad, band }
}

// เลือก count ตัวกระจายตลอดรายการ คงลำดับ
export function sample<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items
  return Array.from({ length: count }, (_, at) => items[Math.round((at * (items.length - 1)) / (count - 1))])
}

// ลำดับที่ของรูปแต่ละใบ นับใหม่ทุกครั้งที่เปลี่ยนที่
export function placeNumbers(slides: Slide[]): number[] {
  let place = -1
  return slides.map((slide, index) => (index === 0 || slide.placeId !== slides[index - 1].placeId ? (place += 1) : place))
}

export type Spread = { isPiles: boolean; groups: number[][] } // ลำดับรูปในภาพรวม หนึ่งกลุ่มต่อหนึ่งช่อง

export function spreadPhotos(slides: Slide[]): Spread {
  const places = placeNumbers(slides)
  const count = (places.at(-1) ?? -1) + 1
  const photos = [...slides.keys()]
  const isPiles = slides.length > SPREAD_LIMIT && count > 1
  const groups = isPiles
    ? Array.from({ length: count }, (_, at) => sample(photos.filter((index) => places[index] === at), PILE_TOP))
    : sample(photos, SPREAD_LIMIT).map((index) => [index])
  return { isPiles, groups }
}

export type Box = { x: number; y: number; w: number; h: number } // x, y คือกลางช่อง

// วางของเป็นแถวสูงเท่ากัน อยู่กลางพื้นที่ คงลำดับ เลือกจำนวนแถวที่ของใหญ่ที่สุด ratios คือกว้างต่อสูงของแต่ละชิ้น
export function spreadBoxes(ratios: number[], area: Box, gap: number, foot = 0): Box[] {
  if (ratios.length === 0) return []
  let best: { rows: number[][]; height: number } = { rows: [], height: 0 }
  for (let count = 1; count <= ratios.length; count += 1) {
    const rows = splitEvenly(ratios, count)
    const height = Math.min(
      (area.h - gap * (rows.length - 1)) / rows.length - foot,
      ...rows.map((row) => (area.w - gap * (row.length - 1)) / row.reduce((sum, index) => sum + ratios[index], 0)),
    )
    if (height > best.height) best = { rows, height }
  }
  const { rows, height } = best
  const total = rows.length * (height + foot) + gap * (rows.length - 1)
  return rows.flatMap((row, at) => {
    const width = row.reduce((sum, index) => sum + ratios[index] * height, gap * (row.length - 1))
    let left = area.x - width / 2
    return row.map((index) => {
      const w = ratios[index] * height
      const box = { x: left + w / 2, y: area.y - total / 2 + at * (height + foot + gap) + height / 2, w, h: height }
      left += w + gap
      return box
    })
  })
}

// แบ่งตามลำดับเป็นไม่เกิน count แถว ให้แถวที่กว้างสุดแคบที่สุด
function splitEvenly(ratios: number[], count: number): number[][] {
  const pack = (most: number) => {
    const rows: number[][] = [[]]
    let used = 0
    ratios.forEach((ratio, index) => {
      if (used + ratio > most && rows.at(-1)!.length > 0) {
        rows.push([])
        used = 0
      }
      rows.at(-1)!.push(index)
      used += ratio
    })
    return rows
  }
  let low = Math.max(...ratios)
  let high = ratios.reduce((sum, ratio) => sum + ratio, 0)
  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2
    if (pack(middle).length <= count) high = middle
    else low = middle
  }
  return pack(high * (1 + 1e-9))
}

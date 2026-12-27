// ฉากฉายรูปธีมโปสการ์ด: การ์ด "สวัสดีจาก" ของแต่ละที่ รูปเลื่อนเข้าทีละใบ ใบเก่าเลื่อนไปกองข้างหลัง จบด้วยแผ่ทุกใบ
// เป็น pure function ทุกท่าคำนวณจากเวลา ขนาดเป็น px ของจอที่ส่งเข้ามา
import type { Slide } from './slideshow'
import { segmentAt, toTimeline, type Segment, type Timeline } from './slideshow-timeline'
import { jitter } from './slideshow-table'
import { countLetters } from './thai-date'

export const SPREAD_LIMIT = 24 // แผ่ทีละใบได้ไม่เกินเท่านี้ เกินแล้วหลายที่แผ่เป็นกอง ที่เดียวเลือกกระจาย
export const MOVE = 0.85 // วินาทีที่การ์ดใช้เลื่อนเข้าหรือเลื่อนไปกอง
export const LEAD = 0.5 // การ์ดใบแรกรอก่อนเลื่อนเข้า เบราว์เซอร์สะดุดตอนวาดครั้งแรกจะได้ไม่เห็นเป็นการกระตุก
export const PILE_DEPTH = 5 // ใบในกองที่ยังวาดอยู่ ใบที่ลึกกว่านี้ถูกบังหมดแล้ว
const SPREAD_MOVE = 1.2
const STAGGER = 0.03
const PILE_TOP = 3 // ใบต่อกองในภาพรวมแบบกอง
const FLIP_AT = 1.6
const FLIP_TIME = 0.8

export type PostCard = {
  kind: 'greet' | 'photo'
  slide: number // การ์ดทักทายคือรูปแรกของที่
  place: number
  segment: number
}

export type PostcardScene = {
  cards: PostCard[]
  timeline: Timeline
  endSegment: number
  spread: { isPiles: boolean; groups: number[][] } // ลำดับการ์ดในภาพรวม หนึ่งกลุ่มต่อหนึ่งช่อง
}

export type View = { width: number; height: number }
export type CardSize = { w: number; h: number; pic: { w: number; h: number }; pad: number; band: number }
export type Pose = { x: number; y: number; scale: number; rotate: number; opacity: number; turn: number } // x, y คือกลางการ์ด

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
function ease(x: number): number {
  const t = clamp(x)
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}
const readTime = (text: string | undefined, most: number) => (text ? Math.min(most, countLetters(text) * 0.025) : 0)

// เลือก count ตัวกระจายตลอดรายการ คงลำดับ
function sample<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items
  return Array.from({ length: count }, (_, at) => items[Math.round((at * (items.length - 1)) / (count - 1))])
}

export function buildPostcards(slides: Slide[]): PostcardScene {
  const cards: PostCard[] = []
  const parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[] = []
  let place = -1

  slides.forEach((slide, index) => {
    if (index === 0 || slide.placeId !== slides[index - 1].placeId) {
      place += 1
      cards.push({ kind: 'greet', slide: index, place, segment: parts.length })
      parts.push({ kind: 'title', duration: 2.6 + readTime(slide.placeStory, 2) + (index === 0 ? LEAD : 0) })
    }
    cards.push({ kind: 'photo', slide: index, place, segment: parts.length })
    // มีโน้ตคือเปิดปุ่มโน้ตอยู่ เผื่อเวลาพลิกไปอ่านแล้วพลิกกลับ
    const note = slide.note ? 3.6 + readTime(slide.note, 6) : 0
    parts.push({ kind: 'photo', slide: index, duration: 2.8 + readTime(slide.caption, 1.4) + note })
  })
  const endSegment = parts.length
  parts.push({ kind: 'end', duration: 4.6 })

  const photos = cards.flatMap((card, index) => (card.kind === 'photo' ? [index] : []))
  const isPiles = slides.length > SPREAD_LIMIT && place > 0
  const groups = isPiles
    ? Array.from({ length: place + 1 }, (_, at) => sample(photos.filter((index) => cards[index].place === at), PILE_TOP))
    : sample(photos, SPREAD_LIMIT).map((index) => [index])

  const timeline = toTimeline(parts)
  // กดข้ามไปลงตอนการ์ดเข้าที่แล้ว หยุดอยู่ก็เห็นใบนั้นเลย ภาพรวมรอช่องสุดท้ายบินถึง
  for (const segment of timeline.segments) segment.go = segment.at + (segment.kind === 'end' ? SPREAD_MOVE + STAGGER * groups.length : MOVE)
  timeline.segments[0].go += LEAD

  return { cards, timeline, endSegment, spread: { isPiles, groups } }
}

export function cardSize(card: PostCard, slide: Slide, { width, height }: View): CardSize {
  if (card.kind === 'greet') {
    const w = Math.round(Math.min(width * 0.56, height * 0.66 * 1.45))
    return { w, h: Math.round(w / 1.45), pic: { w: 0, h: 0 }, pad: 0, band: 0 }
  }
  const ratio = slide.width > 0 && slide.height > 0 ? slide.width / slide.height : 1.5
  const pad = Math.round(Math.max(12, height * 0.018))
  const band = Math.round(Math.max(48, height * 0.072))
  const most = { w: width * 0.62 - pad * 2, h: height * 0.74 - pad - band }
  const picW = Math.min(most.w, most.h * ratio)
  const pic = { w: Math.round(picW), h: Math.round(picW / ratio) }
  // การ์ดต้องกว้างพอให้คำบรรยาย และสูงพอให้โน้ตหลังการ์ด รูปแคบหรือเตี้ยอยู่กลางกระดาษ
  const w = Math.round(Math.max(pic.w + pad * 2, Math.min(340, width * 0.34)))
  const h = Math.round(Math.max(pic.h + pad + band, Math.min(height * 0.5, w * 0.62)))
  return { w, h, pic, pad, band }
}

// ช่องของภาพรวม: เลือกจำนวนคอลัมน์ที่การ์ดใหญ่ที่สุด แถวสุดท้ายอยู่กลาง
function spreadCell(count: number, at: number, largest: { w: number; h: number }, { width, height }: View) {
  const area = { w: width * 0.92, h: height * 0.7 }
  let best = { columns: 1, scale: 0 }
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns)
    const scale = Math.min((area.w / columns) * 0.9 / largest.w, (area.h / rows) * 0.88 / largest.h)
    if (scale > best.scale) best = { columns, scale }
  }
  const { columns } = best
  const rows = Math.ceil(count / columns)
  const row = Math.floor(at / columns)
  const inRow = row === rows - 1 ? count - row * columns : columns
  return {
    x: width / 2 + ((at % columns) - (inRow - 1) / 2) * (area.w / columns),
    y: height * 0.17 + (row + 0.5) * (area.h / rows),
    w: area.w / columns,
    h: area.h / rows,
    scale: Math.min(0.72, best.scale),
  }
}

// จุดของช่องที่ at ในภาพรวม ใช้วางป้ายชื่อกองด้วย
export function spreadSpot(scene: PostcardScene, slides: Slide[], at: number, view: View) {
  const sizes = scene.spread.groups.flat().map((index) => cardSize(scene.cards[index], slides[scene.cards[index].slide], view))
  const largest = { w: Math.max(...sizes.map((size) => size.w)), h: Math.max(...sizes.map((size) => size.h)) }
  return spreadCell(scene.spread.groups.length, at, largest, view)
}

// ท่าก่อนถึงภาพรวม
function deskPose(scene: PostcardScene, index: number, time: number, view: View, size: CardSize): Pose {
  const { cards, timeline } = scene
  const card = cards[index]
  const at = timeline.segments[card.segment].at + (index === 0 ? LEAD : 0)
  const rest = { x: view.width / 2, y: view.height * 0.47, scale: 1, rotate: jitter(index + 0.2) * 1.8, opacity: 1, turn: 0 }
  if (time < at) return { ...rest, opacity: 0 }

  const next = cards[index + 1]
  const retiredAt = next && next.place === card.place ? timeline.segments[next.segment].at : undefined
  if (retiredAt === undefined || time < retiredAt) {
    const enter = ease((time - at) / MOVE)
    return { ...rest, x: lerp(view.width + size.w * 0.6, rest.x, enter), rotate: lerp(9, rest.rotate, enter) }
  }
  // กองอยู่ซ้ายของจอ
  const pile = {
    x: view.width * 0.15 + jitter(index + 0.5) * view.width * 0.025,
    y: view.height * 0.47 + jitter(index + 0.8) * view.height * 0.07,
    scale: 0.46,
    rotate: jitter(index + 0.9) * 9,
  }
  const back = ease((time - retiredAt) / MOVE)
  return { x: lerp(rest.x, pile.x, back), y: lerp(rest.y, pile.y, back), scale: lerp(1, pile.scale, back), rotate: lerp(rest.rotate, pile.rotate, back), opacity: 1, turn: 0 }
}

export function poseAt(scene: PostcardScene, slides: Slide[], index: number, time: number, view: View): Pose {
  const { cards, timeline, endSegment, spread } = scene
  const card = cards[index]
  const slide = slides[card.slide]
  const size = cardSize(card, slide, view)
  const end = timeline.segments[endSegment].at

  let pose = deskPose(scene, index, Math.min(time, end), view, size)

  // ที่ใหม่เข้ามา กองของที่ก่อนเลื่อนออกทางซ้าย
  const leaving = cards.find((other) => other.place === card.place + 1)
  if (leaving) {
    const gone = ease((Math.min(time, end) - timeline.segments[leaving.segment].at) / MOVE)
    if (gone > 0) pose = { ...pose, x: lerp(pose.x, -size.w * 0.6, gone), opacity: gone < 1 ? pose.opacity : 0 }
  }

  // โน้ตมีเฉพาะตอนเปิดปุ่ม "โน้ต"
  const { at, duration } = timeline.segments[card.segment]
  if (card.kind === 'photo' && slide.note && time >= at && time < at + duration) {
    pose.turn = 180 * (ease((time - at - FLIP_AT) / FLIP_TIME) - ease((time - at - (duration - FLIP_TIME - 0.3)) / FLIP_TIME))
  }

  // ใบที่จมลึกในกองไม่ได้วาดแล้ว ตอนเรียกกลับมาเตรียมภาพรวมต้องยังมองไม่เห็น ไม่อย่างนั้นโผล่พรวดเข้ากอง
  if (time < end) return card.segment < segmentAt(timeline, time) - PILE_DEPTH ? { ...pose, opacity: 0 } : pose
  const group = spread.groups.findIndex((each) => each.includes(index))
  if (group < 0) return { ...pose, opacity: pose.opacity * (1 - clamp((time - end) / 0.5)) }
  const depth = spread.groups[group].indexOf(index)
  const spot = spreadSpot(scene, slides, group, view)
  const lean = spread.isPiles ? (depth - (spread.groups[group].length - 1) / 2) * 6 : jitter(index + 0.4) * 4
  const fly = ease((time - end - group * STAGGER) / SPREAD_MOVE)
  // ใบที่ออกจากจอไปแล้วบินกลับมาจากด้านซ้าย
  const from = pose.opacity === 0 ? { ...pose, x: -size.w * 0.6, scale: spot.scale } : pose
  return {
    x: lerp(from.x, spot.x, fly),
    y: lerp(from.y, spot.y, fly),
    scale: lerp(from.scale, spot.scale, fly),
    rotate: lerp(from.rotate, lean, fly),
    opacity: pose.opacity === 0 && fly === 0 ? 0 : 1,
    turn: 0,
  }
}

// การ์ดที่ต้องมีใน DOM: ใบในกอง ใบปัจจุบัน ใบถัดไป และใบของภาพรวมตั้งแต่ก่อนถึงหนึ่งช่วง
export function shownCards(scene: PostcardScene, time: number): number[] {
  const { cards, timeline, endSegment, spread } = scene
  const segment = segmentAt(timeline, time)
  const near = cards.flatMap((card, index) => (card.segment >= segment - PILE_DEPTH && card.segment <= segment + 1 ? [index] : []))
  if (segment < endSegment - 1) return near
  return [...new Set([...near, ...spread.groups.flat()])].sort((a, b) => a - b)
}

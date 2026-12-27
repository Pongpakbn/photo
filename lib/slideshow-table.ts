// ฉากโพลารอยด์: แบ่งรูปลงโต๊ะ จัดการ์ด เส้นเวลา กล้อง และท่าของการ์ด เป็น pure function
// สัดส่วนถอดจาก docs/design/slideshow.html ส่วน #pol จังหวะเร็วกว่าต้นแบบ ระยะมีหน่วยเป็น u ฉากแปลงเป็น px เอง
import { startsChapter, type Slide } from './slideshow'
import { segmentAt, toTimeline, type Segment, type Timeline } from './slideshow-timeline'
import { countLetters } from './thai-date'

export const TABLE_LIMIT = 8 // รูปต่อโต๊ะ

const COLUMNS = 3
const CELL = { x: 90, y: 82 }
// โต๊ะห่างกันพอที่โต๊ะก่อนหน้าจะอยู่นอกจอแล้วตอนเลิกวาด แม้จอกว้างพิเศษ (ต้นแบบ 304)
const TABLE_STEP = { x: 360, y: 46 }
const TITLE_CARD = { w: 100, h: 79 }
const NARROWEST_PIC = 50 // การ์ดของรูปแนวตั้งแคบกว่านี้ไม่ได้ คำบรรยายจะล้น
export const FILL = 0.93 // สัดส่วนของจอที่การ์ดหรือโต๊ะกินได้
const FALL = 0.42 // วินาทีที่การ์ดใช้ตกถึงโต๊ะ
export const WIDE_DRIFT = 0.96 // ภาพรวมถอยต่อช้าๆ จนเหลือเท่านี้

export type TableCard = {
  slide: number // การ์ดชื่อคือรูปแรกของโต๊ะ
  isTitle: boolean
  x: number // กลางการ์ด
  y: number
  w: number
  h: number
  pic: { w: number; h: number } // ช่องรูป สัดส่วนเดียวกับรูปจริง จึงไม่ตัดขอบ
  rot: number // องศาตอนวางนิ่ง
  seed: number
  isNewDay: boolean
  segment: number // ช่วงของการ์ดนี้ในเส้นเวลา
  wait: number // วินาทีหลังเริ่มช่วงก่อนการ์ดตกลงมา
}
export type Table = { cards: TableCard[]; box: [left: number, top: number, right: number, bottom: number] }
export type TableScene = {
  tables: Table[]
  timeline: Timeline
  shots: { table: number; card?: number }[] // ตรงกับ timeline.segments ทีละตัว
}

// เลขสุ่มคงที่ -1 ถึง 1 การ์ดใบเดิมจึงวางที่เดิมทุกครั้ง
export function jitter(seed: number): number {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}

function runsBy(indexes: number[], keyOf: (index: number) => string | undefined): number[][] {
  const runs: number[][] = []
  for (const index of indexes) {
    const run = runs.at(-1)
    if (run && keyOf(run[0]) === keyOf(index)) run.push(index)
    else runs.push([index])
  }
  return runs
}

// แบ่งรูปของที่เดียวเป็นโต๊ะ: ตัดที่วันใหม่ก่อน วันเดียวเกินโต๊ะค่อยตัดตามจำนวน ไม่เหลือโต๊ะที่มีรูปเดียว
function splitPlace(slides: Slide[], indexes: number[]): number[][] {
  if (indexes.length <= TABLE_LIMIT) return [indexes]
  const tables: number[][] = []
  for (const day of runsBy(indexes, (index) => slides[index].takenAt?.slice(0, 10))) {
    const last = tables.at(-1)
    if (last && last.length + day.length <= TABLE_LIMIT) last.push(...day)
    else for (let at = 0; at < day.length; at += TABLE_LIMIT) tables.push(day.slice(at, at + TABLE_LIMIT))
  }
  for (let at = 0; at < tables.length && tables.length > 1; at += 1) {
    if (tables[at].length > 1) continue
    const previous = tables[at - 1]
    const next = tables[at + 1]
    if (previous && previous.length < TABLE_LIMIT) previous.push(...tables.splice(at--, 1)[0])
    else if (next && next.length < TABLE_LIMIT) next.unshift(...tables.splice(at--, 1)[0])
    else if (previous) tables[at].unshift(previous.pop()!)
    else tables[at].push(next.shift()!)
  }
  return tables
}

export function splitTables(slides: Slide[]): { slides: number[]; isFirstOfPlace: boolean }[] {
  return runsBy([...slides.keys()], (index) => slides[index].placeId).flatMap((place) =>
    splitPlace(slides, place).map((table, at) => ({ slides: table, isFirstOfPlace: at === 0 })),
  )
}

export function photoSize({ width, height }: Slide) {
  const ratio = width > 0 && height > 0 ? width / height : 1.5
  const pic = ratio >= 1.2 ? { w: 92, h: 92 / ratio } : { w: 70 * ratio, h: 70 }
  return { w: Math.max(pic.w, NARROWEST_PIC) + 8, h: pic.h + 18, pic }
}

// ข้อความยาวได้เวลาอ่านเพิ่ม ไม่เกิน most วินาที
const readTime = (text: string | undefined, most: number) => (text ? Math.min(most, countLetters(text) * 0.025) : 0)

export function buildTableScene(slides: Slide[]): TableScene {
  const tables: Table[] = []
  const shots: TableScene['shots'] = []
  const parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[] = []
  function add(kind: Segment['kind'], duration: number, shot: TableScene['shots'][number], slide?: number): number {
    shots.push(shot)
    return parts.push({ kind, slide, duration }) - 1
  }

  add('intro', 1.8, { table: 0 })
  splitTables(slides).forEach((split, table, all) => {
    const items: (number | 'title')[] = split.isFirstOfPlace ? ['title', ...split.slides] : split.slides
    const rows = Math.ceil(items.length / COLUMNS)
    const cards = items.map((item, at): TableCard => {
      const isTitle = item === 'title'
      const slide = isTitle ? split.slides[0] : item
      // เรียงแบบงูเลื้อย กล้องจะได้ไม่ต้องวิ่งข้ามโต๊ะตอนขึ้นแถวใหม่ แถวสุดท้ายที่ไม่เต็มอยู่กลาง
      const row = Math.floor(at / COLUMNS)
      const place = at % COLUMNS
      let column = row % 2 ? COLUMNS - 1 - place : place
      const inRow = row === rows - 1 ? items.length - row * COLUMNS : COLUMNS
      if (inRow < COLUMNS) column += ((row % 2 ? -1 : 1) * (COLUMNS - inRow)) / 2
      const seed = table * 20 + at
      const size = isTitle ? { ...TITLE_CARD, pic: { w: 0, h: 0 } } : photoSize(slides[slide])
      const extra = !isTitle && slides[slide].note ? 3.6 : 0
      const duration = isTitle ? 2.4 + readTime(slides[slide].placeStory, 1.6) : (slides[slide].caption ? 2.2 + readTime(slides[slide].caption, 1.4) : 1.9) + extra
      const segment = add(isTitle ? 'title' : 'photo', duration, { table, card: at }, isTitle ? undefined : slide)
      // การ์ดแรกของโต๊ะใหม่รอให้กล้องเดินทางมาถึงก่อนจึงตก
      const wait = isTitle ? (table === 0 ? 0.1 : 0.75) : at === 0 ? 0.45 : 0.12
      return {
        ...size,
        slide,
        isTitle,
        segment,
        wait,
        seed,
        x: table * TABLE_STEP.x + column * CELL.x + jitter(seed) * 3,
        y: (table % 2) * TABLE_STEP.y + row * CELL.y + jitter(seed + 0.3) * 3,
        rot: jitter(seed + 0.7) * 4.5,
        isNewDay: !isTitle && slides[slide].takenAt !== undefined && startsChapter(slides, slide),
      }
    })
    add('wide', table === all.length - 1 ? 1.7 : 2.4, { table }) // โต๊ะสุดท้ายฉากจบถอยต่อเลย ไม่ต้องหยุดดูนาน
    tables.push({
      cards,
      box: [
        Math.min(...cards.map((card) => card.x - card.w / 2)),
        Math.min(...cards.map((card) => card.y - card.h / 2)),
        Math.max(...cards.map((card) => card.x + card.w / 2)),
        Math.max(...cards.map((card) => card.y + card.h / 2)),
      ],
    })
  })
  add('end', 4.2, { table: Math.max(0, tables.length - 1) }) // กล้องลอยขึ้นจากโต๊ะสุดท้าย ดู slideshow-piles.ts

  return { tables, shots, timeline: toTimeline(parts) }
}

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
function ease(x: number): number {
  const t = clamp(x)
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

// กล้อง: ความเร็วสูงสุดต่ำกว่า ease จึงใช้เวลาน้อยลงได้โดยภาพไม่กระโดดเป็นช่วงๆ
function glide(x: number): number {
  const t = clamp(x)
  return t * t * t * (t * (t * 6 - 15) + 10)
}

export type View = { width: number; height: number; unit: number } // ขนาดจอ และ px ต่อ 1 u
export type Camera = { x: number; y: number; zoom: number; rotate: number } // x, y เป็น u

export function viewOf(width: number, height: number): View {
  return { width, height, unit: Math.min((width * 0.8) / 100, (height * 0.92) / 82) }
}

function mix(a: Camera, b: Camera, k: number): Camera {
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), zoom: lerp(a.zoom, b.zoom, k), rotate: lerp(a.rotate, b.rotate, k) }
}

// ถอยให้เห็นทั้งโต๊ะ
function fit([left, top, right, bottom]: Table['box'], { width, height, unit }: View): Camera {
  const zoom = Math.min((width * FILL) / ((right - left) * unit), (height * FILL) / ((bottom - top) * unit))
  return { x: (left + right) / 2, y: (top + bottom) / 2, zoom, rotate: 0 }
}

// ท่ากล้องต้นช่วงและปลายช่วง ระหว่างช่วงกล้องเลื่อนช้าๆ จากท่าแรกไปท่าหลัง
function poses({ tables, shots, timeline }: TableScene, index: number, view: View): [Camera, Camera] {
  const { kind } = timeline.segments[index]
  const table = tables[shots[index].table]
  if (kind === 'intro') {
    const first = table.cards[0]
    const empty = { x: first.x - 40, y: first.y - 20, zoom: 0.8, rotate: 0 }
    return [empty, empty]
  }
  if (kind === 'wide' || kind === 'end') {
    const whole = fit(table.box, view)
    const drifted = { ...whole, zoom: whole.zoom * WIDE_DRIFT }
    return [kind === 'end' ? drifted : whole, drifted] // ฉากจบเริ่มจากท่านี้ ที่เหลือ endPose คิดต่อ
  }
  const card = table.cards[shots[index].card!]
  const zoom = Math.min(1, (view.height * FILL) / (card.h * view.unit))
  const pose = { x: card.x, y: card.y, zoom, rotate: -card.rot * 0.45 }
  return [
    { ...pose, x: card.x - 1.5, zoom: zoom * 0.97 },
    { ...pose, x: card.x + 1.5, zoom: zoom * 1.03 },
  ]
}

// เวลาที่กล้องใช้เดินทางจากท่าของช่วงก่อนมาช่วงนี้
function travelTime(kind: Segment['kind']): number {
  return kind === 'title' || kind === 'end' ? 1.2 : kind === 'wide' ? 1.1 : 0.72
}

export function cameraAt(scene: TableScene, time: number, view: View): Camera {
  const index = segmentAt(scene.timeline, time)
  const { kind, at, duration } = scene.timeline.segments[index]
  const [from, to] = poses(scene, index, view)
  const now = mix(from, to, clamp((time - at) / duration))
  if (index === 0) return now
  return mix(poses(scene, index - 1, view)[1], now, glide((time - at) / travelTime(kind)))
}

// โต๊ะที่ต้องวาด ไม่เกิน 2: ปัจจุบันกับถัดไป ระหว่างที่กล้องยังเดินทางข้ามโต๊ะคือโต๊ะที่เพิ่งจากมากับปัจจุบัน
export function drawnTables({ tables, shots, timeline }: TableScene, time: number): number[] {
  const index = segmentAt(timeline, time)
  const { kind, at } = timeline.segments[index]
  const { table } = shots[index]
  const previous = shots[index - 1]?.table
  if (previous !== undefined && previous !== table && time - at < travelTime(kind)) return [previous, table]
  return [table, table + 1].filter((each) => each < tables.length)
}

export type CardPose = {
  opacity: number // 0 คือยังไม่ตกลงมา
  up: number // 1 ลอยสูงสุด 0 แตะโต๊ะ
  side: 1 | -1 // ตกมาจากเอียงข้างไหน
  rotate: number
  turn: number // องศาพลิกดูโน้ต
}

export function cardPose(card: TableCard, { at, duration }: Segment, time: number, hasNote: boolean): CardPose {
  const side = jitter(card.seed + 0.9) > 0 ? 1 : -1
  const q = time - at - card.wait
  if (q <= 0) return { opacity: 0, up: 1, side, rotate: card.rot + 17 * side, turn: 0 }
  const fallen = clamp(q / FALL)
  const up = 1 - fallen * fallen
  const after = Math.max(0, q - FALL)
  const wobble = after > 0 && after < 1 ? Math.exp(-9 * after) * Math.sin(26 * after) * 1.6 * side : 0
  const since = time - at
  const turn = hasNote ? 180 * (ease((since - 1.5) / 0.9) - ease((since - duration + 1) / 0.9)) : 0
  return { opacity: clamp(q / 0.12), up, side, rotate: card.rot + up * 17 * side + wobble, turn }
}

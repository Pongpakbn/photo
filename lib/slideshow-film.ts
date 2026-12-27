// ฉากม้วนฟิล์ม: การไหลของฟิล์ม เส้นเวลา และฉากจบ เป็น pure function
// สูตรและค่าจังหวะถอดจาก docs/design/slideshow.html ส่วน #film ห้ามเปลี่ยน
// ฟิล์มไหลด้วยความเร็วฐานเดียว ช้าลงเมื่อรูปถึงกลางจอ เร็วขึ้นระหว่างรูป
// ระยะมีหน่วยเป็นเท่าของความสูงรูป เวลาจึงเท่ากันทุกขนาดจอ ph คือเฟส (วินาทีของการไหลที่ยังไม่รวมช่วงชะลอให้อ่านโน้ต)
import { pickEvenly, type Slide } from './slideshow'
import type { Segment, Timeline } from './slideshow-timeline'

export const GAP = 0.035
export const PACE = 2.15
export const EASE = 0.55
export const EDGE = 1.5
export const LEADER = 3
export const HOLD = 2.4

export const LEAD_RATIO = 1.5 // เฟรมการ์ดชื่อของสถานที่
export const TALL_LEAD_RATIO = 0.8 // แบบเดียวกันบนฟิล์มแนวตั้ง
export const TIMED_RATIO_LIMIT = 2.4 // รูปกว้างกว่านี้ยังวาดเต็มความกว้าง แต่คิดเวลาเท่านี้
export const SHEET_LIMIT = 36 // รูปในฉากจบ
export const MARGIN = 0.16 // ขอบฟิล์มบนล่างที่มีรูหนามเตย ข้างละกี่เท่าของความสูงรูป

const PH0 = -0.45 * EDGE * PACE
const END_DURATION = 4.4
const END_AFTER = 1 // รูปสุดท้ายเพิ่งพ้นกลางจอ กล้องก็เริ่มถอย
const COAST = 0.35 // วินาทีที่ฟิล์มใช้ผ่อนจนหยุดตอนจบ

export type FilmKnot = {
  kind: 'title' | 'photo'
  slide: number // การ์ดชื่อคือรูปแรกของสถานที่
  ratio: number // ยาวตามแนวฟิล์มต่อขวางฟิล์ม ฟิล์มแนวนอนคือกว้างต่อสูงของรูป แนวตั้งคือสูงต่อกว้าง
  c: number // กลางเฟรมบนฟิล์ม
  ph: number // เฟสที่เฟรมถึงกลางจอ
  hold: boolean // มีโน้ต ฟิล์มชะลอให้อ่าน
}
export type Film = {
  knots: FilmKnot[]
  timeline: Timeline // ช่วงที่ 0 คือนับถอยหลัง ช่วงที่ i+1 คือ knots[i] ช่วงสุดท้ายคือฉากจบ
}

// เส้นโค้ง 0 ถึง 1 ที่ความเร็วและความเร่งเป็น 0 ทั้งสองปลาย
export function soft(x: number): number {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (6 * t - 15) + 10)
}

export function ratioOf({ width, height }: Pick<Slide, 'width' | 'height'>): number {
  return width > 0 && height > 0 ? width / height : LEAD_RATIO
}

// ตำแหน่งบนฟิล์มที่อยู่กลางจอเมื่อเฟสเป็น ph
export function filmX({ knots }: Film, ph: number): number {
  const i = knots.findLastIndex((knot) => ph >= knot.ph)
  const from = i < 0 ? { c: knots[0].c - EDGE, ph: -EDGE * PACE } : knots[i]
  const next = i < 0 ? undefined : knots[i + 1]
  const distance = next ? next.c - from.c : EDGE
  // ระยะที่ใช้คิดเวลา ต่างจากระยะจริงเมื่อมีพาโนรามา ส่วนเกินเร่งผ่านกลางช่วงโดยความเร็วที่สองปลายไม่เปลี่ยน
  const timed = next ? (next.ph - from.ph) / PACE : EDGE
  const u = (ph - from.ph) / (timed * PACE)
  return from.c + timed * (u - (EASE * Math.sin(2 * Math.PI * u)) / (2 * Math.PI)) + (distance - timed) * soft(u)
}

export function timeOf({ knots }: Pick<Film, 'knots'>, ph: number): number {
  return knots.reduce((time, knot) => time + (knot.hold ? HOLD * soft((ph - knot.ph) / HOLD + 0.5) : 0), LEADER + ph - PH0)
}

// ผกผันของ timeOf ซึ่งเพิ่มขึ้นตลอด หาแบบแบ่งครึ่ง
export function phaseOf(film: Pick<Film, 'knots'>, time: number): number {
  let low = PH0
  let high = film.knots[film.knots.length - 1].ph + EDGE * PACE * 2
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2
    if (timeOf(film, middle) < time) low = middle
    else high = middle
  }
  return low
}

// ระหว่างนับถอยหลังฟิล์มจอดอยู่ที่จุดตั้งต้น ฉากจบผ่อนจากความเร็วเดิมจนหยุด
export function filmPosition(film: Film, time: number): number {
  const at = (moment: number) => filmX(film, phaseOf(film, Math.max(LEADER, moment)))
  const end = film.timeline.segments[film.timeline.segments.length - 1].at
  if (time <= end) return at(time)
  const speed = (at(end) - at(end - 0.02)) / 0.02
  return at(end) + speed * COAST * (1 - Math.exp((end - time) / COAST))
}

// isTall คือจอตั้งที่แคบกว่า 1024px ฟิล์มไหลจากล่างขึ้นบน รูปจึงกว้างเกือบเต็มจอ
export function buildFilm(slides: Slide[], isTall = false): Film {
  const knots: FilmKnot[] = []
  let left = 0 // ขอบซ้ายของเฟรมถัดไปบนฟิล์ม
  let timedLeft = 0 // แบบเดียวกันแต่จำกัดความกว้างพาโนรามา ใช้คิดเฟส
  let previous: { timed: number; ph: number } | undefined
  function add(kind: FilmKnot['kind'], slide: number, ratio: number, hold: boolean) {
    const counted = Math.min(ratio, TIMED_RATIO_LIMIT)
    const timed = timedLeft + counted / 2
    const ph = previous ? previous.ph + (timed - previous.timed) * PACE : 0
    knots.push({ kind, slide, ratio, hold, ph, c: left + ratio / 2 })
    previous = { timed, ph }
    left += ratio + GAP
    timedLeft += counted + GAP
  }
  slides.forEach((slide, index) => {
    if (slides[index - 1]?.placeId !== slide.placeId) add('title', index, isTall ? TALL_LEAD_RATIO : LEAD_RATIO, false)
    add('photo', index, isTall ? 1 / ratioOf(slide) : ratioOf(slide), Boolean(slide.note))
  })

  const film = { knots }
  const last = knots[knots.length - 1]
  const starts = knots.map((knot, i) => (i ? timeOf(film, (knot.ph + knots[i - 1].ph) / 2) : LEADER))
  const end = timeOf(film, last.ph + END_AFTER)
  const segments: Segment[] = [{ kind: 'intro', at: 0, go: 0, duration: LEADER }]
  knots.forEach((knot, i) => {
    const at = starts[i]
    // รูปแนวตั้งสองใบติดกันอยู่ใกล้กันกว่า 0.7 วินาทีก่อนกลางจอจะตกไปช่วงก่อน จึงกันไว้ไม่ให้ก่อนต้นช่วง
    const go = i ? Math.max(at, timeOf(film, knot.ph - 0.7)) : LEADER
    segments.push({ kind: knot.kind, slide: knot.kind === 'photo' ? knot.slide : undefined, at, go, duration: (starts[i + 1] ?? end) - at })
  })
  segments.push({ kind: 'end', at: end, go: end, duration: END_DURATION })

  return { knots, timeline: { segments, total: end + END_DURATION } }
}

// แบ่งเป็นแถวตามลำดับ ให้ความกว้างรวมของแต่ละแถวใกล้กัน
function rowsOf(ratios: number[], count: number): number[][] {
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0)
  const rows: number[][] = Array.from({ length: count }, () => [])
  let before = 0
  ratios.forEach((ratio, index) => {
    rows[Math.min(count - 1, Math.floor(((before + ratio / 2) / total) * count))].push(index)
    before += ratio
  })
  return rows.filter((row) => row.length > 0)
}

export type SheetFrame = { knot: number; x: number; w: number; name?: number } // x คือขอบซ้าย (px) name คือที่ว่างของชื่อสถานที่ใต้รูปนี้ (px)
export type SheetRow = { y: number; frames: SheetFrame[]; origin: number } // y คือกลางเส้น origin คือจุดเริ่มฟิล์มที่รูหนามเตยนับไป (px)
export type EndSheet = { rows: SheetRow[]; height: number; gap: number } // height คือความสูงรูป gap คือช่องสว่างใต้แต่ละเส้น (px)

const SHEET = { width: 0.9, top: 0.035, height: 0.8, tallest: 0.24, widest: 0.3, gap: 0.24 } // gap เว้นให้เห็นพื้นระหว่างเส้น
// ฟิล์มแนวตั้ง "สูง" คือด้านกว้างของจอ ไม่มีปุ่มอยู่ด้านนั้น ผู้เรียกหักที่ของปุ่มออกจากด้านยาวแล้ว
const TALL_SHEET: typeof SHEET = { width: 0.94, top: 0.03, height: 0.94, tallest: 0.42, widest: 0.3, gap: 0.24 }
const SMALLEST_NAMED = 0.085 // รูปเล็กกว่านี้ของจอ เลิกแยกแถวตามสถานที่
const NAME_GAP = 26 // ช่องสว่างต้องสูงพอให้เขียนชื่อสถานที่ (px)

// ฉากจบ: ฟิล์มวางเรียงกัน แถวละสถานที่ขึ้นด้วยเฟรมชื่อ ที่ที่รูปเยอะแบ่งหลายแถว
// ที่มากจนรูปเล็กเกินไป เรียงรวมกันแล้วเขียนชื่อในช่องสว่างใต้รูปแรกของแต่ละที่แทนเฟรมชื่อ รูปสุดท้ายอยู่ท้ายแถวล่างสุดเสมอ กล้องถอยออกจากใบนั้น
export function endSheet({ knots }: Pick<Film, 'knots'>, width: number, height: number, isTall = false): EndSheet {
  const area = isTall ? TALL_SHEET : SHEET
  const photos = [...knots.keys()].filter((at) => knots[at].kind === 'photo')
  const picks = pickEvenly(photos, SHEET_LIMIT)
  picks[picks.length - 1] = photos[photos.length - 1]
  const picked = new Set(picks)

  const places: number[][] = []
  knots.forEach((knot, at) => {
    if (knot.kind === 'title') places.push([at])
    else if (picked.has(at)) places[places.length - 1].push(at)
  })
  const named = arrange(knots, places.filter((place) => place.length > 1), width, height, area)
  if (named.height >= height * SMALLEST_NAMED) return named

  const firsts = new Set(places.map((place) => place[1])) // [0] คือการ์ดชื่อ
  const sheet = arrange(knots, [picks], width, height, area, NAME_GAP)
  for (const { frames } of sheet.rows) {
    let right = width * (1 - (1 - area.width) / 2)
    for (const frame of [...frames].reverse()) {
      if (!firsts.has(frame.knot)) continue
      frame.name = Math.max(0, right - frame.x)
      right = frame.x - NAME_GAP / 3
    }
  }
  return sheet
}

// under คือความสูงขั้นต่ำของช่องใต้ทุกเส้นรวมเส้นล่างสุด ถ้ามีอะไรเขียนอยู่ในช่อง
function arrange(knots: FilmKnot[], groups: number[][], width: number, height: number, area: typeof SHEET, under = 0): EndSheet {
  const widthOf = (row: number[]) => row.reduce((sum, at) => sum + knots[at].ratio + GAP, -GAP)
  const longest = Math.max(...groups.map(widthOf))
  let best: { rows: number[][]; size: number } = { rows: [], size: 0 }
  for (let pieces = 1; pieces <= SHEET_LIMIT; pieces += 1) {
    const limit = longest / pieces
    const rows = groups.flatMap((group) => rowsOf(group.map((at) => knots[at].ratio), Math.ceil(widthOf(group) / limit - 1e-6)).map((row) => row.map((at) => group[at])))
    const size = Math.min(
      height * area.tallest,
      width * area.widest, // จอตั้งสูงมาก รูปฉากจบต้องเล็กกว่าตอนไหลเสมอ ไม่งั้นไม่มีระยะให้กล้องถอย
      (width * area.width) / Math.max(...rows.map(widthOf)),
      (height * area.height) / (rows.length * (1 + MARGIN * 2 + area.gap) - (under ? 0 : area.gap)),
      (height * area.height - rows.length * under) / (rows.length * (1 + MARGIN * 2)),
    )
    if (size > best.size) best = { rows, size }
  }

  const { rows, size } = best
  const left = (width - Math.max(...rows.map(widthOf)) * size) / 2 // ชิดซ้ายเสมอกัน เฟรมชื่อจึงเรียงเป็นคอลัมน์
  const gap = Math.max(size * area.gap, under)
  const step = size * (1 + MARGIN * 2) + gap
  const first = height * (area.top + area.height / 2) - (step * (rows.length - 1) + (under && gap)) / 2
  return {
    height: size,
    gap,
    rows: rows.map((row, index) => {
      let x = left
      const frames = row.map((knot) => {
        const frame: SheetFrame = { knot, x, w: knots[knot].ratio * size }
        x += frame.w + GAP * size
        return frame
      })
      const { c, ratio } = knots[row[row.length - 1]]
      const tail = frames[frames.length - 1]
      return { y: first + step * index, frames, origin: tail.x - (c - ratio / 2) * size }
    }),
  }
}

export type PullBack = {
  k: number // 0 ยังอยู่ชิดฟิล์ม 1 เห็นทั้งโต๊ะ
  zoom: number // ขยายฉากจบเท่านี้ รอบจุด x, y
  x: number
  y: number
  slide: number // ฟิล์มเส้นล่างสุดยังไหลอยู่อีกเท่านี้ (px ของฉากจบ)
}

// กล้องถอยจากฟิล์มที่กำลังไหลจนเห็นทั้งโต๊ะ เส้นล่างสุดทับกับฟิล์มเส้นเดิมพอดีตลอดทาง
// centre คือกลางจอแนวนอนและกลางเส้นฟิล์มแนวตั้ง frame คือความสูงรูปตอนไหล
export function pullBack(film: Film, sheet: EndSheet, since: number, position: number, frame: number, centre: { x: number; y: number }): PullBack {
  const row = sheet.rows[sheet.rows.length - 1]
  const rest = filmPosition(film, film.timeline.total + 10)
  const k = soft(since / 2.6)
  const start = frame / sheet.height
  const anchor = row.origin + rest * sheet.height
  return {
    k,
    zoom: start ** (1 - k),
    x: (start * anchor - centre.x) / (start - 1),
    y: (start * row.y - centre.y) / (start - 1),
    slide: (rest - position) * sheet.height,
  }
}

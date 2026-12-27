// ฉากจบของโพลารอยด์: กล้องลอยขึ้นจากโต๊ะสุดท้ายจนเห็นทั้งปีเป็นกองๆ กองละสถานที่ เป็น pure function
// ปีที่มีที่เดียวใช้กองละโต๊ะแทน ตำแหน่งกองเป็น px ของจอตอนกล้องหยุด ตำแหน่งการ์ดในกองเป็น u นับจากกลางกอง
import { pickEvenly, type Slide } from './slideshow'
import { clamp, FILL, jitter, lerp, photoSize, WIDE_DRIFT, type Camera, type TableScene, type View } from './slideshow-table'

const AREA = { x: 0.045, y: 0.035, w: 0.91, h: 0.83 } // ใต้นี้เป็นสรุปปีกับปุ่ม
const TALL_AREA = { ...AREA, h: 0.78 } // จอตั้ง สรุปอยู่เหนือปุ่มจึงใช้ที่มากกว่า
const TALL_SLACK = 0.88 // จอตั้ง ยอมให้การ์ดเล็กลงได้เท่านี้แลกกับไม่ต่อเป็นแถวเดียวยาว
const STEP = { x: 60, y: 50 } // การ์ดในกองห่างกันเท่านี้ จึงทับกันบางส่วน
const PHONE_WIDTH = 768
const WIDE_WIDTH = 1024 // ตั้งแต่ตรงนี้ใช้การจัดแบบจอคอม
const BUTTONS = 92 // ปุ่มตอนจบสูงจากขอบล่าง (px)
const PHOTO_LIMIT = 48 // รูปทั้งฉาก กองที่เยอะจนเกินนี้ยังได้กองละใบ
const PILE_LIMIT = 8
const PULL = 3 // วินาทีที่กล้องลอยขึ้น

export type PileCard = { slide: number; x: number; y: number; rot: number; w: number; h: number; pic: { w: number; h: number } }
export type Pile = {
  slide: number // รูปแรกของกอง ใช้เขียนป้าย
  x: number
  y: number
  cards: PileCard[]
  // ป้ายยาวแค่ไหนก็อยู่ในช่องของกอง: จุดที่ anchor (0 ถึง 1) ของความกว้างป้ายอยู่ที่ x, y คือขอบบน width คือกว้างสุด (px)
  tape: { x: number; y: number; anchor: number; rot: number; width: number }
}
export type EndPiles = {
  piles: Pile[] // กองสุดท้ายคือการ์ดของโต๊ะสุดท้าย ลำดับเดียวกับ tables.at(-1).cards ที่ไม่ใช่การ์ดชื่อ
  unit: number // px ต่อ 1 u ตอนกล้องหยุด
  font: number // ขนาดตัวหนังสือบนป้าย (px)
}

export function soft(x: number): number {
  const t = clamp(x)
  return t * t * t * (t * (6 * t - 15) + 10)
}

type Shape = { size: number; columns: number; rows: number }
// จัดกองให้การ์ดใหญ่สุดในช่องที่มี
function shapeOf(count: number, width: number, height: number, slack = 1): Shape {
  let best: Shape = { size: 0, columns: 1, rows: 1 }
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns)
    const size = Math.min(width / ((columns - 1) * STEP.x + 104), height / ((rows - 1) * STEP.y + 92))
    if (size > best.size * (columns === 2 ? slack : 1)) best = { size, columns, rows }
  }
  return best
}

// แถวสุดท้ายที่ไม่เต็มอยู่กลาง
function gridAt(index: number, count: number, { columns, rows }: Pick<Shape, 'columns' | 'rows'>) {
  const row = Math.floor(index / columns)
  const inRow = row === rows - 1 ? count - row * columns : columns
  return { row, column: (index % columns) + (columns - inRow) / 2, isShort: inRow < columns }
}

export function endPiles({ tables }: TableScene, slides: Slide[], view: View): EndPiles {
  const { width, height } = view
  const isNarrow = width < WIDE_WIDTH
  const isTall = isNarrow && height > width
  // จอเตี้ยอย่างมือถือแนวนอน ปุ่มกินที่มากเมื่อเทียบกับจอ
  const area = isTall ? TALL_AREA : isNarrow && height < 500 ? { ...AREA, h: Math.max(0.1, 1 - AREA.y - BUTTONS / height) } : AREA
  const photos = tables.map((table) => table.cards.flatMap((card) => (card.isTitle ? [] : card.slide)))
  const groups: number[][] = []
  const hasOnePlace = slides.every((slide) => slide.placeId === slides[0].placeId)
  photos.forEach((table, at) => {
    const isSamePlace = at > 0 && slides[photos[at - 1][0]].placeId === slides[table[0]].placeId
    if (isSamePlace && !hasOnePlace) groups[groups.length - 1].push(...table)
    else groups.push([...table])
  })
  const count = groups.length
  const limit = Math.max(1, Math.min(PILE_LIMIT, Math.floor(PHOTO_LIMIT / count)))
  const last = photos[photos.length - 1]
  const shown = groups.map((group, at) => (at === count - 1 ? last : pickEvenly(group, limit)))
  const spots = shown.map((cards) => Math.min(cards.length, limit)) // โต๊ะสุดท้ายอาจมีรูปเกิน ใบที่เกินซ้อนอยู่ข้างใต้
  const most = Math.max(...spots)

  const font = Math.max(14, Math.min(20, height * 0.019))
  const tapeHeight = font * 1.5 + 6
  const cellOf = (columns: number) => ({ w: (width * area.w) / columns, h: (height * area.h) / Math.ceil(count / columns) })
  const inside = (columns: number, cards: number) => shapeOf(cards, cellOf(columns).w * 0.9, cellOf(columns).h * 0.94 - tapeHeight * 0.75, isTall ? TALL_SLACK : 1)
  let columns = 1
  // มือถือไม่เกินสามคอลัมน์ ชื่อที่บนป้ายจะได้ไม่ถูกตัด ปีที่มีหลายที่มากยอมให้แคบลงเพื่อให้รูปใหญ่พอดู
  const columnLimit = width < PHONE_WIDTH && count <= 18 ? Math.min(3, count) : count
  for (let each = 2; each <= columnLimit; each += 1) if (inside(each, most).size > inside(columns, most).size) columns = each
  const cell = cellOf(columns)
  const grid = { columns, rows: Math.ceil(count / columns) }
  // การ์ดเล็กกว่าตอนเห็นทั้งโต๊ะ กล้องจะได้มีระยะลอยขึ้น
  // หน้าต่างที่ย่อจนแทบไม่มีความสูง ช่องของกองติดลบ ต้องไม่ได้ 0 ไปหาร
  // จอตั้งที่มีกองเดียว ภาพรวมของโต๊ะเล็กอยู่แล้ว กล้องจึงเข้าใกล้แทน (ห้ามเท่ากันพอดี ระยะลอยเป็นตัวหาร)
  const wide = wideUnit(tables, view)
  const largest = inside(columns, most).size
  const fitted = count === 1 && isTall ? Math.min(largest, wide * 1.6) : Math.min(largest, wide * (count === 1 ? 0.9 : 0.72))
  const unit = Math.max(1e-3, Math.abs(fitted / wide - 1) < 0.02 ? wide * 0.98 : fitted)

  return {
    unit,
    font,
    piles: shown.map((cards, at) => {
      const place = gridAt(at, count, grid)
      const loose = count > 1 ? 1 : 0
      const x = width * area.x + (place.column + 0.5) * cell.w + jitter(at + 40) * cell.w * 0.02 * loose
      const y = height * area.y + (place.row + 0.5) * cell.h - tapeHeight * 0.35 + jitter(at + 50) * cell.h * 0.015 * loose
      const shape = inside(columns, spots[at])
      const placed = cards.map((slide, index): PileCard => {
        const spot = index - Math.max(0, cards.length - spots[at]) // ใบท้ายๆ อยู่บนกอง
        const { row, column, isShort } = gridAt(Math.max(0, spot), spots[at], shape)
        const seed = at * 9 + index
        const lean = shape.columns > 1 ? jitter(at * 5 + row * 2) * 0.09 + (isShort ? jitter(at * 3 + 5) * 0.38 : 0) : 0
        return {
          ...photoSize(slides[slide]),
          slide,
          x: (column + lean - (shape.columns - 1) / 2) * STEP.x + jitter(seed) * 5,
          y: (row - (shape.rows - 1) / 2) * STEP.y + jitter(seed + 0.4) * 4,
          rot: jitter(seed + 0.8) * 8,
        }
      })
      const front = placed.reduce((low, card) => (card.y + card.h / 2 > low.y + low.h / 2 ? card : low))
      const longest = cell.w * 0.94
      const anchor = count === 1 ? 0.5 : clamp(0.5 + (front.x * unit) / longest) // ป้ายสั้นอยู่ใต้ใบล่างสุด
      return {
        slide: cards[0],
        x,
        y,
        cards: placed,
        tape: {
          x: x + (anchor - 0.5) * longest,
          y: y + (front.y + front.h / 2) * unit - tapeHeight * 0.12,
          anchor,
          rot: jitter(at + 70) * 2.2,
          width: longest,
        },
      }
    }),
  }
}

// px ต่อ 1 u ตอนจบภาพรวมของโต๊ะสุดท้าย ซึ่งเป็นท่าที่ฉากจบเริ่ม
function wideUnit(tables: TableScene['tables'], { width, height }: View): number {
  const [left, top, right, bottom] = tables[tables.length - 1].box
  return Math.min((width * FILL) / (right - left), (height * FILL) / (bottom - top)) * WIDE_DRIFT
}

export type EndPose = {
  camera: Camera // ใช้กับการ์ดบนโต๊ะสุดท้าย
  zoom: number // ขยายกองเท่านี้
  gather: number // 0 การ์ดยังอยู่ที่เดิมบนโต๊ะ 1 รวมเป็นกองแล้ว
  centres: { x: number; y: number }[] // กลางกองบนจอ (px)
  tapes: number[] // 0 ยังไม่แปะ 1 แปะแล้ว
  summary: number
}

// กล้องลอยขึ้นจากท่าจบของภาพรวม กองสุดท้ายอยู่ใต้กล้องตอนเริ่ม กองอื่นกางกว้างกว่าจริงแล้วค่อยหุบเข้าที่ จึงไม่ทับโต๊ะที่ยังไม่รวมกอง
export function endPose({ tables }: TableScene, { piles, unit }: EndPiles, view: View, since: number): EndPose {
  const { width, height } = view
  const [left, top, right, bottom] = tables[tables.length - 1].box
  const home = piles[piles.length - 1]
  const start = wideUnit(tables, view) / unit
  const zoom = start ** (1 - soft(since / PULL))
  const away = (zoom - 1) / (start - 1)
  const spread = 1 + 0.55 * (1 - soft(since / (PULL * 0.95)))
  const origin = { x: lerp(home.x, width / 2, away), y: lerp(home.y, height / 2, away) }
  const scale = (unit * zoom) / view.unit
  return {
    zoom,
    camera: {
      x: (left + right) / 2 - (origin.x - width / 2) / (scale * view.unit),
      y: (top + bottom) / 2 - (origin.y - height / 2) / (scale * view.unit),
      zoom: scale,
      rotate: 0,
    },
    gather: soft((since - 0.1) / (PULL * 0.86)),
    centres: piles.map((pile) => ({ x: origin.x + (pile.x - home.x) * spread * zoom, y: origin.y + (pile.y - home.y) * spread * zoom })),
    tapes: piles.map((_, at) => soft((since - PULL * 0.8 - at * Math.min(0.09, 0.6 / piles.length)) / 0.35)),
    summary: soft((since - PULL * 0.85) / 0.8),
  }
}

// ฉากฉายรูปธีมนิตยสาร: หน้าคู่ละหนึ่งถึงสามรูป แบ่งซ้ายขวา พลิกกระดาษรอบสันกลางไปหน้าถัดไป จบที่ภาพท้ายเล่ม
// เป็น pure function ทุกท่าคำนวณจากเวลา ขนาดเป็น px ตำแหน่งในหน้าคู่นับจากมุมซ้ายบนของเล่ม
import type { Slide } from './slideshow'
import { clamp, ease, END_READY, placeNumbers, ratioOf, readTime, spreadPhotos, type Box, type Spread, type View } from './slideshow-spread'
import { toTimeline, type Segment, type Timeline } from './slideshow-timeline'

export const TURN = 0.72 // วินาทีที่พลิกหนึ่งหน้า
const REVEAL = 0.5 // วินาทีที่รูปถัดไปในหน้าคู่เดิมค่อยๆ ขึ้น
const LANDSCAPE = 1.2 // กว้างกว่านี้ซ้อนกันสองใบในหน้าเดียวได้
const SIDE = 0.035 // ขอบนอกของแต่ละหน้า เทียบความกว้างเล่ม ขอบด้านสันเท่ากัน
const HEAD = 0.17 // ส่วนบนของหน้าซ้ายท้ายเล่มที่เป็นหัวเรื่อง
const FOOT = 30 // ที่ของเลขภาพหรือชื่อที่ใต้รูปในหน้าท้ายเล่ม
const CAPTION = 0.12 // ที่ของคำบรรยายใต้รูป เทียบความสูงเล่ม

export type MagazinePage = {
  kind: 'cover' | 'chapter' | 'photo' | 'end'
  at: number // เวลาที่เริ่มพลิกมาหน้าคู่นี้
  place: number // บทที่เท่าไร เริ่มที่ 0
  first: number // รูปแรกของบท ใช้ชื่อ วันที่ และเรื่องเล่า
  slides: number[] // รูปในหน้าคู่นี้ ใบเดียวอยู่หน้าขวา สองใบหน้าละใบ สามใบซ้ายหนึ่งขวาสอง
}
export type MagazineScene = { pages: MagazinePage[]; timeline: Timeline; spread: Spread } // หนึ่งหน้าคู่มีหลายช่วงได้ ช่วงละรูป
export type LeafPose = { angle: number; isSeen: boolean; shade: number } // angle คือองศารอบสัน

// isTall คือจอตั้ง เปิดทีละหน้า ปกได้หน้าของตัวเอง ทุกบทขึ้นด้วยหน้าชื่อที่กับรูปแรก
export function buildMagazine(slides: Slide[], isTall = false): MagazineScene {
  const places = placeNumbers(slides)
  const pages: MagazinePage[] = []
  const parts: (Pick<Segment, 'kind' | 'slide' | 'duration'> & { isTurn: boolean })[] = []
  let total = 0
  const add = (page: Omit<MagazinePage, 'at'>, own: Pick<Segment, 'kind' | 'slide' | 'duration'>[]) => {
    pages.push({ ...page, at: total })
    own.forEach((part, index) => {
      parts.push({ ...part, isTurn: index === 0 })
      total += part.duration
    })
  }
  // รูปในหน้าคู่ขึ้นไล่กันเร็วๆ แล้วค้างให้ดูพร้อมกันครบทุกใบ
  const addPhotos = (kind: 'chapter' | 'photo', place: number, first: number, group: number[]) => {
    const read = group.reduce((sum, index) => {
      const { caption, note } = slides[index]
      return sum + readTime(caption, 1.4) + (note ? 1 + readTime(note, 6) : 0)
    }, kind === 'chapter' ? readTime(slides[first].placeStory, 2) : 0)
    add(
      { kind, place, first, slides: group },
      group.map((slide, index) => ({ kind: 'photo', slide, duration: index < group.length - 1 ? 1.3 : 4 + 1.5 * (group.length - 1) + read })),
    )
  }

  for (let start = 0; start < slides.length; ) {
    const place = places[start]
    const end = places.lastIndexOf(place) + 1
    let next = start
    if (place === 0) add({ kind: 'cover', place, first: 0, slides: [] }, [{ kind: 'intro', duration: 3 + (isTall ? 0 : readTime(slides[0].placeStory, 2)) }])
    if (place > 0 || isTall) addPhotos('chapter', place, start, [next++])
    while (next < end) {
      const size = groupSize(slides.slice(next, end), isTall)
      addPhotos('photo', place, start, Array.from({ length: size }, (_, index) => next + index))
      next += size
    }
    start = end
  }
  add({ kind: 'end', place: 0, first: 0, slides: [] }, [{ kind: 'end', duration: TURN + 4.4 }])

  const timeline = toTimeline(parts.map(({ kind, slide, duration }) => ({ kind, slide, duration })))
  // กดข้ามไปลงตอนหน้าพลิกเสร็จหรือรูปขึ้นเต็มแล้ว หยุดอยู่ก็เห็นรูปนั้น
  timeline.segments.forEach((segment, index) => {
    if (index > 0) segment.go = segment.at + (segment.kind === 'end' ? END_READY : parts[index].isTurn ? TURN : REVEAL)
  })
  return { pages, timeline, spread: spreadPhotos(slides) }
}

// จำนวนรูปที่ลงหน้าคู่ถัดไป รูปที่เปิดโน้ตอยู่คนเดียวเพราะหน้าซ้ายเป็นโน้ต เหลือสามใบลงด้วยกัน จะได้ไม่เหลือใบเดียว
function groupSize(rest: Slide[], isTall: boolean): number {
  if (isTall) return rest.length > 1 && rest.slice(0, 2).every((slide) => !slide.note && ratioOf(slide) >= 1) ? 2 : 1 // รูปแนวตั้งได้หน้าของตัวเอง
  const noted = rest.findIndex(({ note }) => note)
  const free = noted < 0 ? rest.length : noted
  if (free === 3 && ratioOf(rest[1]) > LANDSCAPE && ratioOf(rest[2]) > LANDSCAPE) return 3
  return Math.max(1, Math.min(2, free))
}

// หน้าคู่สัดส่วน 1.6 เว้นล่างให้แถบปุ่ม กว้างเป็นเลขคู่ให้สองหน้าต่อกันพอดี
export function bookBox({ width, height }: View, isTall = false) {
  if (isTall) {
    const w = Math.round(width * 0.92)
    const h = Math.round(Math.min(height * 0.81, w * 1.8))
    return { x: Math.round((width - w) / 2), y: Math.round(height * 0.03 + (height * 0.81 - h) / 2), w, h }
  }
  const w = Math.round(Math.min(width * 0.88, height * 0.84 * 1.6) / 2) * 2
  const h = Math.round(w / 1.6)
  return { x: Math.round((width - w) / 2), y: Math.round(height * 0.04 + (height * 0.84 - h) / 2), w, h }
}

// ที่ของรูปแต่ละใบในหน้าคู่ อยู่ในขอบของหน้าตัวเองทั้งใบ ไม่ตัดรูป รูปข้างกันขอบบนเสมอกัน
export function photoBoxes(group: Pick<Slide, 'width' | 'height'>[], { w, h }: { w: number; h: number }): Box[] {
  const most = w * (0.5 - SIDE * 2)
  const fit = (slide: Pick<Slide, 'width' | 'height'>, room: number) => {
    const width = Math.min(most, room * ratioOf(slide))
    return { w: width, h: width / ratioOf(slide) }
  }
  const foot = h * CAPTION
  if (group.length === 3) {
    // หน้าขวาซ้อนสองใบกว้างเท่ากัน หน้าซ้ายใบเดียวใหญ่กว่า อยู่กลางหน้า
    const stack = group.slice(1)
    const foot = h * 0.09
    const width = Math.min(most, (h * 0.92 - foot * 2) / stack.reduce((sum, slide) => sum + 1 / ratioOf(slide), 0))
    const heights = stack.map((slide) => width / ratioOf(slide))
    const top = (h - heights[0] - heights[1] - foot * 1.6) / 2
    const left = fit(group[0], h * 0.8)
    return [
      { x: w * 0.25, y: (h - foot * 0.6) / 2, ...left },
      { x: w * 0.75, y: top + heights[0] / 2, w: width, h: heights[0] },
      { x: w * 0.75, y: top + heights[0] + foot + heights[1] / 2, w: width, h: heights[1] },
    ]
  }
  const sizes = group.map((slide) => fit(slide, h * 0.88 - foot))
  const top = (h - Math.max(...sizes.map((size) => size.h)) - foot * 0.6) / 2
  return sizes.map((size, index) => ({ x: w * (group.length === 1 || index === 1 ? 0.75 : 0.25), y: top + size.h / 2, ...size }))
}

// เปิดทีละหน้า: รูปเรียงลงมากว้างเท่ากัน อยู่กลางช่วง from ถึง to (สัดส่วนความสูงของหน้า) ไม่ตัดรูป
export function stackBoxes(group: Pick<Slide, 'width' | 'height'>[], { w, h }: { w: number; h: number }, from: number, to: number): Box[] {
  const foot = h * 0.088
  const room = h * (to - from) - foot * group.length
  const width = Math.min(w * 0.88, room / group.reduce((sum, slide) => sum + 1 / ratioOf(slide), 0))
  const heights = group.map((slide) => width / ratioOf(slide))
  let top = h * from + (room - heights.reduce((sum, height) => sum + height, 0)) / 2
  return heights.map((height) => {
    const box = { x: w / 2, y: top + height / 2, w: width, h: height }
    top += height + foot
    return box
  })
}

// ความทึบของรูปที่ order ในหน้าคู่ ใบแรกมาพร้อมหน้ากระดาษ
export function photoSeen({ timeline }: MagazineScene, slide: number, order: number, time: number): number {
  if (order === 0) return 1
  return ease((time - timeline.segments.find((segment) => segment.slide === slide)!.at) / REVEAL)
}

// ภาพท้ายเล่ม: ช่องขนาดเดียวกันทั้งสองหน้า แถวตรงกัน ไม่มีรูปคร่อมสัน หลายที่ใช้รูปเดียวต่อที่
// หัวเรื่องกินที่แถวบนของหน้าซ้าย หรือเว้นแถบบนทั้งสองหน้า เลือกแบบที่รูปใหญ่กว่า
export function endBoxes({ spread }: MagazineScene, slides: Slide[], { w, h }: { w: number; h: number }, isTall = false): Box[] {
  // ชื่อที่อยู่ใต้รูป ช่องจึงไม่แคบกว่าจัตุรัส
  const ratios = spread.groups.map(([index]) => (spread.isPiles ? Math.max(1.1, ratioOf(slides[index])) : ratioOf(slides[index])))
  if (isTall) return onePage(ratios, w, h)
  const room = w * (0.5 - SIDE * 2)
  const gap = w * 0.014
  const bottom = h * 0.96
  let best: { area: number; boxes: Box[] } = { area: 0, boxes: [] }

  for (const from of [h * HEAD, h * 0.055]) {
    for (let columns = 1; columns <= ratios.length; columns += 1) {
      for (let rows = 1; rows <= Math.ceil(ratios.length / columns); rows += 1) {
        const cell = { w: (room - gap * (columns - 1)) / columns, h: (bottom - from - gap * (rows - 1)) / rows - FOOT }
        if (cell.w <= 0 || cell.h <= 0) break
        const sizes = ratios.map((ratio) => ({ w: Math.min(cell.w, cell.h * ratio), h: Math.min(cell.w / ratio, cell.h) }))
        const wide = Math.max(...sizes.map((size) => size.w)) + gap
        const tall = Math.max(...sizes.map((size) => size.h)) + FOOT + gap
        const top = from + (bottom - from - tall * rows + gap) / 2
        const skipped = Math.max(0, Math.ceil((h * HEAD - top) / tall - 1e-6)) // แถวของหน้าซ้ายที่เป็นที่ของหัวเรื่อง
        const [left, right] = [Math.max(0, rows - skipped) * columns, rows * columns]
        if (left + right < ratios.length) continue
        const onLeft = Math.max(ratios.length - right, Math.min(left, Math.floor((ratios.length * left) / (left + right))))
        const area = sizes.reduce((sum, size) => sum + size.w * size.h, 0)
        if (area <= best.area * 1.001) continue
        const boxes = sizes.map((size, index) => {
          const isLeft = index < onLeft
          const at = isLeft ? index + skipped * columns : index - onLeft
          // ชิดซ้ายของช่อง ขอบรูปในแนวเดียวกันตรงกันทุกแถว
          const x = w * (isLeft ? 0.25 : 0.75) + ((at % columns) - columns / 2) * wide + gap / 2 + size.w / 2
          return { x, y: top + Math.floor(at / columns) * tall + (tall - FOOT - gap) / 2, ...size }
        })
        best = { area, boxes }
      }
    }
  }
  return best.boxes
}

// ภาพท้ายเล่มแบบหน้าเดียว ใต้หัวเรื่อง เลือกจำนวนคอลัมน์ที่รูปใหญ่ที่สุด
function onePage(ratios: number[], w: number, h: number): Box[] {
  const [room, gap, from, bottom] = [w * 0.88, w * 0.03, h * 0.15, h * 0.97]
  let best: { area: number; boxes: Box[] } = { area: 0, boxes: [] }
  for (let columns = 1; columns <= ratios.length; columns += 1) {
    const rows = Math.ceil(ratios.length / columns)
    const cell = { w: (room - gap * (columns - 1)) / columns, h: (bottom - from - gap * (rows - 1)) / rows - FOOT }
    if (cell.w <= 0 || cell.h <= 0) continue
    const sizes = ratios.map((ratio) => ({ w: Math.min(cell.w, cell.h * ratio), h: Math.min(cell.w / ratio, cell.h) }))
    const area = sizes.reduce((sum, size) => sum + size.w * size.h, 0)
    if (area <= best.area * 1.001) continue
    const wide = Math.max(...sizes.map((size) => size.w)) + gap
    const tall = Math.max(...sizes.map((size) => size.h)) + FOOT + gap
    const top = from + (bottom - from - tall * rows + gap) / 2
    const boxes = sizes.map((size, at) => ({
      x: w / 2 + ((at % columns) - columns / 2) * wide + gap / 2 + size.w / 2,
      y: top + Math.floor(at / columns) * tall + (tall - FOOT - gap) / 2,
      ...size,
    }))
    best = { area, boxes }
  }
  return best.boxes
}

// ท่าของครึ่งหน้า เปิดทีละหน้าใช้เฉพาะข้างขวา หน้าขวาของคู่นี้กับหน้าซ้ายของคู่ถัดไปคือกระดาษแผ่นเดียวกัน จึงเห็นทีละด้าน ไม่มีด้านกลับ
export function leafPose({ pages }: MagazineScene, page: number, side: 'left' | 'right', time: number): LeafPose {
  const turned = (at: number) => (pages[at] && at > 0 ? 180 * ease((time - pages[at].at) / TURN) : at > 0 ? 0 : 180)
  const before = turned(page) // แผ่นที่พลิกมาหาคู่นี้
  const after = turned(page + 1) // แผ่นที่พลิกออกจากคู่นี้
  const lift = (angle: number) => Math.sin((angle * Math.PI) / 180) * 0.55
  if (side === 'left') return { angle: 180 - before, isSeen: before > 90, shade: Math.max(lift(before), clamp((after - 90) / 90) * 0.4) }
  return { angle: -after, isSeen: after <= 90, shade: Math.max(lift(after), before < 180 ? clamp(1 - before / 90) * 0.4 : 0) }
}

// หน้าคู่ที่ต้องมีใน DOM: คู่ที่ดูอยู่ คู่ถัดไปที่รออยู่ข้างใต้ และคู่ก่อนหน้าระหว่างพลิก
export function shownPages({ pages }: MagazineScene, time: number): number[] {
  const current = Math.max(0, pages.findLastIndex((page) => page.at <= time))
  const isTurning = current > 0 && time < pages[current].at + TURN
  return [current - 1, current, current + 1].filter((page) => page >= (isTurning ? 0 : current) && page < pages.length)
}

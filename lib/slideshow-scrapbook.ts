// ฉากฉายรูปธีมสแครปบุ๊ก: แผ่นคราฟต์แผ่นใหญ่ รูปลงกลางแผ่นทีละใบแล้วย่อไปเข้าช่อง พอเต็มแผ่นพลิกรอบขอบซ้าย จบที่แผ่นรวมทุกรูป
// เป็น pure function ทุกท่าคำนวณจากเวลา ขนาดเป็น px ของจอ ตำแหน่งรูปนับจากมุมซ้ายบนของแผ่น
import type { Slide } from './slideshow'
import {
  clamp, ease, END_READY, isTall, lerp, noteTime, noteTurn, placeNumbers, printSize, ratioOf, readTime, spreadBoxes, spreadPhotos,
  type Box, type PrintSize, type Spread, type View,
} from './slideshow-spread'
import { jitter } from './slideshow-table'
import { toTimeline, type Segment, type Timeline } from './slideshow-timeline'

export const PER_PAGE = 4
export const TURN = 1.2 // วินาทีที่พลิกหนึ่งหน้า
export const LAND = 0.68 // วินาทีที่รูปใช้ลงบนแผ่น
const CORNERS_AT = 0.58 // มุมกระดาษเสียบเข้าตอนรูปใกล้แตะแผ่น
const CORNERS = 0.16
const CAPTION = 0.25 // คำบรรยายจางเข้าหลังรูปลงแล้ว
const SHRINK = 0.6 // วินาทีที่รูปย่อเข้าช่องของตัวเอง
const FULL_HOLD = 1 // แผ่นที่เต็มแล้วค้างให้ดูก่อนพลิก
const NAME_MOVE = 0.6
const HEAD = 0.13 // ส่วนบนของแผ่นที่เป็นชื่อสถานที่
const PILE_LABEL = 32

export type AlbumPage = { slides: number[]; isIntro: boolean; turnAt: number } // ลำดับรูปในแผ่น และเวลาที่แผ่นเริ่มถูกพลิก
export type ScrapbookScene = {
  pages: AlbumPage[]
  photos: { page: number; segment: number; landAt: number; shrinkAt: number }[] // ตรงกับ slides ทีละใบ
  timeline: Timeline
  endSegment: number
  spread: Spread
}
export type SheetPose = { opacity: number; x: number; angle: number; shade: number }
export type MountPose = { x: number; y: number; scale: number; rotate: number; opacity: number; turn: number; corners: number; caption: number } // x, y คือกลางรูป

// แบ่งรูปของที่หนึ่งให้แต่ละแผ่นมีจำนวนใกล้กัน จะได้ไม่เหลือแผ่นที่มีรูปเดียวท้ายที่
function splitPages(indexes: number[]): number[][] {
  const count = Math.ceil(indexes.length / PER_PAGE)
  return Array.from({ length: count }, (_, at) => indexes.slice(Math.round((at * indexes.length) / count), Math.round(((at + 1) * indexes.length) / count)))
}

export function buildScrapbook(slides: Slide[]): ScrapbookScene {
  const places = placeNumbers(slides)
  const sheets = Array.from({ length: (places.at(-1) ?? -1) + 1 }, (_, place) =>
    splitPages([...slides.keys()].filter((index) => places[index] === place)).map((indexes, at) => ({ indexes, isIntro: at === 0 })),
  ).flat()

  const parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[] = []
  const firstSegments: number[] = []
  const plans: { page: number; segment: number; wait: number; tail: number }[] = []
  sheets.forEach(({ indexes, isIntro }, page) => {
    firstSegments.push(parts.length)
    const turn = page === 0 ? 0 : TURN
    if (isIntro) parts.push({ kind: 'title', duration: turn + 2.5 + readTime(slides[indexes[0]].placeStory, 2) })
    indexes.forEach((index, at) => {
      const slide = slides[index]
      const wait = at === 0 && !isIntro ? turn * 0.8 : 0 // แผ่นใหม่เกือบแบนแล้วรูปแรกค่อยลง
      const isAlone = indexes.length === 1
      const tail = isAlone ? 0 : SHRINK + (at === indexes.length - 1 ? FULL_HOLD : 0)
      plans[index] = { page, segment: parts.length, wait, tail }
      parts.push({ kind: 'photo', slide: index, duration: wait + (isAlone ? 4 : 3.2) + readTime(slide.caption, 1.4) + noteTime(slide.note) + tail })
    })
  })
  const endSegment = parts.length
  parts.push({ kind: 'end', duration: TURN + 4.4 })

  const timeline = toTimeline(parts)
  const { segments } = timeline
  const pages = sheets.map(({ indexes, isIntro }, page) => ({
    slides: indexes,
    isIntro,
    turnAt: segments[firstSegments[page + 1] ?? endSegment].at,
  }))
  const photos = plans.map(({ page, segment, wait, tail }) => {
    const { at, duration } = segments[segment]
    return { page, segment, landAt: at + wait, shrinkAt: tail ? at + duration - tail : Infinity }
  })

  // กดข้ามไปลงตอนแผ่นพลิกเสร็จ หรือรูปเสียบมุมและคำบรรยายขึ้นแล้ว
  for (const segment of segments) {
    if (segment.kind === 'photo') segment.go = photos[segment.slide!].landAt + LAND + CAPTION
    else if (segment.at > 0) segment.go = segment.at + (segment.kind === 'end' ? END_READY : TURN)
  }
  return { pages, photos, timeline, endSegment, spread: spreadPhotos(slides) }
}

export function sheetBox(view: View) {
  const { width, height } = view
  // จอตั้ง แผ่นเกือบเต็มจอ เว้นซ้ายให้ห่วง ล่างให้ปุ่ม
  if (isTall(view)) return { x: Math.round(width * 0.065), y: Math.round(height * 0.03), w: Math.round(width * 0.89), h: Math.round(height * 0.8) }
  const w = Math.round(width * 0.82)
  const h = Math.round(height * 0.86)
  return { x: Math.round((width - w) / 2), y: Math.round(height * 0.035), w, h }
}

export function mountSize(slide: Slide, view: View): PrintSize {
  const { w, h } = sheetBox(view)
  return printSize(slide, { width: w, height: h }, { w: isTall(view) ? 0.92 : 0.86, h: 0.83 }, isTall(view))
}

// พื้นที่วางรูปในแผ่น ใต้ชื่อสถานที่
function pictureArea({ w, h }: { w: number; h: number }): Box {
  return { x: w / 2, y: h * (HEAD + (1 - HEAD) / 2) - h * 0.01, w: w * 0.92, h: h * (1 - HEAD) - h * 0.05 }
}

// กระดาษขอบขาวรอบรูป ไม่รวมคำบรรยายที่เขียนบนคราฟต์ข้างใต้
export const paperHeight = ({ h, pad, band }: PrintSize) => h - band + pad

// ช่องของรูปในแผ่น เรียงแถวสูงเท่ากันตามสัดส่วนจริง
export function slotBoxes(page: AlbumPage, slides: Slide[], view: View): Box[] {
  const sheet = sheetBox(view)
  const ratios = page.slides.map((index) => {
    const size = mountSize(slides[index], view)
    return size.w / paperHeight(size)
  })
  return spreadBoxes(ratios, pictureArea(sheet), sheet.w * 0.03)
}

export function endBoxes({ spread }: ScrapbookScene, slides: Slide[], view: View): Box[] {
  const { w, h } = sheetBox(view)
  const ratios = spread.groups.map(([index]) => (spread.isPiles ? 1.3 : ratioOf(slides[index])))
  // มือถือแนวนอน สรุปเหลือบรรทัดเดียวและปุ่มทับล่างแผ่น
  const area = view.width < 1024 && view.height < 500 ? { y: 0.51, h: 0.7 } : { y: 0.565, h: 0.79 }
  return spreadBoxes(ratios, { x: w / 2, y: h * area.y, w: w * 0.93, h: h * area.h }, w * (isTall(view) ? 0.035 : 0.014), spread.isPiles ? PILE_LABEL : 0)
}

export function sheetPose(page: AlbumPage, time: number, view: View): SheetPose {
  const turned = clamp((time - page.turnAt) / TURN)
  const angle = -180 * ease(turned)
  return {
    opacity: turned < 1 ? 1 : 0,
    x: -(sheetBox(view).x + 40) * ease((turned - 0.5) / 0.5), // ส่วนที่พลิกไปแล้วเลื่อนออกขอบซ้าย
    angle,
    shade: Math.sin((-angle * Math.PI) / 180),
  }
}

// ชื่อสถานที่ตัวใหญ่กลางแผ่น ย่อขึ้นไปเป็นหัวแผ่นตอนรูปแรกลง แผ่นถัดไปของที่เดิมเป็นหัวแผ่นตั้งแต่แรก
export function namePose(scene: ScrapbookScene, page: AlbumPage, time: number): number {
  return page.isIntro ? ease((time - scene.photos[page.slides[0]].landAt) / NAME_MOVE) : 1
}

export function mountPose(scene: ScrapbookScene, slides: Slide[], index: number, time: number, view: View, slots: Box[]): MountPose {
  const { page, segment, landAt, shrinkAt } = scene.photos[index]
  const sheet = sheetBox(view)
  const size = mountSize(slides[index], view)
  const paper = paperHeight(size)
  const area = pictureArea(sheet)
  const tilt = jitter(index + 0.6) * 1.3
  const since = time - landAt
  const land = 1 - (1 - clamp(since / LAND)) ** 3
  const shrink = ease((time - shrinkAt) / SHRINK)
  const slot = slots[scene.pages[page].slides.indexOf(index)]
  const { duration, at } = scene.timeline.segments[segment]
  const end = Math.min(shrinkAt, at + duration)
  return {
    x: lerp(area.x, slot.x, shrink),
    y: lerp(lerp(-sheet.y - size.h * 0.7, area.y, land), slot.y, shrink),
    scale: lerp(1, slot.h / paper, shrink),
    rotate: lerp(tilt * 5, tilt, land),
    opacity: since >= 0 ? 1 : 0,
    turn: slides[index].note && since >= 0 && time < end ? noteTurn(since, end - landAt) : 0,
    corners: clamp((since - CORNERS_AT) / CORNERS),
    caption: clamp((since - LAND) / CAPTION) * (1 - clamp((time - shrinkAt) / (SHRINK * 0.4))),
  }
}

// แผ่นที่ต้องมีใน DOM: แผ่นที่กำลังดู แผ่นที่กำลังพลิกออก และแผ่นถัดไปที่รออยู่ข้างใต้ เท่ากับจำนวนแผ่นคือแผ่นจบ
export function shownPages({ pages }: ScrapbookScene, time: number): number[] {
  const current = pages.findIndex((page) => time < page.turnAt)
  const next = current < 0 ? pages.length : current + 1
  return [...pages.keys(), pages.length].filter((page) => page <= next && (page === pages.length || time < pages[page].turnAt + TURN))
}

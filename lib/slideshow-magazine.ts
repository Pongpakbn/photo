// ฉากฉายรูปธีมนิตยสาร: หนึ่งช่วงคือหนึ่งหน้าคู่ พลิกกระดาษรอบสันกลางไปหน้าถัดไป จบที่ภาพท้ายเล่ม
// เป็น pure function ทุกท่าคำนวณจากเวลา ขนาดเป็น px ตำแหน่งในหน้าคู่นับจากมุมซ้ายบนของเล่ม
import type { Slide } from './slideshow'
import {
  clamp, ease, END_READY, placeNumbers, ratioOf, readTime, spreadBoxes, spreadPhotos, type Box, type Spread, type View,
} from './slideshow-spread'
import { toTimeline, type Segment, type Timeline } from './slideshow-timeline'

export const TURN = 0.72 // วินาทีที่พลิกหนึ่งหน้า
const WIDE = 1.2 // กว้างกว่านี้กินทั้งหน้าคู่
const HEAD = 0.16 // ส่วนบนของหน้าท้ายเล่มที่เป็นหัวเรื่อง
const FOOT = 30 // ที่ของเลขภาพหรือชื่อที่ใต้รูปในหน้าท้ายเล่ม

export type MagazinePage = {
  kind: 'cover' | 'chapter' | 'photo' | 'end'
  place: number // บทที่เท่าไร เริ่มที่ 0
  first: number // รูปแรกของบท ใช้ชื่อ วันที่ และเรื่องเล่า
  slide?: number // รูปในหน้าคู่นี้
  isWide: boolean // รูปกินทั้งสองหน้า ไม่งั้นอยู่หน้าขวา
}
export type MagazineScene = { pages: MagazinePage[]; timeline: Timeline; spread: Spread } // pages ตรงกับ timeline.segments ทีละช่วง
export type LeafPose = { angle: number; isSeen: boolean; shade: number } // angle คือองศารอบสัน

export function buildMagazine(slides: Slide[]): MagazineScene {
  const places = placeNumbers(slides)
  const pages: MagazinePage[] = []
  const parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[] = []
  const add = (page: MagazinePage, part: (typeof parts)[number]) => {
    pages.push(page)
    parts.push(part)
  }

  slides.forEach((slide, index) => {
    const place = places[index]
    const first = places.indexOf(place)
    const story = slide.placeStory
    const duration = 4 + readTime(slide.caption, 1.4) + (slide.note ? 1 + readTime(slide.note, 6) : 0)
    const isOpening = first === index
    if (isOpening && place === 0) {
      add({ kind: 'cover', place, first, isWide: false }, { kind: 'intro', duration: 3 + readTime(story, 2) })
    } else if (isOpening && story) {
      add({ kind: 'chapter', place, first, isWide: false }, { kind: 'title', duration: TURN + 2.4 + readTime(story, 2) })
    } else if (isOpening) {
      // ไม่มีเรื่องเล่า รูปแรกของที่นั้นขึ้นหน้าขวาของหน้าคั่นบทเลย
      add({ kind: 'chapter', place, first, slide: index, isWide: false }, { kind: 'photo', slide: index, duration })
      return
    }
    // เปิดโน้ตแล้วรูปย่อไปอยู่หน้าขวา หน้าซ้ายเป็นโน้ต
    add({ kind: 'photo', place, first, slide: index, isWide: ratioOf(slide) > WIDE && !slide.note }, { kind: 'photo', slide: index, duration })
  })
  add({ kind: 'end', place: 0, first: 0, isWide: false }, { kind: 'end', duration: TURN + 4.4 })

  const timeline = toTimeline(parts)
  // กดข้ามไปลงตอนหน้าพลิกเสร็จแล้ว
  for (const segment of timeline.segments) if (segment.at > 0) segment.go = segment.at + (segment.kind === 'end' ? END_READY : TURN)
  return { pages, timeline, spread: spreadPhotos(slides) }
}

// หน้าคู่สัดส่วน 1.6 เว้นล่างให้แถบปุ่ม กว้างเป็นเลขคู่ให้สองหน้าต่อกันพอดี
export function bookBox({ width, height }: View) {
  const w = Math.round(Math.min(width * 0.88, height * 0.84 * 1.6) / 2) * 2
  const h = Math.round(w / 1.6)
  return { x: Math.round((width - w) / 2), y: Math.round(height * 0.04 + (height * 0.84 - h) / 2), w, h }
}

const captionBand = (h: number) => Math.max(46, h * 0.095)

// รูปใหญ่สุดที่ลงหน้าได้โดยไม่ตัด เหลือขอบกระดาษ แถบล่างเป็นคำบรรยาย
export function photoBox(slide: Slide, { isWide }: MagazinePage, { w, h }: { w: number; h: number }): Box {
  const margin = h * 0.045
  const room = { w: (isWide ? w : w / 2) - margin * 2, h: h - margin - captionBand(h) }
  const width = Math.min(room.w, room.h * ratioOf(slide))
  return { x: isWide ? w / 2 : w * 0.75, y: margin + room.h / 2, w: width, h: width / ratioOf(slide) }
}

// ภาพท้ายเล่ม: แบ่งสองหน้าเท่ากัน ไม่มีรูปคร่อมสัน ใบเดียวอยู่หน้าขวา หลายที่ใช้รูปเดียวต่อที่
export function endBoxes({ spread }: MagazineScene, slides: Slide[], { w, h }: { w: number; h: number }): Box[] {
  // ชื่อที่อยู่ใต้รูป ช่องจึงไม่แคบกว่าจัตุรัส
  const ratios = spread.groups.map(([index]) => (spread.isPiles ? Math.max(1.1, ratioOf(slides[index])) : ratioOf(slides[index])))
  const half = Math.floor(ratios.length / 2)
  const area = (x: number): Box => ({ x, y: h * (HEAD + (1 - HEAD) / 2) - h * 0.01, w: w * 0.43, h: h * (1 - HEAD) - h * 0.05 })
  const gap = w * 0.012
  return [...spreadBoxes(ratios.slice(0, half), area(w * 0.25), gap, FOOT), ...spreadBoxes(ratios.slice(half), area(w * 0.75), gap, FOOT)]
}

// ท่าของครึ่งหน้า หน้าขวาของคู่นี้กับหน้าซ้ายของคู่ถัดไปคือกระดาษแผ่นเดียวกัน จึงเห็นทีละด้าน ไม่มีด้านกลับ
export function leafPose({ timeline }: MagazineScene, page: number, side: 'left' | 'right', time: number): LeafPose {
  const turned = (at: number) => (timeline.segments[at] && at > 0 ? 180 * ease((time - timeline.segments[at].at) / TURN) : at > 0 ? 0 : 180)
  const before = turned(page) // แผ่นที่พลิกมาหาคู่นี้
  const after = turned(page + 1) // แผ่นที่พลิกออกจากคู่นี้
  const lift = (angle: number) => Math.sin((angle * Math.PI) / 180) * 0.55
  if (side === 'left') return { angle: 180 - before, isSeen: before > 90, shade: Math.max(lift(before), clamp((after - 90) / 90) * 0.4) }
  return { angle: -after, isSeen: after <= 90, shade: Math.max(lift(after), before < 180 ? clamp(1 - before / 90) * 0.4 : 0) }
}

// หน้าคู่ที่ต้องมีใน DOM: คู่ที่ดูอยู่ คู่ถัดไปที่รออยู่ข้างใต้ และคู่ก่อนหน้าระหว่างพลิก
export function shownPages({ pages, timeline: { segments } }: MagazineScene, time: number): number[] {
  const current = Math.max(0, segments.findLastIndex((segment) => segment.at <= time))
  const isTurning = current > 0 && time < segments[current].at + TURN
  return [current - 1, current, current + 1].filter((page) => page >= (isTurning ? 0 : current) && page < pages.length)
}

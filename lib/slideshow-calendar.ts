// ฉากฉายรูปธีมไทม์ไลน์: ใบปฏิทินใหญ่ลงมาทับรูปแรกของวัน แล้วถูกฉีกออก รูปถัดไปเลื่อนมาวางทับทีละใบ จบด้วยแผ่ทุกใบ
// เป็น pure function ทุกท่าคำนวณจากเวลา ขนาดเป็น px ของจอที่ส่งเข้ามา
import { startsChapter, type Slide } from './slideshow'
import {
  clamp, ease, END_READY, lerp, noteTime, noteTurn, printSize, readTime, spreadBoxes, spreadPhotos, SPREAD_MOVE, STAGGER,
  type Box, type PrintSize, type Spread, type View,
} from './slideshow-spread'
import { jitter } from './slideshow-table'
import { segmentAt, toTimeline, type Segment, type Timeline } from './slideshow-timeline'
import { MONTH_ABBRS, MONTH_NAMES } from './thai-date'

export const SLIDE = 0.75 // วินาทีที่รูปใช้เลื่อนเข้า
export const LEAD = 0.5 // รูปแรกรอก่อนเลื่อนเข้า เบราว์เซอร์สะดุดตอนวาดครั้งแรกจะได้ไม่เห็นเป็นการกระตุก
export const TEAR = 1 // วินาทีสุดท้ายของช่วงใบปฏิทินคือตอนฉีก
const DROP_AT = 0.3
const DROP = 0.5
const PILE_LABEL = 34 // ที่ใต้กองสำหรับชื่อ
const DATES_RATIO = 0.95 // ใบบอกช่วงวันในภาพรวม กว้างต่อสูง

export type CalendarLeaf = { slide: number; segment: number; isNewPlace: boolean }
export type CalendarScene = {
  leaves: CalendarLeaf[]
  photos: { segment: number; chapter: number; enterAt: number; exitAt: number }[] // ตรงกับ slides ทีละใบ
  timeline: Timeline
  endSegment: number
  spread: Spread
}

export type PrintPose = { x: number; y: number; scale: number; rotate: number; opacity: number; turn: number } // x, y คือกลางรูป
// ทั้งชุดเลื่อนลงที่ y ใบถูกฉีกที่ tear 0 ถึง 1 แถบหนีบยกกลับขึ้นหลังฉีก
export type LeafPose = { opacity: number; y: number; clipY: number; sheet: { x: number; y: number; tilt: number; rotate: number }; curl: number }

export function buildCalendar(slides: Slide[]): CalendarScene {
  const isTour = slides.some((slide) => slide.placeId !== slides[0].placeId) // ฉายหลายที่ขึ้นใบเฉพาะตอนเปลี่ยนที่ จะได้ไม่ฉีกถี่
  const leaves: CalendarLeaf[] = []
  const parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[] = []
  const firsts: number[] = [] // ช่วงที่รูปแต่ละใบเริ่มเข้ามา รูปแรกของใบเข้าพร้อมใบปฏิทิน
  const chapters: number[] = []

  slides.forEach((slide, index) => {
    const isNewPlace = index === 0 || slide.placeId !== slides[index - 1].placeId
    const isFirst = isNewPlace || (!isTour && startsChapter(slides, index))
    if (isFirst) {
      leaves.push({ slide: index, segment: parts.length, isNewPlace })
      firsts.push(parts.length)
      parts.push({ kind: 'title', duration: 3 + (isNewPlace ? readTime(slide.placeStory, 2) : 0) + (index === 0 ? LEAD : 0) })
    } else {
      firsts.push(parts.length)
    }
    chapters.push(leaves.length - 1)
    parts.push({ kind: 'photo', slide: index, duration: (isFirst ? 3.2 : 4) + readTime(slide.caption, 1.4) + noteTime(slide.note) })
  })
  const endSegment = parts.length
  parts.push({ kind: 'end', duration: 4.8 })

  const timeline = toTimeline(parts)
  const { segments } = timeline
  const spread = spreadPhotos(slides)
  const enterAts = firsts.map((segment, index) => segments[segment].at + (index === 0 ? LEAD : 0))
  const photos = slides.map((_, index) => {
    // ใต้ใบบนสุดเหลืออีกใบเดียว วันใหม่มาทุกใบของวันก่อนเลื่อนออก
    const next = index + 1
    const isLastOfChapter = chapters[next] !== chapters[index]
    const exitAt = enterAts[isLastOfChapter ? next : next + 1] ?? Infinity
    return { segment: segments.findIndex((segment) => segment.slide === index), chapter: chapters[index], enterAt: enterAts[index], exitAt }
  })

  // กดข้ามไปลงตอนของเข้าที่แล้ว รูปแรกของวันเข้าที่ตั้งแต่ก่อนฉีก
  for (const segment of segments) {
    if (segment.kind === 'end') segment.go = segment.at + Math.max(END_READY, SPREAD_MOVE + STAGGER * (spread.groups.length + 1))
    else if (segment.kind === 'title') segment.go = segment.at + DROP_AT + DROP
    else if (photos[segment.slide!].enterAt >= segment.at) segment.go = segment.at + SLIDE
  }
  segments[0].go += LEAD

  return { leaves, photos, timeline, endSegment, spread }
}

export const photoSize = (slide: Slide, view: View): PrintSize => printSize(slide, view, { w: 0.84, h: 0.84 })

export function leafSize({ width, height }: View) {
  const h = Math.round(Math.min(height * 0.58, width * 0.46))
  return { w: Math.round(h * 0.78), h }
}

// ช่องของภาพรวม ช่องสุดท้ายคือใบบอกช่วงวัน
export function endBoxes({ spread }: CalendarScene, slides: Slide[], view: View): Box[] {
  const ratios = spread.groups.map(([index]) => {
    if (spread.isPiles) return 1.3
    const { w, h } = photoSize(slides[index], view)
    return w / h
  })
  const area = { x: view.width / 2, y: view.height * 0.515, w: view.width * 0.9, h: view.height * 0.67 }
  return spreadBoxes([...ratios, DATES_RATIO], area, Math.max(12, view.width * 0.012), spread.isPiles ? PILE_LABEL : 0)
}

function restPose(scene: CalendarScene, index: number, time: number, view: View, size: PrintSize): PrintPose {
  const { enterAt, exitAt } = scene.photos[index]
  const rest = { x: view.width / 2, y: view.height * 0.46, scale: 1, rotate: jitter(index + 0.2) * 1.4, opacity: 1, turn: 0 }
  if (time < enterAt) return { ...rest, opacity: 0 }
  const enter = ease((time - enterAt) / SLIDE)
  const exit = ease((time - exitAt) / SLIDE)
  if (exit >= 1) return { ...rest, x: -size.w, opacity: 0 }
  return { ...rest, x: lerp(lerp(view.width + size.w * 0.6, rest.x, enter), -size.w * 0.6, exit), rotate: lerp(7, rest.rotate, enter) }
}

export function photoPose(scene: CalendarScene, slides: Slide[], index: number, time: number, view: View, boxes: Box[]): PrintPose {
  const { timeline, endSegment, spread, photos } = scene
  const size = photoSize(slides[index], view)
  const end = timeline.segments[endSegment].at
  const pose = restPose(scene, index, Math.min(time, end), view, size)

  const { at, duration } = timeline.segments[photos[index].segment]
  if (slides[index].note && time >= at && time < at + duration) pose.turn = noteTurn(time - at, duration)
  if (time < end) return pose

  const group = spread.groups.findIndex((each) => each.includes(index))
  if (group < 0) return { ...pose, opacity: pose.opacity * (1 - clamp((time - end) / 0.5)) }
  const box = boxes[group]
  const depth = spread.groups[group].indexOf(index) - (spread.groups[group].length - 1) / 2
  const scale = Math.min(box.w / size.w, box.h / size.h) * (spread.isPiles ? 0.9 : 1)
  const fly = ease((time - end - group * STAGGER) / SPREAD_MOVE)
  // ใบที่ออกจากจอไปแล้วบินกลับมาจากด้านซ้าย
  const from = pose.opacity === 0 ? { ...pose, x: -size.w * 0.6, scale } : pose
  return {
    x: lerp(from.x, box.x, fly),
    y: lerp(from.y, box.y, fly),
    scale: lerp(from.scale, scale, fly),
    rotate: lerp(from.rotate, spread.isPiles ? depth * 6 : jitter(index + 0.4) * 1.2, fly),
    opacity: pose.opacity === 0 && fly === 0 ? 0 : 1,
    turn: 0,
  }
}

export function leafPose(scene: CalendarScene, leaf: number, time: number, view: View): LeafPose {
  const { segment } = scene.leaves[leaf]
  const { at, duration } = scene.timeline.segments[segment]
  const { h } = leafSize(view)
  const since = time - at - (leaf === 0 ? LEAD : 0)
  const isOn = since > DROP_AT && time < at + duration
  const down = 1 - (1 - clamp((since - DROP_AT) / DROP)) ** 3
  const tear = clamp((time - at - (duration - TEAR)) / TEAR)
  const lift = ease(tear / 0.4) // ชายกระดาษยกเข้าหาตัว
  const fall = clamp((tear - 0.3) / 0.7) ** 2
  return {
    opacity: isOn ? 1 : 0,
    y: lerp(-h * 0.8, view.height * 0.45, down),
    clipY: -view.height * 0.95 * ease((tear - 0.45) / 0.55),
    sheet: { x: -view.width * 0.1 * fall, y: view.height * 1.25 * fall, tilt: 34 * lift, rotate: 9 * lift + 16 * fall },
    curl: lift,
  }
}

const END_BATCH = 2 // รูปที่ใส่เพิ่มต่อครั้งก่อนถึงตอนจบ
const END_STEP = 0.3 // วินาทีระหว่างครั้ง

// รูปที่ต้องมีใน DOM: ใบที่เห็น ใบถัดไป และใบของภาพรวมตั้งแต่ก่อนถึงหนึ่งช่วง
export function shownPhotos(scene: CalendarScene, time: number): number[] {
  const { photos, timeline, endSegment, spread } = scene
  const segment = segmentAt(timeline, time)
  const near = photos.flatMap((photo, index) => (photo.segment >= segment - 1 && photo.segment <= segment + 2) || (time >= photo.enterAt && time < photo.exitAt + SLIDE) ? [index] : [])
  // รูปของภาพรวมทยอยเข้ามาก่อนถึงตอนจบ ใส่พร้อมกันหมดแล้วเฟรมค้าง ครบก่อนสามจังหวะเผื่อรูปย่อโหลด
  const early = Math.ceil((time - timeline.segments[endSegment].at) / END_STEP) + Math.ceil(spread.groups.flat().length / END_BATCH) + 3
  const waiting = segment === endSegment ? spread.groups.flat() : spread.groups.flat().slice(0, Math.max(0, early) * END_BATCH)
  return [...new Set([...near, ...waiting])].sort((a, b) => a - b)
}

export function shownLeaves({ leaves, timeline }: CalendarScene, time: number): number[] {
  const segment = segmentAt(timeline, time)
  return leaves.flatMap((leaf, index) => (leaf.segment >= segment && leaf.segment <= segment + 2 ? [index] : []))
}

export type LeafText = { top: string; big: string; bottom: string }

// ข้อความบนใบ ไม่มีวันถ่ายใช้ชื่อเดือนแทนเลขวัน ไม่แต่งวันขึ้นมา
export function leafText(slide: Slide): LeafText {
  if (!slide.takenAt) return { top: String(slide.year), big: MONTH_ABBRS[slide.month - 1], bottom: slide.placeName }
  const month = Number(slide.takenAt.slice(5, 7))
  return { top: `${MONTH_NAMES[month - 1]} ${slide.takenAt.slice(0, 4)}`, big: String(Number(slide.takenAt.slice(8, 10))), bottom: slide.placeName }
}

// ช่วงวันของรูปที่ฉาย ใช้บนใบเล็กในภาพรวม
export function datesText(slides: Slide[]): LeafText {
  // รูปที่ไม่มีวันถ่ายนับเดือนของสถานที่
  const months = slides.map((slide) => slide.takenAt?.slice(0, 7) || `${slide.year}-${String(slide.month).padStart(2, '0')}`).sort()
  const [from, to] = [months[0], months.at(-1)!]
  const [fromMonth, toMonth] = [Number(from.slice(5)) - 1, Number(to.slice(5)) - 1]
  const years = from.slice(0, 4) === to.slice(0, 4) ? to.slice(0, 4) : `${from.slice(0, 4)} – ${to.slice(0, 4)}`
  if (from !== to) return { top: '', big: `${MONTH_ABBRS[fromMonth]} – ${MONTH_ABBRS[toMonth]}`, bottom: years }
  const days = slides.flatMap((slide) => (slide.takenAt ? [Number(slide.takenAt.slice(8, 10))] : [])).sort((a, b) => a - b)
  if (days.length === 0) return { top: '', big: MONTH_ABBRS[fromMonth], bottom: years }
  const [first, last] = [days[0], days.at(-1)!]
  return { top: MONTH_NAMES[fromMonth], big: first === last ? String(first) : `${first}–${last}`, bottom: years }
}

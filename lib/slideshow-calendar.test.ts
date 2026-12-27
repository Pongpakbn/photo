import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { buildCalendar, datesText, endBoxes, LEAD, leafPose, leafText, photoPose, shownLeaves, shownPhotos, SLIDE, TEAR } from './slideshow-calendar'
import { SPREAD_LIMIT } from './slideshow-spread'
import { segmentAt, stepTime } from './slideshow-timeline'

const view = { width: 1440, height: 900 }

function slide(index: number, extra: Partial<Slide> = {}): Slide {
  return {
    photoId: `p${index}`,
    placeId: 'a',
    placeName: 'โตเกียว',
    color: '#b93358',
    placeDates: 'เม.ย. 2026',
    month: 4,
    year: 2026,
    takenAt: '2026-04-10T09:00:00',
    width: 1600,
    height: 1067,
    ...extra,
  }
}
const many = (count: number, places = 1) => Array.from({ length: count }, (_, index) => slide(index, { placeId: `place${Math.floor((index * places) / count)}` }))
const day = (index: number, date: number) => slide(index, { takenAt: `2026-04-${date}T09:00:00` })

describe('เส้นเวลาปฏิทินฉีก', () => {
  it.each([
    [1, 1],
    [40, 1],
    [12, 3],
    [40, 7],
  ])('%i รูป %i ที่ ช่วงต่อกันไม่มีรู จุดที่กดข้ามอยู่ในช่วงของตัวเอง', (count, places) => {
    const { timeline } = buildCalendar(many(count, places))
    let at = 0
    for (const segment of timeline.segments) {
      expect(segment.at).toBeCloseTo(at)
      expect(segment.go).toBeGreaterThanOrEqual(segment.at)
      expect(segment.go).toBeLessThan(segment.at + segment.duration)
      at += segment.duration
    }
    expect(timeline.segments.filter((segment) => segment.slide !== undefined).map((segment) => segment.slide)).toEqual([...Array(count).keys()])
  })

  it('ฉายที่เดียวขึ้นใบใหม่ทุกวัน ฉายหลายที่ขึ้นใบเฉพาะตอนเปลี่ยนที่', () => {
    expect(buildCalendar([day(0, 10), day(1, 10), day(2, 11)]).leaves.map((leaf) => leaf.slide)).toEqual([0, 2])
    const tour = [day(0, 10), day(1, 11), slide(2, { placeId: 'b' })]
    expect(buildCalendar(tour).leaves.map((leaf) => leaf.slide)).toEqual([0, 2])
  })

  it('รูปที่ไม่มีวันถ่ายไม่ขึ้นใบใหม่ต่อท้ายวันสุดท้าย และใบไม่แต่งเลขวัน', () => {
    const slides = [day(0, 10), slide(1, { takenAt: undefined })]
    expect(buildCalendar(slides).leaves).toHaveLength(1)
    expect(leafText(slides[0])).toEqual({ top: 'เมษายน 2026', big: '10', bottom: 'โตเกียว' })
    expect(leafText(slides[1])).toEqual({ top: '2026', big: 'เม.ย.', bottom: 'โตเกียว' })
  })
})

describe('ท่าใบปฏิทินกับรูป', () => {
  it('ก่อนฉีก รูปแรกของวันอยู่กลางจอแล้ว ฉีกเสร็จใบพ้นจอ', () => {
    const slides = [day(0, 10), day(1, 11)]
    const scene = buildCalendar(slides)
    const { at, duration } = scene.timeline.segments[scene.leaves[1].segment]
    const boxes = endBoxes(scene, slides, view)
    const tearAt = at + duration - TEAR
    expect(photoPose(scene, slides, 1, tearAt, view, boxes)).toMatchObject({ x: 720, opacity: 1 })
    expect(leafPose(scene, 1, tearAt, view)).toMatchObject({ opacity: 1, sheet: { x: -0, y: 0, tilt: 0 } })
    const middle = leafPose(scene, 1, tearAt + TEAR / 2, view)
    expect(middle.opacity).toBe(1) // ยังทึบกลางการฉีก
    expect(Math.abs(middle.sheet.tilt)).toBeLessThan(90) // ไม่เห็นด้านหลังกระดาษ
    expect(leafPose(scene, 1, at + duration - 0.001, view).sheet.y).toBeGreaterThan(view.height)
    expect(leafPose(scene, 1, at + duration, view).opacity).toBe(0)
  })

  it('รูปถัดไปในวันเดียวกันเลื่อนทับ ใบล่างยังอยู่ วันใหม่มาใบของวันก่อนเลื่อนออก', () => {
    const slides = [day(0, 10), day(1, 10), day(2, 11)]
    const scene = buildCalendar(slides)
    const boxes = endBoxes(scene, slides, view)
    const second = scene.photos[1].enterAt + SLIDE
    expect(photoPose(scene, slides, 0, second, view, boxes)).toMatchObject({ x: 720, opacity: 1 })
    const next = scene.photos[2].enterAt + SLIDE
    expect(photoPose(scene, slides, 0, next, view, boxes).opacity).toBe(0)
    expect(photoPose(scene, slides, 1, next, view, boxes).opacity).toBe(0)
    expect(photoPose(scene, slides, 0, LEAD / 2, view, boxes).opacity).toBe(0)
  })

  it('โน้ตพลิกแล้วพลิกกลับ ไม่มีโน้ตไม่พลิก', () => {
    const notes = [slide(0, { note: 'ตื่นตีห้า' })]
    const scene = buildCalendar(notes)
    const { at, duration } = scene.timeline.segments[1]
    const boxes = endBoxes(scene, notes, view)
    const turnAt = (time: number) => photoPose(scene, notes, 0, time, view, boxes).turn
    expect(turnAt(at)).toBe(0)
    expect(turnAt(at + duration / 2)).toBeCloseTo(180)
    expect(turnAt(at + duration - 0.01)).toBeCloseTo(0)
    expect(duration).toBeGreaterThan(buildCalendar([slide(0)]).timeline.segments[1].duration)
  })

  it.each([
    [1, 1],
    [14, 3],
    [40, 1],
    [40, 7],
  ])('ภาพรวม %i รูป %i ที่ ทุกช่องอยู่ในจอ รูปลงช่องของตัวเอง', (count, places) => {
    const slides = many(count, places)
    const scene = buildCalendar(slides)
    const boxes = endBoxes(scene, slides, view)
    expect(boxes).toHaveLength((scene.spread.isPiles ? places : Math.min(count, SPREAD_LIMIT)) + 1)
    for (const { x, y, w, h } of boxes) {
      expect(x - w / 2).toBeGreaterThanOrEqual(0)
      expect(x + w / 2).toBeLessThanOrEqual(view.width)
      expect(y - h / 2).toBeGreaterThan(view.height * 0.12)
      expect(y + h / 2).toBeLessThan(view.height * 0.9)
    }
    const { go } = scene.timeline.segments[scene.endSegment]
    scene.spread.groups.forEach(([index], at) => {
      const pose = photoPose(scene, slides, index, go, view, boxes)
      expect(pose.x).toBeCloseTo(boxes[at].x)
      expect(pose.y).toBeCloseTo(boxes[at].y)
    })
  })
})

describe('ของที่ต้องวาด', () => {
  it('ระหว่างฉายมีไม่กี่ชิ้น กดข้ามไปที่ไหนรูปของช่วงนั้นอยู่ครบ', () => {
    const slides = many(40, 8)
    const scene = buildCalendar(slides)
    let time = 0
    for (let step = 0; step < 100 && time < scene.timeline.total; step += 1) {
      const segment = scene.timeline.segments[segmentAt(scene.timeline, time)]
      if (segment.slide !== undefined) expect(shownPhotos(scene, time)).toContain(segment.slide)
      if (segment.kind === 'title') expect(shownLeaves(scene, time)).toContain(scene.leaves.findIndex((leaf) => scene.timeline.segments[leaf.segment] === segment))
      if (segmentAt(scene.timeline, time) < scene.endSegment - 1) expect(shownPhotos(scene, time).length).toBeLessThanOrEqual(7)
      time = stepTime(scene.timeline, time, 1, () => false)
    }
    expect(time).toBe(scene.timeline.total)
  })
})

describe('ช่วงวันบนใบท้าย', () => {
  it.each([
    [['2026-04-10', '2026-04-10'], { top: 'เมษายน', big: '10', bottom: '2026' }],
    [['2026-04-10', '2026-04-19'], { top: 'เมษายน', big: '10–19', bottom: '2026' }],
    [['2026-04-30', '2026-06-02'], { top: '', big: 'เม.ย. – มิ.ย.', bottom: '2026' }],
    [['2025-12-31', '2026-01-01'], { top: '', big: 'ธ.ค. – ม.ค.', bottom: '2025 – 2026' }],
  ])('%s', (dates, text) => {
    expect(datesText(dates.map((date, index) => slide(index, { takenAt: `${date}T09:00:00` })))).toEqual(text)
  })

  it('ไม่มีวันถ่ายเลยใช้เดือนของสถานที่', () => {
    expect(datesText([slide(0, { takenAt: undefined }), slide(1, { takenAt: undefined, month: 7 })])).toEqual({ top: '', big: 'เม.ย. – ก.ค.', bottom: '2026' })
  })

  it('มีวันถ่ายบางรูป นับเดือนของสถานที่ที่ไม่มีวันถ่ายด้วย', () => {
    expect(datesText([slide(0, { takenAt: '2026-05-10T09:00:00', month: 5 }), slide(1, { takenAt: undefined, month: 12 })])).toEqual({ top: '', big: 'พ.ค. – ธ.ค.', bottom: '2026' })
  })
})

import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import {
  buildScrapbook, endBoxes, LAND, mountPose, mountSize, namePose, paperHeight, PER_PAGE, sheetBox, sheetPose, shownPages, slotBoxes, TURN,
} from './slideshow-scrapbook'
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
    width: [1600, 800, 4000][index % 3],
    height: [1067, 1600, 1000][index % 3],
    ...extra,
  }
}
// counts คือจำนวนรูปของแต่ละที่
const placesOf = (counts: number[]) => {
  let next = 0
  return counts.flatMap((count, place) => Array.from({ length: count }, () => slide(next++, { placeId: `place${place}` })))
}

describe('เส้นเวลาอัลบั้ม', () => {
  it.each([[[1]], [[4, 1, 2]], [[40]], [[5, 5, 5, 5, 5, 5, 5, 5]]])('ที่ละ %j รูป ช่วงต่อกันไม่มีรู จุดที่กดข้ามอยู่ในช่วงของตัวเอง', (counts) => {
    const slides = placesOf(counts)
    const { timeline } = buildScrapbook(slides)
    let at = 0
    for (const segment of timeline.segments) {
      expect(segment.at).toBeCloseTo(at)
      expect(segment.go).toBeGreaterThanOrEqual(segment.at)
      expect(segment.go).toBeLessThan(segment.at + segment.duration)
      at += segment.duration
    }
    expect(timeline.segments.filter((segment) => segment.slide !== undefined).map((segment) => segment.slide)).toEqual([...slides.keys()])
    expect(timeline.segments.filter((segment) => segment.kind === 'title')).toHaveLength(counts.length)
  })

  it.each([
    [1, [1]],
    [4, [4]],
    [5, [3, 2]],
    [9, [3, 3, 3]],
  ])('%i รูปในที่เดียวแบ่งแผ่นละ %j', (count, sizes) => {
    const { pages } = buildScrapbook(placesOf([count]))
    expect(pages.map((page) => page.slides.length)).toEqual(sizes)
    expect(Math.max(...pages.map((page) => page.slides.length))).toBeLessThanOrEqual(PER_PAGE)
    expect(pages.map((page) => page.isIntro)).toEqual(sizes.map((_, at) => at === 0))
  })

  it('เปลี่ยนที่ขึ้นแผ่นใหม่เสมอ', () => {
    expect(buildScrapbook(placesOf([2, 1, 6])).pages.map((page) => page.slides)).toEqual([[0, 1], [2], [3, 4, 5], [6, 7, 8]])
  })
})

describe('ท่าแผ่นกับรูป', () => {
  it('แผ่นพลิกรอบขอบซ้ายครึ่งรอบแล้วหายไป แผ่นถัดไปรออยู่ข้างใต้', () => {
    const scene = buildScrapbook(placesOf([2, 2]))
    const [first, second] = scene.pages
    expect(sheetPose(first, first.turnAt, view)).toMatchObject({ opacity: 1, angle: -0 })
    expect(sheetPose(first, first.turnAt + TURN / 2, view).opacity).toBe(1) // ยังทึบกลางการพลิก
    expect(sheetPose(first, first.turnAt + TURN / 2, view).angle).toBeCloseTo(-90)
    expect(sheetPose(first, first.turnAt + TURN + 0.01, view).opacity).toBe(0)
    expect(sheetPose(second, first.turnAt + TURN / 2, view)).toMatchObject({ opacity: 1, x: -0 })
    expect(shownPages(scene, first.turnAt + TURN / 2)).toEqual([0, 1, 2])
    expect(shownPages(scene, first.turnAt + TURN + 0.01)).toEqual([1, 2])
  })

  it('รูปลงเต็มแผ่นแล้วย่อเข้าช่องของตัวเอง มุมเสียบหลังรูปลง', () => {
    const slides = placesOf([3])
    const scene = buildScrapbook(slides)
    const slots = slotBoxes(scene.pages[0], slides, view)
    const { landAt, shrinkAt } = scene.photos[1]
    const poseAt = (time: number) => mountPose(scene, slides, 1, time, view, slots)
    expect(poseAt(landAt - 0.01).opacity).toBe(0)
    expect(poseAt(landAt + 0.3)).toMatchObject({ opacity: 1, corners: 0 })
    expect(poseAt(landAt + LAND + 0.1)).toMatchObject({ scale: 1, corners: 1 })
    const settled = poseAt(shrinkAt + 0.6)
    expect(settled.x).toBeCloseTo(slots[1].x)
    expect(settled.y).toBeCloseTo(slots[1].y)
    expect(settled.scale).toBeLessThan(1)
    expect(settled.caption).toBe(0)
    expect(scene.photos[2].landAt).toBeGreaterThanOrEqual(shrinkAt + 0.6) // ใบใหม่ลงหลังใบเก่าเข้าช่อง
  })

  it('แผ่นที่มีรูปเดียวไม่ย่อ', () => {
    const slides = placesOf([1])
    const scene = buildScrapbook(slides)
    const slots = slotBoxes(scene.pages[0], slides, view)
    expect(mountPose(scene, slides, 0, scene.timeline.segments[scene.endSegment].at, view, slots).scale).toBe(1)
  })

  it('โน้ตพลิกแล้วพลิกกลับก่อนรูปย่อ', () => {
    const slides = [slide(0, { note: 'ตื่นตีห้า' }), slide(1)]
    const scene = buildScrapbook(slides)
    const slots = slotBoxes(scene.pages[0], slides, view)
    const { landAt, shrinkAt } = scene.photos[0]
    const turnAt = (time: number) => mountPose(scene, slides, 0, time, view, slots).turn
    expect(turnAt(landAt + LAND)).toBe(0)
    expect(turnAt((landAt + shrinkAt) / 2)).toBeCloseTo(180)
    expect(turnAt(shrinkAt - 0.01)).toBeCloseTo(0)
    expect(turnAt(shrinkAt + 0.1)).toBe(0)
  })

  it('ชื่อที่อยู่กลางแผ่นตอนเปิด ขึ้นไปเป็นหัวแผ่นเมื่อรูปแรกลง แผ่นถัดไปของที่เดิมเป็นหัวแผ่นเลย', () => {
    const scene = buildScrapbook(placesOf([5]))
    expect(namePose(scene, scene.pages[0], 1)).toBe(0)
    expect(namePose(scene, scene.pages[0], scene.photos[0].landAt + 0.6)).toBe(1)
    expect(namePose(scene, scene.pages[1], 0)).toBe(1)
  })

  it.each([
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [390, 844],
    [768, 1024],
    [844, 390],
  ])('จอ %ix%i รูปใหญ่กับช่องอยู่ในแผ่น', (width, height) => {
    const screen = { width, height }
    const sheet = sheetBox(screen)
    const slides = placesOf([3])
    const scene = buildScrapbook(slides)
    const slots = slotBoxes(scene.pages[0], slides, screen)
    slides.forEach((each, index) => {
      const { w } = mountSize(each, screen)
      const paper = paperHeight(mountSize(each, screen))
      const { x, y } = mountPose(scene, slides, index, scene.photos[index].landAt + LAND, screen, slots)
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(sheet.w)
      expect(y - paper / 2).toBeGreaterThan(sheet.h * 0.08)
      expect(y + paper / 2).toBeLessThan(sheet.h)
    })
    for (const { x, y, w, h } of slots) {
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(sheet.w)
      expect(y + h / 2).toBeLessThan(sheet.h)
    }
  })
})

describe('ของที่ต้องวาดและแผ่นจบ', () => {
  it('กดข้ามไปที่ไหน แผ่นของรูปนั้นอยู่ครบ ไม่เกินสามแผ่น', () => {
    const slides = placesOf([5, 5, 5, 5, 5, 5, 5, 5])
    const scene = buildScrapbook(slides)
    let time = 0
    for (let step = 0; step < 100 && time < scene.timeline.total; step += 1) {
      const { slide: index } = scene.timeline.segments[segmentAt(scene.timeline, time)]
      const pages = shownPages(scene, time)
      if (index !== undefined) expect(pages).toContain(scene.photos[index].page)
      expect(pages.length).toBeLessThanOrEqual(3)
      time = stepTime(scene.timeline, time, 1, () => false)
    }
    expect(time).toBe(scene.timeline.total)
    expect(shownPages(scene, scene.timeline.total)).toEqual([scene.pages.length])
  })

  it.each([[[1]], [[7, 7]], [[40]], [[5, 5, 5, 5, 5, 5, 5]]])('ที่ละ %j รูป แผ่นจบวางทุกช่องอยู่ในแผ่น', (counts) => {
    const slides = placesOf(counts)
    const scene = buildScrapbook(slides)
    const sheet = sheetBox(view)
    const boxes = endBoxes(scene, slides, view)
    expect(boxes).toHaveLength(scene.spread.isPiles ? counts.length : Math.min(slides.length, SPREAD_LIMIT))
    for (const { x, y, w, h } of boxes) {
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(sheet.w)
      expect(y - h / 2).toBeGreaterThan(sheet.h * 0.14)
      expect(y + h / 2).toBeLessThan(sheet.h)
    }
  })

  it.each([
    [390, 844],
    [360, 740],
    [844, 390],
  ])('มือถือ %ix%i แผ่นจบไม่ทับสรุปกับปุ่ม', (width, height) => {
    const screen = { width, height }
    const sheet = sheetBox(screen)
    for (const counts of [[5], [40], [5, 5, 5, 5, 5, 5, 5]]) {
      const slides = placesOf(counts)
      const scene = buildScrapbook(slides)
      for (const { x, y, w, h } of endBoxes(scene, slides, screen)) {
        expect(x - w / 2).toBeGreaterThan(0)
        expect(x + w / 2).toBeLessThan(sheet.w)
        expect(sheet.y + y - h / 2).toBeGreaterThan(40)
        expect(sheet.y + y + h / 2).toBeLessThan(height - 66)
      }
    }
  })
})

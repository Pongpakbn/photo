import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { buildPostcards, cardSize, MOVE, poseAt, shownCards } from './slideshow-postcard'
import { isTall, SPREAD_LIMIT } from './slideshow-spread'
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
    width: 1600,
    height: 1067,
    ...extra,
  }
}
const many = (count: number, places = 1) => Array.from({ length: count }, (_, index) => slide(index, { placeId: `place${Math.floor((index * places) / count)}` }))

describe('เส้นเวลาโปสการ์ด', () => {
  it.each([
    [1, 1],
    [100, 1],
    [12, 3],
    [100, 7],
  ])('%i รูป %i ที่ ช่วงต่อกันไม่มีรู การ์ดทักทายที่ละใบ', (count, places) => {
    const slides = many(count, places)
    const { timeline, cards } = buildPostcards(slides)
    let at = 0
    for (const segment of timeline.segments) {
      expect(segment.at).toBeCloseTo(at)
      expect(segment.go).toBeGreaterThanOrEqual(segment.at)
      expect(segment.go).toBeLessThan(segment.at + segment.duration)
      at += segment.duration
    }
    expect(timeline.total).toBeCloseTo(at)
    expect(cards.filter((card) => card.kind === 'greet')).toHaveLength(places)
    expect(timeline.segments.filter((segment) => segment.slide !== undefined).map((segment) => segment.slide)).toEqual([...slides.keys()])
  })

  it('ภาพรวม: รูปน้อยแผ่ทุกใบ รูปเยอะหลายที่เป็นกองต่อที่ รูปเยอะที่เดียวเลือกกระจาย', () => {
    expect(buildPostcards(many(10, 2)).spread).toMatchObject({ isPiles: false })
    expect(buildPostcards(many(10, 2)).spread.groups).toHaveLength(10)
    const piles = buildPostcards(many(100, 7)).spread
    expect(piles.isPiles).toBe(true)
    expect(piles.groups).toHaveLength(7)
    const one = buildPostcards(many(100)).spread
    expect(one.isPiles).toBe(false)
    expect(one.groups).toHaveLength(SPREAD_LIMIT)
  })

  it('ปิดโน้ตไม่พลิกและช่วงสั้นกว่า เปิดโน้ตพลิกไปแล้วพลิกกลับ', () => {
    const off = buildPostcards([slide(0)])
    const notes = [slide(0, { note: 'ร้านนี้ปิดเร็ว' })]
    const on = buildPostcards(notes)
    expect(on.timeline.segments[1].duration).toBeGreaterThan(off.timeline.segments[1].duration)
    const { at, duration } = on.timeline.segments[1]
    const turnAt = (time: number) => poseAt(on, notes, 1, time, view).turn
    expect(turnAt(at + MOVE)).toBe(0)
    expect(turnAt(at + duration / 2)).toBeCloseTo(180)
    expect(turnAt(at + duration - 0.01)).toBeCloseTo(0)
    const { at: from, duration: long } = off.timeline.segments[1]
    expect(poseAt(off, [slide(0)], 1, from + long / 2, view).turn).toBe(0)
  })

  it('กดข้ามลงตอนการ์ดเข้าที่ ใบก่อนไปอยู่กองซ้าย', () => {
    const slides = many(3)
    const scene = buildPostcards(slides)
    const time = stepTime(scene.timeline, scene.timeline.segments[1].go, 1, () => false)
    expect(segmentAt(scene.timeline, time)).toBe(2)
    expect(poseAt(scene, slides, 2, time, view)).toMatchObject({ x: 720, opacity: 1 })
    expect(poseAt(scene, slides, 1, time, view).x).toBeLessThan(400)
    expect(poseAt(scene, slides, 3, time, view).opacity).toBe(0)
  })

  it('จอตั้ง รูปกว้างเกือบเต็มจอ กองของใบก่อนอยู่ข้างบน', () => {
    const phone = { width: 390, height: 844 }
    const slides = many(3)
    const scene = buildPostcards(slides)
    const time = stepTime(scene.timeline, scene.timeline.segments[1].go, 1, () => false)
    expect(cardSize(scene.cards[2], slides[1], phone).w).toBeGreaterThan(phone.width * 0.85)
    expect(poseAt(scene, slides, 2, time, phone)).toMatchObject({ x: 195, y: 422, opacity: 1 })
    expect(poseAt(scene, slides, 1, time, phone).y).toBeLessThan(200)
  })

  it.each([
    [1440, 900],
    [390, 844],
    [844, 390],
    [768, 1024],
  ])('จบแล้วใบในภาพรวมอยู่ในจอทุกใบ รวมที่ที่เลื่อนออกไปแล้ว จอ %i x %i', (width, height) => {
    const view = { width, height }
    for (const slides of [many(20, 4), many(100, 7), many(100)]) {
      const scene = buildPostcards(slides)
      for (const index of scene.spread.groups.flat()) {
        const pose = poseAt(scene, slides, index, scene.timeline.total, view)
        const size = cardSize(scene.cards[index], slides[scene.cards[index].slide], view)
        expect(pose.opacity).toBe(1)
        expect(pose.x - (size.w * pose.scale) / 2).toBeGreaterThan(-4)
        expect(pose.x + (size.w * pose.scale) / 2).toBeLessThan(view.width + 4)
        expect(pose.y + (size.h * pose.scale) / 2).toBeLessThan(view.height)
        expect(shownCards(scene, scene.timeline.total)).toContain(index)
      }
    }
  })

  it('ใบที่จมในกองไม่โผล่กลับมาตอนเตรียมภาพรวม', () => {
    const slides = many(12)
    const scene = buildPostcards(slides)
    const last = scene.timeline.segments[scene.endSegment - 1]
    expect(shownCards(scene, last.go)).toContain(1)
    expect(poseAt(scene, slides, 1, last.go, view).opacity).toBe(0)
    expect(poseAt(scene, slides, 1, scene.timeline.total, view).opacity).toBe(1)
  })

  it('การ์ดใน DOM ไม่โตตามจำนวนรูป', () => {
    const scene = buildPostcards(many(100))
    for (const segment of scene.timeline.segments.slice(0, -2)) expect(shownCards(scene, segment.go).length).toBeLessThanOrEqual(8)
  })

  it('รูปทุกสัดส่วนอยู่ในการ์ด ไม่ถูกยืดหรือตัด', () => {
    for (const [width, height] of [[4000, 3000], [3000, 4000], [6000, 1500], [1000, 1000]]) {
      for (const screen of [view, { width: 1024, height: 768 }, { width: 1920, height: 1080 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) {
        const size = cardSize({ kind: 'photo', slide: 0, place: 0, segment: 1 }, slide(0, { width, height }), screen)
        expect(size.pic.w / size.pic.h).toBeCloseTo(width / height, 1)
        expect(size.pic.w).toBeLessThanOrEqual(size.w)
        expect(size.pic.h).toBeLessThanOrEqual(size.h)
        expect(size.h).toBeLessThan(screen.height * 0.8)
        expect(size.w).toBeLessThan(screen.width * (isTall(screen) ? 0.95 : 0.7))
      }
    }
  })
})

import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { advance, sameMoment, segmentAt, stepTime } from './slideshow-timeline'
import { buildTableScene, cameraAt, cardPose, drawnTables, splitTables, TABLE_LIMIT, viewOf } from './slideshow-table'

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
const day = (number: number) => `2026-04-${String(number).padStart(2, '0')}T10:00:00`
// แต่ละเลขคือจำนวนรูปของวันหนึ่ง
const trip = (...days: number[]) =>
  days.flatMap((count, at) => Array.from({ length: count }, () => day(at + 1))).map((takenAt, index) => slide(index, { takenAt }))
const sizes = (slides: Slide[]) => splitTables(slides).map((table) => table.slides.length)

describe('แบ่งโต๊ะ', () => {
  it.each([1, 8, 9, 40, 100])('%i รูป ครบ เรียงถูก โต๊ะละไม่เกิน 8 ไม่มีโต๊ะรูปเดียว', (count) => {
    const slides = Array.from({ length: count }, (_, index) => slide(index))
    const tables = splitTables(slides)
    expect(tables.flatMap((table) => table.slides)).toEqual([...slides.keys()])
    for (const table of tables) {
      expect(table.slides.length).toBeLessThanOrEqual(TABLE_LIMIT)
      if (count > 1) expect(table.slides.length).toBeGreaterThan(1)
    }
    expect(tables.map((table) => table.isFirstOfPlace)).toEqual(tables.map((_, at) => at === 0))
  })

  it('ตัดที่วันใหม่ก่อน', () => {
    expect(sizes(trip(5, 4, 3))).toEqual([5, 7])
    expect(sizes(trip(6, 6, 2))).toEqual([6, 8])
  })

  it('วันเดียวเกิน 8 ตัดตามจำนวน เศษรวมกับวันถัดไปได้', () => {
    expect(sizes(trip(2, 11, 3))).toEqual([2, 8, 6])
  })

  it('โต๊ะรูปเดียวย้ายไปรวมหรือยืมจากโต๊ะข้างๆ', () => {
    expect(sizes(trip(9))).toEqual([7, 2])
    expect(sizes(trip(1, 8))).toEqual([2, 7])
    expect(sizes(trip(8, 1, 8))).toEqual([7, 2, 8])
    expect(sizes(trip(7, 8, 1))).toEqual([7, 7, 2])
    expect(sizes(trip(1, 9))).toEqual([2, 8])
  })

  it('คนละที่คนละโต๊ะ ที่ที่มีรูปเดียวอยู่โต๊ะของตัวเอง', () => {
    const slides = [slide(0), slide(1, { placeId: 'b' }), slide(2, { placeId: 'c' }), slide(3, { placeId: 'c' })]
    expect(splitTables(slides)).toEqual([
      { slides: [0], isFirstOfPlace: true },
      { slides: [1], isFirstOfPlace: true },
      { slides: [2, 3], isFirstOfPlace: true },
    ])
  })
})

const shapes = [
  { width: 1600, height: 1067 },
  { width: 1067, height: 1600 },
  { width: 1200, height: 1200 },
  { width: 3000, height: 900 },
  { width: 900, height: 2000 },
]

describe('จัดการ์ดบนโต๊ะ', () => {
  const slides = Array.from({ length: 20 }, (_, index) => slide(index, shapes[index % shapes.length]))
  const scene = buildTableScene(slides)

  it('ช่องรูปสัดส่วนตรงกับรูปจริงและอยู่ในการ์ด', () => {
    for (const card of scene.tables.flatMap((table) => table.cards)) {
      if (card.isTitle) continue
      const { width, height } = slides[card.slide]
      expect(card.pic.w / card.pic.h).toBeCloseTo(width / height)
      expect(card.pic.w + 8).toBeLessThanOrEqual(card.w + 1e-9)
      expect(card.pic.h + 18).toBeCloseTo(card.h)
      expect(card.w).toBeGreaterThanOrEqual(58)
    }
  })

  it('การ์ดชื่อมีเฉพาะโต๊ะแรก ภาพรวมมีท้ายทุกโต๊ะ ฉากจบดูโต๊ะสุดท้าย', () => {
    const kinds = scene.timeline.segments.map((segment) => segment.kind)
    expect(kinds.filter((kind) => kind === 'title')).toHaveLength(1)
    expect(kinds.filter((kind) => kind === 'wide')).toHaveLength(scene.tables.length)
    expect(scene.shots.at(-1)).toEqual({ table: scene.tables.length - 1 })
  })

  it('จังหวะของแต่ละช่วง ข้อความยาวได้เวลาอ่านเพิ่มแต่มีเพดาน', () => {
    const { segments } = buildTableScene([slide(0), slide(1, { caption: 'ก' }), slide(2, { caption: 'ข'.repeat(200), note: 'ค' })]).timeline
    expect(segments.map((segment) => Number(segment.duration.toFixed(1)))).toEqual([1.8, 2.4, 1.9, 2.2, 7.2, 1.7, 4.2])
  })

  it('จอใดก็ตาม การ์ดที่กำลังดูอยู่กลางจอและไม่สูงล้น', () => {
    for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080], [1024, 1300]]) {
      const view = viewOf(width, height)
      for (const [index, { at, duration }] of scene.timeline.segments.entries()) {
        const shot = scene.shots[index]
        if (shot.card === undefined) continue
        const card = scene.tables[shot.table].cards[shot.card]
        const camera = cameraAt(scene, at + duration - 0.001, view)
        expect(card.h * view.unit * camera.zoom).toBeLessThanOrEqual(height * 0.96)
        expect(card.w * view.unit * camera.zoom).toBeLessThanOrEqual(width * 0.9)
        expect(Math.abs(camera.x - card.x)).toBeLessThan(1.6)
      }
    }
  })

  it('กล้องต่อเนื่องทุกรอยต่อของช่วง', () => {
    const view = viewOf(1440, 900)
    for (const { at } of scene.timeline.segments.slice(1)) {
      const before = cameraAt(scene, at - 0.0001, view)
      const after = cameraAt(scene, at + 0.0001, view)
      expect(after.x).toBeCloseTo(before.x, 1)
      expect(after.y).toBeCloseTo(before.y, 1)
      expect(after.zoom).toBeCloseTo(before.zoom, 2)
    }
  })
})

describe('โต๊ะที่วาด', () => {
  const scene = buildTableScene(Array.from({ length: 40 }, (_, index) => slide(index)))

  it('ไม่เกิน 2 โต๊ะ และมีโต๊ะของช่วงปัจจุบันเสมอ', () => {
    for (let time = 0; time <= scene.timeline.total; time += 0.1) {
      const drawn = drawnTables(scene, time)
      expect(drawn.length).toBeLessThanOrEqual(2)
      expect(drawn).toContain(scene.shots[segmentAt(scene.timeline, time)].table)
    }
    expect(drawnTables(scene, scene.timeline.total)).toEqual([scene.tables.length - 1])
  })

  it('โต๊ะเก่ายังอยู่จนกล้องออกมาพ้น', () => {
    const start = scene.timeline.segments[scene.shots.findIndex((shot) => shot.table === 1)].at
    expect(drawnTables(scene, start)).toEqual([0, 1])
    expect(drawnTables(scene, start + 2)).toEqual([1, 2])
  })
})

describe('การ์ดตกลงโต๊ะ', () => {
  const slides = [slide(0), slide(1, { note: 'โน้ต' })]
  const scene = buildTableScene(slides)
  const card = scene.tables[0].cards[2]
  const segment = scene.timeline.segments[card.segment]

  it('ยังไม่ถึงคิวมองไม่เห็น แล้วตกลงมานิ่ง', () => {
    expect(cardPose(card, segment, segment.at, true).opacity).toBe(0)
    expect(cardPose(card, segment, segment.at + card.wait + 0.2, true).up).toBeGreaterThan(0.5)
    const landed = cardPose(card, segment, segment.at + card.wait + 2, false)
    expect(landed).toMatchObject({ opacity: 1, up: 0, turn: 0 })
    expect(landed.rotate).toBeCloseTo(card.rot)
  })

  it('มีโน้ตพลิกไปแล้วพลิกกลับก่อนจบช่วง', () => {
    expect(cardPose(card, segment, segment.at + 4.5, true).turn).toBeCloseTo(180)
    expect(cardPose(card, segment, segment.at + segment.duration, true).turn).toBeCloseTo(0)
  })

  it('ใช้กับนาฬิกากลางได้ เล่นจนจบรูปครบ ข้ามและเปิดปิดโน้ตอยู่รูปเดิม', () => {
    const { timeline } = scene
    const seen: number[] = []
    let time = 0
    for (let frame = 0; time < timeline.total && frame < 10_000; frame += 1) {
      time = advance(timeline, time, 1 / 60, () => 'ready')
      const current = timeline.segments[segmentAt(timeline, time)].slide
      if (current !== undefined && seen.at(-1) !== current) seen.push(current)
    }
    expect(seen).toEqual([0, 1])
    const second = stepTime(timeline, stepTime(timeline, stepTime(timeline, 0, 1, () => false), 1, () => false), 1, () => false)
    const closed = buildTableScene(slides.map((each) => ({ ...each, note: undefined }))).timeline
    expect(closed.segments[segmentAt(closed, sameMoment(timeline, closed, second))].slide).toBe(1)
  })
})

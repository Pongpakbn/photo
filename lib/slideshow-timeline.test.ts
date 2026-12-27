import { describe, expect, it } from 'vitest'
import { advance, imageWindow, MAX_STEP, sameMoment, segmentAt, slideAt, stepTime, timeOfSlide, toTimeline, type SlideState, type Timeline } from './slideshow-timeline'

// ฉากทดลอง: เปิด การ์ดชื่อ รูปเรียงกัน ภาพรวม จบ
function trial(count: number, photoSeconds = 3): Timeline {
  return toTimeline([
    { kind: 'intro', duration: 2 },
    { kind: 'title', duration: 4 },
    ...Array.from({ length: count }, (_, slide) => ({ kind: 'photo' as const, slide, duration: photoSeconds })),
    { kind: 'wide', duration: 3 },
    { kind: 'end', duration: 4 },
  ])
}

const ready = () => 'ready' as const
const none = () => false

// เล่นจากต้นจนจบทีละเฟรม คืนลำดับรูปที่ผ่าน
function play(timeline: Timeline, stateOf: (slide: number) => SlideState = ready) {
  const seen: number[] = []
  let time = 0
  for (let frame = 0; time < timeline.total && frame < 100_000; frame += 1) {
    time = advance(timeline, time, 1 / 60, stateOf)
    const { slide } = timeline.segments[segmentAt(timeline, time)]
    if (slide !== undefined && seen.at(-1) !== slide) seen.push(slide)
  }
  return { time, seen }
}

describe.each([1, 100])('เส้นเวลา %i รูป', (count) => {
  const timeline = trial(count)
  const { segments, total } = timeline

  it('ช่วงต่อกันไม่มีรู', () => {
    expect(segments[0].at).toBe(0)
    segments.slice(1).forEach((segment, index) => expect(segment.at).toBeCloseTo(segments[index].at + segments[index].duration))
    expect(segments.at(-1)!.at + segments.at(-1)!.duration).toBeCloseTo(total)
  })

  it('หาช่วงจากเวลาถูกทุกขอบ', () => {
    segments.forEach((segment, index) => {
      expect(segmentAt(timeline, segment.at)).toBe(index)
      expect(segmentAt(timeline, segment.at + segment.duration - 0.001)).toBe(index)
    })
    expect(segmentAt(timeline, -1)).toBe(0)
    expect(segmentAt(timeline, total)).toBe(segments.length - 1)
  })

  it('กดข้ามไปทีละช่วงจนจบ แล้วย้อนกลับถึงต้น', () => {
    let time = 0
    const forward = segments.slice(1).map(() => (time = stepTime(timeline, time, 1, none)))
    expect(forward).toEqual(segments.slice(1).map((segment) => segment.go))
    expect(stepTime(timeline, time, 1, none)).toBe(total)
    expect(stepTime(timeline, total, 1, none)).toBe(total)
    const backward = segments.slice(0, -1).map(() => (time = stepTime(timeline, time, -1, none)))
    expect(backward).toEqual(segments.slice(0, -1).map((segment) => segment.go).reverse())
    expect(stepTime(timeline, 0, -1, none)).toBe(0)
  })

  it('เล่นเองจนจบ รูปครบตามลำดับ', () => {
    expect(play(timeline)).toEqual({ time: total, seen: Array.from({ length: count }, (_, index) => index) })
  })
})

describe('ย้อน', () => {
  const timeline = trial(3)

  it('ผ่านจุดเริ่มเกิน 1.4 วินาทีแล้วเริ่มช่วงเดิมใหม่ ไม่เกินย้อนไปช่วงก่อน', () => {
    const start = timeOfSlide(timeline, 1)
    expect(stepTime(timeline, start + 2, -1, none)).toBe(start)
    expect(stepTime(timeline, start + 1, -1, none)).toBe(timeOfSlide(timeline, 0))
  })

  it('จบแล้วย้อนกลับไปรูปสุดท้าย', () => {
    expect(stepTime(timeline, timeline.total, -1, none)).toBe(timeOfSlide(timeline, 2))
    expect(stepTime(timeline, timeline.total, -1, (slide) => slide === 2)).toBe(timeOfSlide(timeline, 1))
  })
})

describe('รูปยังไม่มา', () => {
  const timeline = trial(3)
  const boundary = timeOfSlide(timeline, 1)

  it('เวลาหยุดรอก่อนถึงใบนั้น และเดินต่อเมื่อมา', () => {
    let isLoaded = false
    const stateOf = (slide: number) => (slide === 1 && !isLoaded ? ('waiting' as const) : ('ready' as const))
    let time = 0
    for (let frame = 0; frame < 2000; frame += 1) time = advance(timeline, time, 1 / 60, stateOf)
    expect(time).toBeCloseTo(boundary, 2)
    expect(time).toBeLessThan(boundary)
    expect(timeline.segments[segmentAt(timeline, time)].slide).toBe(0)
    isLoaded = true
    for (let frame = 0; frame < 3; frame += 1) time = advance(timeline, time, 1 / 60, stateOf)
    expect(time).toBeGreaterThan(boundary)
  })

  it('กดข้ามไปที่ใบที่ยังไม่มา เวลาค้างที่จุดเริ่มของใบนั้น', () => {
    expect(advance(timeline, boundary, 1 / 60, () => 'waiting')).toBe(boundary)
  })
})

describe('รูปที่ถูกลบ', () => {
  const timeline = trial(4)
  const gone = (slide: number) => slide === 1 || slide === 2

  it('เล่นเองข้ามไป', () => {
    const { seen, time } = play(timeline, (slide) => (gone(slide) ? 'missing' : 'ready'))
    expect(seen).toEqual([0, 3])
    expect(time).toBe(timeline.total)
  })

  it('กดข้ามและย้อนก็ข้ามไป', () => {
    expect(stepTime(timeline, timeOfSlide(timeline, 0), 1, gone)).toBe(timeOfSlide(timeline, 3))
    expect(stepTime(timeline, timeOfSlide(timeline, 3), -1, gone)).toBe(timeOfSlide(timeline, 0))
  })

  it('ใบถัดจากที่ถูกลบยังไม่มา เวลาหยุดรอก่อนถึง', () => {
    const stateOf = (slide: number) => (gone(slide) ? ('missing' as const) : slide === 3 ? ('waiting' as const) : ('ready' as const))
    let time = 0
    for (let frame = 0; frame < 2000; frame += 1) time = advance(timeline, time, 1 / 60, stateOf)
    expect(time).toBeLessThan(timeOfSlide(timeline, 1))
    expect(timeline.segments[segmentAt(timeline, time)].slide).toBe(0)
  })

  it('ใบสุดท้ายถูกลบก็ยังเล่นถึงจบ', () => {
    const only = toTimeline([{ kind: 'photo', slide: 0, duration: 3 }])
    expect(advance(only, 0, 1 / 60, () => 'missing')).toBe(only.total)
  })
})

it('เฟรมที่มาช้าไม่ทำให้เวลากระโดดเกินหนึ่งก้าว', () => {
  expect(advance(trial(1), 0, 5, ready)).toBe(MAX_STEP)
  expect(advance(trial(1), 0, 5, ready, 2)).toBe(MAX_STEP * 2)
})

it('รูปที่กำลังดู: การ์ดชื่อนับรูปถัดไป ภาพรวมกับฉากจบนับรูปที่เพิ่งผ่าน', () => {
  const timeline = toTimeline([
    { kind: 'title', duration: 1 },
    { kind: 'photo', slide: 0, duration: 1 },
    { kind: 'wide', duration: 1 },
    { kind: 'title', duration: 1 },
    { kind: 'photo', slide: 1, duration: 1 },
    { kind: 'end', duration: 1 },
  ])
  expect(timeline.segments.map((_, index) => slideAt(timeline, index))).toEqual([0, 0, 0, 1, 1, 1])
})

describe('เส้นเวลาเปลี่ยนระหว่างฉาย', () => {
  const short = trial(3)
  const long = trial(3, 6.6)

  it('อยู่ช่วงเดิม', () => {
    short.segments.forEach((segment, index) => expect(sameMoment(short, long, segment.at + 0.5)).toBe(long.segments[index].go))
    expect(sameMoment(short, long, short.total)).toBe(long.total)
  })

  it('ไม่มีช่วงแบบเดียวกันให้อยู่รูปเดิม', () => {
    const plain = toTimeline([
      { kind: 'photo', slide: 0, duration: 1 },
      { kind: 'photo', slide: 1, duration: 1 },
    ])
    expect(sameMoment(long, plain, timeOfSlide(long, 1))).toBe(1)
    expect(sameMoment(long, plain, 0)).toBe(0) // ช่วงเปิดไม่มีในเส้นใหม่ ใช้รูปที่จะดูถัดไป
  })
})

describe('รูปที่ถือไว้', () => {
  it('100 รูป รูปเต็มไม่เกิน 3 ใบทุกตำแหน่ง รูปย่อล่วงหน้า 6 ใบ', () => {
    for (let current = 0; current < 100; current += 1) {
      const { full, thumbs } = imageWindow(current, 100)
      expect(full.length).toBeLessThanOrEqual(3)
      expect(full).toContain(current)
      expect(full.every((index) => thumbs.includes(index))).toBe(true)
      expect(thumbs.filter((index) => index > current)).toHaveLength(Math.min(6, 99 - current))
    }
  })

  it('ชุดเดียวและชุดว่าง', () => {
    expect(imageWindow(0, 1)).toEqual({ full: [0], thumbs: [0] })
    expect(imageWindow(0, 0)).toEqual({ full: [], thumbs: [] })
  })
})

import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { bookBox, buildMagazine, endBoxes, leafPose, MARGIN, photoBox, shownPages, TURN } from './slideshow-magazine'

const view = { width: 1440, height: 900 }
const book = bookBox(view)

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
const placesOf = (counts: number[], extra: Partial<Slide> = {}) => {
  let next = 0
  return counts.flatMap((count, place) => Array.from({ length: count }, () => slide(next++, { placeId: `place${place}`, ...extra })))
}

describe('เส้นเวลานิตยสาร', () => {
  it.each([[[1]], [[4, 1, 2]], [[40]], [Array(40).fill(1)]])('ที่ละ %j รูป ช่วงต่อกัน จุดกดข้ามอยู่ในช่วง และเห็นทุกรูปหนึ่งครั้ง', (counts) => {
    const slides = placesOf(counts)
    const { timeline, pages } = buildMagazine(slides)
    let at = 0
    for (const segment of timeline.segments) {
      expect(segment.at).toBeCloseTo(at)
      expect(segment.go).toBeGreaterThanOrEqual(segment.at)
      expect(segment.go).toBeLessThan(segment.at + segment.duration)
      at += segment.duration
    }
    expect(pages).toHaveLength(timeline.segments.length)
    expect(pages.flatMap((page) => page.slide ?? [])).toEqual([...slides.keys()])
  })

  it('ที่ใหม่มีเรื่องเล่าได้หน้าคั่นบท ไม่มีเรื่องเล่ารูปแรกขึ้นหน้าคั่นบทเลย', () => {
    const kinds = (extra?: Partial<Slide>) => buildMagazine(placesOf([1, 2], extra)).pages.map((page) => `${page.kind}${page.slide ?? ''}`)
    expect(kinds({ placeStory: 'หมอกเต็มดอย' })).toEqual(['cover', 'photo0', 'chapter', 'photo1', 'photo2', 'end'])
    expect(kinds()).toEqual(['cover', 'photo0', 'chapter1', 'photo2', 'end'])
  })

  it('เปิดโน้ตแล้วรูปแนวนอนย่อไปหน้าขวา และได้เวลาอ่านเพิ่ม', () => {
    const plain = buildMagazine([slide(0)])
    const noted = buildMagazine([slide(0, { note: 'ลมแรงมาก' })])
    expect(plain.pages[1].isWide).toBe(true)
    expect(noted.pages[1].isWide).toBe(false)
    expect(noted.timeline.total).toBeGreaterThan(plain.timeline.total)
  })
})

describe('รูปในหน้า', () => {
  it.each([[1024, 768], [1280, 720], [1920, 1080]])('จอ %ix%i รูปไม่ถูกตัด ไม่ล้นหน้า และแนวตั้งไม่ข้ามสัน', (width, height) => {
    const box = bookBox({ width, height })
    expect(box.y + box.h).toBeLessThan(height * 0.9)
    const slides = placesOf([6])
    for (const page of buildMagazine(slides).pages) {
      if (page.slide === undefined) continue
      const photo = slides[page.slide]
      const { x, y, w, h } = photoBox(photo, page, box)
      expect(w / h).toBeCloseTo(photo.width / photo.height)
      // ชนขอบบนกับขอบขวาพอดี รูปที่กินสองหน้าเหลือแถบซ้ายให้คำบรรยาย
      expect(x - w / 2).toBeGreaterThanOrEqual(box.w * (page.isWide ? MARGIN : 0.5) - 0.001)
      expect(x + w / 2).toBeCloseTo(box.w)
      expect(y - h / 2).toBeCloseTo(0)
      expect(y + h / 2).toBeLessThanOrEqual(box.h + 0.001)
    }
  })

  it.each([1, 2, 7, 24, 40])('ภาพท้ายเล่ม %i รูปไม่คร่อมสันและไม่ล้นหน้า', (count) => {
    const slides = placesOf([count])
    const scene = buildMagazine(slides)
    const boxes = endBoxes(scene, slides, book)
    expect(boxes).toHaveLength(scene.spread.groups.length)
    boxes.forEach(({ x, y, w, h }) => {
      expect(Math.abs(x - book.w / 2)).toBeGreaterThan(w / 2)
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(book.w)
      expect(y + h / 2).toBeLessThan(book.h)
    })
  })
})

describe('พลิกหน้า', () => {
  const scene = buildMagazine(placesOf([4]))
  const start = scene.timeline.segments[1].at

  it('กระดาษแผ่นเดียวเห็นทีละด้านตลอดการพลิก ด้านหน้ากับด้านหลังห่างกันครึ่งรอบ', () => {
    for (let step = 0; step <= 20; step += 1) {
      const front = leafPose(scene, 0, 'right', start + (TURN * step) / 20)
      const back = leafPose(scene, 1, 'left', start + (TURN * step) / 20)
      expect(front.isSeen).not.toBe(back.isSeen)
      expect(back.angle - front.angle).toBeCloseTo(180)
    }
  })

  it('ก่อนและหลังพลิกหน้าราบไม่มีเงา', () => {
    expect(leafPose(scene, 0, 'left', 0).shade).toBeCloseTo(0)
    expect(leafPose(scene, 0, 'right', 0)).toMatchObject({ isSeen: true, shade: 0 })
    for (const side of ['left', 'right'] as const) {
      const { angle, isSeen, shade } = leafPose(scene, 1, side, start + TURN)
      expect(angle).toBeCloseTo(0)
      expect(isSeen).toBe(true)
      expect(shade).toBeCloseTo(0)
    }
  })

  it('เก็บเฉพาะหน้าคู่ที่ใช้', () => {
    expect(shownPages(scene, 0)).toEqual([0, 1])
    expect(shownPages(scene, start + TURN / 2)).toEqual([0, 1, 2])
    expect(shownPages(scene, start + TURN + 0.01)).toEqual([1, 2])
    expect(shownPages(scene, scene.timeline.total)).toEqual([scene.pages.length - 1])
  })
})

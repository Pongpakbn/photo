import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { bookBox, buildMagazine, endBoxes, leafPose, photoBoxes, photoSeen, shownPages, stackBoxes, TURN } from './slideshow-magazine'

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
    expect(pages.flatMap((page) => page.slides)).toEqual([...slides.keys()])
    expect(timeline.segments.flatMap((segment) => segment.slide ?? [])).toEqual([...slides.keys()])
    // ทุกหน้าคู่เริ่มพร้อมช่วงใดช่วงหนึ่ง
    for (const page of pages) expect(timeline.segments.some((segment) => Math.abs(segment.at - page.at) < 1e-6)).toBe(true)
  })

  const kinds = (slides: Slide[]) => buildMagazine(slides).pages.map((page) => [page.kind, ...page.slides].join(' '))
  const flat = { width: 1600, height: 1067 }

  it('หน้าคู่ละสองรูป เศษสามใบแนวนอนลงด้วยกัน ที่ใหม่ขึ้นหน้าคั่นบทคู่กับรูปแรก', () => {
    expect(kinds(placesOf([5, 3], flat))).toEqual(['cover', 'photo 0 1', 'photo 2 3 4', 'chapter 5', 'photo 6 7', 'end'])
    expect(kinds(placesOf([3], { width: 800, height: 1600 }))).toEqual(['cover', 'photo 0 1', 'photo 2', 'end'])
  })

  it('รูปที่เปิดโน้ตได้หน้าคู่ของตัวเอง และได้เวลาอ่านเพิ่ม', () => {
    const plain = placesOf([4], flat)
    const noted = plain.map((item, index) => (index === 1 ? { ...item, note: 'ลมแรงมาก' } : item))
    expect(kinds(noted)).toEqual(['cover', 'photo 0', 'photo 1', 'photo 2 3', 'end'])
    expect(buildMagazine(noted).timeline.total).toBeGreaterThan(buildMagazine(plain).timeline.total)
  })

  it('ใบแรกมาพร้อมหน้ากระดาษ ใบถัดไปขึ้นเมื่อถึงช่วงของตัวเอง', () => {
    const scene = buildMagazine(placesOf([2], flat))
    const second = scene.timeline.segments.find((segment) => segment.slide === 1)!
    expect(photoSeen(scene, 0, 0, scene.pages[1].at)).toBe(1)
    expect(photoSeen(scene, 1, 1, second.at)).toBe(0)
    expect(photoSeen(scene, 1, 1, second.go)).toBe(1) // กดข้ามตอนหยุดอยู่ต้องเห็นรูปเต็ม
  })
})

describe('รูปในหน้า', () => {
  it.each([[1024, 768], [1280, 720], [1920, 1080]])('จอ %ix%i รูปไม่ถูกตัด อยู่ในหน้าของตัวเอง และรูปข้างกันขอบบนเสมอกัน', (width, height) => {
    const box = bookBox({ width, height })
    expect(box.y + box.h).toBeLessThan(height * 0.9)
    const all = [[1600, 1067], [800, 1600], [4000, 1000], [1000, 1000]].map(([w, h]) => ({ width: w, height: h }))
    const groups = all.flatMap((a) => [[a], ...all.map((b) => [a, b]), [a, all[0], all[0]], [a, all[2], all[0]]])
    for (const group of groups) {
      const boxes = photoBoxes(group, box)
      boxes.forEach(({ x, y, w, h }, index) => {
        expect(w / h).toBeCloseTo(group[index].width / group[index].height)
        expect(Math.abs(x - box.w / 2) - w / 2).toBeGreaterThan(box.w * 0.03)
        expect(Math.abs(x - box.w / 2) + w / 2).toBeLessThan(box.w * 0.47)
        expect(y - h / 2).toBeGreaterThan(box.h * 0.02)
        expect(y + h / 2).toBeLessThan(box.h * 0.92)
        expect(x > box.w / 2).toBe(group.length === 1 || index > 0)
      })
      if (group.length === 2) expect(boxes[0].y - boxes[0].h / 2).toBeCloseTo(boxes[1].y - boxes[1].h / 2)
    }
  })

  it.each([[[1]], [[2]], [[7]], [[24]], [[40]], [Array(40).fill(1)], [Array(80).fill(1)]])('ภาพท้ายเล่มที่ละ %j รูปไม่คร่อมสันและไม่ล้นหน้า', (counts) => {
    const slides = placesOf(counts)
    const scene = buildMagazine(slides)
    const boxes = endBoxes(scene, slides, book)
    expect(boxes).toHaveLength(scene.spread.groups.length)
    boxes.forEach(({ x, y, w, h }) => {
      expect(Math.min(w, h)).toBeGreaterThan(10)
      expect(Math.abs(x - book.w / 2)).toBeGreaterThan(w / 2)
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(book.w)
      expect(y + h / 2).toBeLessThan(book.h)
      if (x < book.w / 2) expect(y - h / 2).toBeGreaterThan(book.h * 0.16) // ไม่ทับหัวเรื่อง
    })
  })

  it('ภาพท้ายเล่มสามรูปแนวนอน ซ้ายหนึ่งขวาสอง ขนาดเท่ากัน ใบซ้ายตรงกับแถวล่าง', () => {
    const slides = placesOf([3], { width: 1600, height: 1067 })
    const [a, b, c] = endBoxes(buildMagazine(slides), slides, book)
    expect([a, b, c].map(({ x }) => x > book.w / 2)).toEqual([false, true, true])
    expect(a.w).toBeCloseTo(b.w)
    expect(a.y).toBeCloseTo(c.y)
  })
})

describe('พลิกหน้า', () => {
  const scene = buildMagazine(placesOf([4]))
  const start = scene.pages[1].at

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

describe('จอตั้งเปิดทีละหน้า', () => {
  it.each([[[1]], [[4, 1, 2]], [[40]]])('ที่ละ %j รูป เห็นทุกรูปหนึ่งครั้งตามลำดับ ทุกบทขึ้นด้วยหน้าชื่อที่', (counts) => {
    const slides = placesOf(counts)
    const { pages, timeline } = buildMagazine(slides, true)
    expect(pages.flatMap((page) => page.slides)).toEqual([...slides.keys()])
    expect(pages.filter((page) => page.kind === 'chapter')).toHaveLength(counts.length)
    expect(pages[0].kind).toBe('cover')
    expect(timeline.segments.filter((segment) => segment.slide !== undefined).map((segment) => segment.slide)).toEqual([...slides.keys()])
  })

  it.each([[390, 844], [360, 740], [768, 1024]])('จอ %ix%i รูปและภาพท้ายเล่มอยู่ในหน้า ไม่ตัดรูป ไม่ทับปุ่ม', (width, height) => {
    const page = bookBox({ width, height }, true)
    expect(page.x).toBeGreaterThan(0)
    expect(page.y + page.h).toBeLessThan(height * 0.86)
    const inside = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }, from: number) => {
      expect(x - w / 2).toBeGreaterThan(0)
      expect(x + w / 2).toBeLessThan(page.w)
      expect(y - h / 2).toBeGreaterThanOrEqual(page.h * from - 1)
      expect(y + h / 2).toBeLessThan(page.h)
    }
    for (const group of [[slide(0)], [slide(1)], [slide(2)], [slide(0), slide(0)]]) {
      const boxes = stackBoxes(group, page, 0.39, 0.96)
      boxes.forEach((box, index) => {
        inside(box, 0.39)
        expect(box.w / box.h).toBeCloseTo(group[index].width / group[index].height)
      })
    }
    for (const counts of [[1], [7], [40], Array(12).fill(3), Array(40).fill(1)]) {
      const slides = placesOf(counts)
      const scene = buildMagazine(slides, true)
      const boxes = endBoxes(scene, slides, page, true)
      expect(boxes).toHaveLength(scene.spread.groups.length)
      for (const box of boxes) inside(box, 0.14)
    }
  })
})

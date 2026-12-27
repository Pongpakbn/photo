import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { endPiles, endPose } from './slideshow-piles'
import { buildTableScene, cameraAt, viewOf } from './slideshow-table'

const SHAPES = [
  [1600, 1067],
  [1067, 1600],
  [1600, 900],
]
// แต่ละเลขคือจำนวนรูปของสถานที่หนึ่ง
const year = (...places: number[]): Slide[] =>
  places.flatMap((count, place) =>
    Array.from({ length: count }, (_, index) => {
      const [width, height] = SHAPES[(place + index) % SHAPES.length]
      return {
        photoId: `p${place}-${index}`,
        placeId: `place-${place}`,
        placeName: `ที่ ${place}`,
        color: '#b93358',
        placeDates: 'เม.ย. 2026',
        month: 4,
        year: 2026,
        width,
        height,
      }
    }),
  )
const many = (count: number, photos: number) => year(...Array.from({ length: count }, () => photos))
const YEARS: [name: string, slides: Slide[], piles: number][] = [
  ['1 รูป', year(1), 1],
  ['ที่เดียว 8 รูป', year(8), 1],
  ['ที่เดียว 100 รูป', year(100), 13],
  ['3 ที่', year(5, 5, 4), 3],
  ['8 ที่', many(8, 5), 8],
  ['ที่สุดท้ายรูปเยอะ', year(3, 20), 2],
  ['40 ที่', many(40, 3), 40],
]
const SCREENS = [
  [1440, 900],
  [1366, 650],
  [2560, 1440],
  [1080, 1920],
  [768, 1024],
  [390, 844],
  [360, 640],
  [844, 390],
]
const cases = YEARS.flatMap(([name, slides, count]) => SCREENS.map(([width, height]) => ({ name, slides, count, width, height })))

describe('ฉากจบของโพลารอยด์', () => {
  it.each(cases)('$name จอ $width x $height ได้กองครบ รูปไม่ซ้ำ อยู่ในจอเหนือปุ่ม', ({ slides, count, width, height }) => {
    const scene = buildTableScene(slides)
    const { piles, unit, font } = endPiles(scene, slides, viewOf(width, height))
    expect(piles).toHaveLength(count)
    const shown = piles.flatMap((pile) => pile.cards.map((card) => card.slide))
    expect(new Set(shown).size).toBe(shown.length)
    expect(font).toBeGreaterThanOrEqual(14)

    for (const pile of piles) {
      expect(pile.cards.length).toBeGreaterThan(0)
      expect(new Set(pile.cards.map((card) => slides[card.slide].placeId)).size).toBe(1)
      for (const card of pile.cards) {
        // กล่องของการ์ดหลังเอียง
        const angle = (Math.abs(card.rot) * Math.PI) / 180
        const halfWidth = (card.w * Math.cos(angle) + card.h * Math.sin(angle)) / 2
        const halfHeight = (card.w * Math.sin(angle) + card.h * Math.cos(angle)) / 2
        expect(pile.x + (card.x - halfWidth) * unit).toBeGreaterThanOrEqual(0)
        expect(pile.x + (card.x + halfWidth) * unit).toBeLessThanOrEqual(width)
        expect(pile.y + (card.y - halfHeight) * unit).toBeGreaterThanOrEqual(0)
      }
      // ป้ายที่ยาวเต็มที่ก็ไม่ล้นจอ
      const { x, anchor, width: longest } = pile.tape
      expect(x - anchor * longest).toBeGreaterThanOrEqual(0)
      expect(x + (1 - anchor) * longest).toBeLessThanOrEqual(width)
      expect(pile.tape.y + font * 1.5 + 6).toBeLessThanOrEqual(width < 1024 && height < 500 ? height - 84 : height * 0.885)
    }
  })

  it('หน้าต่างที่ย่อจนแทบไม่มีความสูง ไม่ได้ค่าที่วาดไม่ได้', () => {
    const slides = many(8, 5)
    const scene = buildTableScene(slides)
    const view = viewOf(1440, 20)
    const { camera, centres } = endPose(scene, endPiles(scene, slides, view), view, 1)
    for (const value of [camera.x, camera.y, camera.zoom, ...centres.flatMap(({ x, y }) => [x, y])]) expect(Number.isFinite(value)).toBe(true)
  })

  it('กองสุดท้ายคือรูปของโต๊ะสุดท้ายครบทุกใบ', () => {
    for (const [, slides] of YEARS) {
      const scene = buildTableScene(slides)
      const last = scene.tables.at(-1)!.cards.filter((card) => !card.isTitle).map((card) => card.slide)
      expect(endPiles(scene, slides, viewOf(1440, 900)).piles.at(-1)!.cards.map((card) => card.slide)).toEqual(last)
    }
  })

  it.each(cases)('$name จอ $width x $height กล้องลอยต่อจากท่าเดิม แล้วกองเข้าที่พอดี', ({ slides, width, height }) => {
    const view = viewOf(width, height)
    const scene = buildTableScene(slides)
    const end = endPiles(scene, slides, view)
    const before = cameraAt(scene, scene.timeline.segments.at(-1)!.at - 0.0001, view)
    const start = endPose(scene, end, view, 0)
    // จอตั้งที่มีกองเดียว กล้องเข้าใกล้แทน ห้ามเป็น 1 เพราะใช้เป็นตัวหาร
    if (width < 1024 && height > width && end.piles.length === 1) expect(start.zoom).not.toBeCloseTo(1, 3)
    else expect(start.zoom).toBeGreaterThan(1)
    expect(start.gather).toBe(0)
    expect(start.camera.x).toBeCloseTo(before.x, 1)
    expect(start.camera.y).toBeCloseTo(before.y, 1)
    expect(start.camera.zoom).toBeCloseTo(before.zoom, 3)

    const rest = endPose(scene, end, view, scene.timeline.segments.at(-1)!.duration)
    expect(rest.zoom).toBe(1)
    expect(rest.gather).toBe(1)
    expect(rest.summary).toBe(1)
    expect(rest.tapes.every((tape) => tape === 1)).toBe(true)
    rest.centres.forEach((centre, at) => {
      expect(centre.x).toBeCloseTo(end.piles[at].x)
      expect(centre.y).toBeCloseTo(end.piles[at].y)
    })
    // การ์ดบนโต๊ะสุดท้ายวาดผ่านกล้อง ต้องลงที่กองเดียวกัน
    const [left, top, right, bottom] = scene.tables.at(-1)!.box
    const scale = view.unit * rest.camera.zoom
    expect(scale).toBeCloseTo(end.unit)
    expect(width / 2 + ((left + right) / 2 - rest.camera.x) * scale).toBeCloseTo(end.piles.at(-1)!.x)
    expect(height / 2 + ((top + bottom) / 2 - rest.camera.y) * scale).toBeCloseTo(end.piles.at(-1)!.y)
  })
})

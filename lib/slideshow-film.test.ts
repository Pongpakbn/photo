import { describe, expect, it } from 'vitest'
import type { Slide } from './slideshow'
import { buildFilm, endSheet, filmPosition, MARGIN, pullBack, SHEET_LIMIT } from './slideshow-film'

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
const eight = Array.from({ length: 8 }, () => 5)
const YEARS: [string, Slide[]][] = [
  ['1 รูป', year(1)],
  ['3 ที่', year(5, 5, 4)],
  ['8 ที่', year(...eight)],
  ['ที่เดียว 100 รูป', year(100)],
  ['40 ที่', year(...Array.from({ length: 40 }, () => 1))],
]
const SCREENS = [
  [1440, 900],
  [1366, 650],
  [2560, 1440],
  [1080, 1920],
]
const cases = YEARS.flatMap(([name, slides]) => SCREENS.map(([width, height]) => ({ name, slides, width, height })))

describe('ฉากจบของม้วนฟิล์ม', () => {
  // มือถือแนวตั้ง ฟิล์มยาวตามแนวตั้งของจอ width ที่ส่งหักที่ของปุ่มแล้ว
  const PHONES = [
    [844 - 150, 390],
    [640 - 150, 360],
    [926 - 150, 428],
  ]
  it.each(YEARS.flatMap(([name, slides]) => PHONES.map(([width, height]) => ({ name, slides, width, height }))))(
    '$name ฟิล์มแนวตั้ง $width x $height อยู่ในจอครบ ไม่ทับกัน และเล็กกว่าตอนไหล',
    ({ slides, width, height }) => {
      const film = buildFilm(slides, true)
      expect(film.knots.find((knot) => knot.slide === 0 && knot.kind === 'photo')!.ratio).toBeCloseTo(slides[0].height / slides[0].width)
      const sheet = endSheet(film, width, height, true)
      const half = sheet.height * (0.5 + MARGIN)
      const frames = sheet.rows.flatMap((row) => row.frames)
      expect(frames.filter((frame) => film.knots[frame.knot].kind === 'photo').length).toBe(Math.min(slides.length, SHEET_LIMIT))
      expect(Math.min(...frames.map((frame) => frame.x))).toBeGreaterThanOrEqual(0)
      expect(Math.max(...frames.map((frame) => frame.x + frame.w))).toBeLessThanOrEqual(width)
      expect(sheet.rows[0].y - half).toBeGreaterThanOrEqual(0)
      const under = frames.some((frame) => frame.name !== undefined) ? sheet.gap : 0
      expect(sheet.rows[sheet.rows.length - 1].y + half + under).toBeLessThanOrEqual(height)
      expect(sheet.height).toBeLessThan(height * 0.74)
      sheet.rows.slice(1).forEach((row, at) => expect(row.y - sheet.rows[at].y - half * 2).toBeCloseTo(sheet.gap))
    },
  )

  it.each(cases)('$name จอ $width x $height อยู่ในจอครบและไม่ทับกัน', ({ slides, width, height }) => {
    const film = buildFilm(slides)
    const sheet = endSheet(film, width, height)
    const half = sheet.height * (0.5 + MARGIN)
    const frames = sheet.rows.flatMap((row) => row.frames)
    const photos = frames.filter((frame) => film.knots[frame.knot].kind === 'photo')

    expect(photos.length).toBe(Math.min(slides.length, SHEET_LIMIT))
    expect(film.knots[frames[frames.length - 1].knot].slide).toBe(slides.length - 1) // กล้องถอยออกจากรูปสุดท้าย
    expect(Math.min(...frames.map((frame) => frame.x))).toBeGreaterThanOrEqual(0)
    expect(Math.max(...frames.map((frame) => frame.x + frame.w))).toBeLessThanOrEqual(width)
    expect(sheet.rows[0].y - half).toBeGreaterThanOrEqual(0)
    const under = frames.some((frame) => frame.name !== undefined) ? sheet.gap : 0
    expect(sheet.rows[sheet.rows.length - 1].y + half + under).toBeLessThanOrEqual(height * 0.836) // ต่ำกว่านี้เป็นที่ของปุ่ม
    sheet.rows.slice(1).forEach((row, at) => expect(row.y - sheet.rows[at].y - half * 2).toBeCloseTo(sheet.gap))
  })

  it.each(cases)('$name จอ $width x $height ทุกที่ที่มีรูปมีชื่อหนึ่งครั้ง', ({ slides, width, height }) => {
    const film = buildFilm(slides)
    const sheet = endSheet(film, width, height)
    const placeOf = (knot: number) => slides[film.knots[knot].slide].placeId
    const frames = sheet.rows.flatMap((row) => row.frames)
    const named = frames.filter((frame) => frame.name !== undefined || film.knots[frame.knot].kind === 'title')
    const isMerged = frames.every((frame) => film.knots[frame.knot].kind === 'photo')

    expect(new Set(named.map((frame) => placeOf(frame.knot))).size).toBe(named.length)
    if (!isMerged || slides.length <= SHEET_LIMIT) expect(named.map((frame) => placeOf(frame.knot))).toEqual([...new Set(frames.map((frame) => placeOf(frame.knot)))])
    for (const { frames: row } of sheet.rows) {
      const names = row.filter((frame) => frame.name !== undefined)
      names.forEach((frame, at) => {
        expect(frame.name).toBeGreaterThan(0)
        expect(frame.x + frame.name!).toBeLessThanOrEqual(names[at + 1]?.x ?? width)
      })
    }
    if (isMerged) expect(sheet.gap).toBeGreaterThanOrEqual(26)
  })

  it('ไปหลายที่จนรูปเล็ก เรียงรวมกันแล้วเขียนชื่อใต้รูปแรกของแต่ละที่', () => {
    const slides = year(...eight, 0)
    const film = buildFilm(slides)
    const frames = endSheet(film, 1440, 900).rows.flatMap((row) => row.frames)
    const named = frames.filter((frame) => frame.name !== undefined).map((frame) => slides[film.knots[frame.knot].slide].photoId)
    expect(named).toEqual(eight.map((_, place) => `p${place}-0`))
  })

  it('กล้องเริ่มถอยจากฟิล์มเส้นเดิมพอดี แล้วจบที่ขนาดจริง', () => {
    const film = buildFilm(year(...eight))
    const sheet = endSheet(film, 1440, 900)
    const row = sheet.rows[sheet.rows.length - 1]
    const { at } = film.timeline.segments[film.timeline.segments.length - 1]
    const centre = { x: 720, y: 400 }
    const position = filmPosition(film, at)
    const start = pullBack(film, sheet, 0, position, 576, centre)
    expect(start.zoom * sheet.height).toBeCloseTo(576)
    expect(start.x + start.zoom * (row.origin + position * sheet.height + start.slide - start.x)).toBeCloseTo(centre.x)
    expect(start.y + start.zoom * (row.y - start.y)).toBeCloseTo(centre.y)

    const rest = pullBack(film, sheet, 60, filmPosition(film, at + 60), 576, centre)
    expect(rest.zoom).toBe(1)
    expect(rest.slide).toBeCloseTo(0)
  })
})

import { describe, expect, it } from 'vitest'
import { placeSlides, slideDate, startsChapter, yearSlides } from './slideshow'
import type { PlaceWithPhotos } from './store'

function place(id: string, month: number, count: number, extra: Partial<PlaceWithPhotos> = {}): PlaceWithPhotos {
  return {
    id,
    name: id,
    year: 2026,
    month,
    color: '#000000',
    createdAt: 0,
    updatedAt: 0,
    photos: Array.from({ length: count }, (_, index) => ({ id: `${id}-${index}`, placeId: id, width: 4, height: 3, createdAt: index })),
    ...extra,
  }
}

const ids = (places: PlaceWithPhotos[]) => yearSlides(places).map((slide) => slide.photoId)
const perPlace = (places: PlaceWithPhotos[]) => {
  const counts = new Map<string, number>()
  for (const slide of yearSlides(places)) counts.set(slide.placeId, (counts.get(slide.placeId) ?? 0) + 1)
  return counts
}
const many = (length: number, photos: number) => Array.from({ length }, (_, index) => place(`p${index}`, Math.floor((index * 12) / length) + 1, photos))

describe('placeSlides', () => {
  it.each([1, 12, 100])('ได้ครบ %i รูปตามลำดับในเล่ม', (count) => {
    const slides = placeSlides(place('a', 1, count))
    expect(slides.map((slide) => slide.photoId)).toEqual(Array.from({ length: count }, (_, index) => `a-${index}`))
  })

  it('พาคำบรรยาย โน้ตหลังรูป และขนาดรูปไปด้วย ทั้งฉายสถานที่และทั้งปี', () => {
    const source = place('a', 1, 1)
    source.photos[0] = { ...source.photos[0], caption: 'ใต้รูป', note: 'หลังรูป', width: 1600, height: 900 }
    for (const slides of [placeSlides(source), yearSlides([source])]) {
      expect(slides[0]).toMatchObject({ caption: 'ใต้รูป', note: 'หลังรูป', width: 1600, height: 900 })
    }
  })

  it('เรื่องของที่กับช่วงวันคิดจากทุกรูปในที่ แม้ฉายทั้งปีจะเลือกมาบางรูป', () => {
    const source = place('a', 4, 9, { story: 'ซากุระ' })
    source.photos = source.photos.map((photo, index) => ({ ...photo, takenAt: `2026-04-0${index + 1}T10:00:00` }))
    for (const slides of [placeSlides(source), yearSlides([source])]) {
      expect(slides[0]).toMatchObject({ placeStory: 'ซากุระ', placeDates: '1 ถึง 9 เม.ย. 2026' })
    }
    expect(placeSlides(place('b', 4, 1))[0].placeDates).toBe('เม.ย. 2026')
  })
})

describe('yearSlides', () => {
  it('ที่เดียว ได้ 5 รูป มีปกและกระจายตลอดเล่ม', () => {
    expect(ids([place('a', 1, 100)])).toEqual(['a-0', 'a-13', 'a-38', 'a-62', 'a-87'])
  })

  it('รูปปกที่เลือกไว้อยู่ในชุด และอยู่ตามลำดับในเล่ม', () => {
    const result = ids([place('a', 1, 100, { coverPhotoId: 'a-50' })])
    expect(result).toHaveLength(5)
    expect(result).toContain('a-50')
    expect(result).toEqual([...result].sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))))
  })

  it('เรียงตามเดือน ในเดือนเดียวกันคงลำดับเดิม', () => {
    expect(ids([place('dec', 12, 1), place('b', 3, 1), place('a', 3, 1), place('jan', 1, 1)])).toEqual(['jan-0', 'b-0', 'a-0', 'dec-0'])
  })

  it('20 ที่ ลดเหลือที่ละ 2 รวม 40', () => {
    const counts = perPlace(many(20, 10))
    expect(counts.size).toBe(20)
    expect([...counts.values()].every((count) => count === 2)).toBe(true)
  })

  it('ที่ที่มีรูปน้อยไม่กดจำนวนของที่อื่น', () => {
    const places = [place('one', 1, 1), ...many(7, 10)]
    expect([...perPlace(places).values()]).toContain(5)
    expect(ids(places)).toHaveLength(36)
  })

  it.each([9, 13, 39, 40])('%i ที่ ไม่เกิน 40 และทุกที่ได้อย่างน้อยหนึ่งรูป', (length) => {
    const places = many(length, 10)
    expect(ids(places).length).toBeLessThanOrEqual(40)
    expect(perPlace(places).size).toBe(length)
  })

  it('เกิน 40 ที่ เลือก 40 ที่กระจายตลอดปี ที่ละหนึ่งรูปปก', () => {
    const places = many(100, 3)
    const slides = yearSlides(places)
    expect(slides).toHaveLength(40)
    expect(new Set(slides.map((slide) => slide.placeId)).size).toBe(40)
    expect(slides.every((slide) => slide.photoId.endsWith('-0'))).toBe(true)
    expect(slides[0].month).toBe(1)
    expect(slides.at(-1)!.month).toBe(12)
    expect(new Set(slides.map((slide) => slide.month)).size).toBe(12)
  })

  it('ปีที่ไม่มีรูปไม่มีอะไรให้ฉาย', () => {
    expect(yearSlides([])).toEqual([])
    expect(yearSlides([place('a', 1, 0)])).toEqual([])
  })
})

describe('ชื่อที่กับวันที่', () => {
  const source = place('a', 4, 4)
  source.photos[0].takenAt = '2026-04-11T09:00:00'
  source.photos[1].takenAt = '2026-04-11T18:00:00'
  source.photos[2].takenAt = '2026-04-12T08:00:00'
  const slides = [...placeSlides(source), ...placeSlides(place('b', 5, 1))]

  it('ขึ้นตอนเริ่มที่ใหม่หรือวันใหม่เท่านั้น รูปไม่มีวันไม่นับเป็นวันใหม่', () => {
    expect(slides.map((_, index) => startsChapter(slides, index))).toEqual([true, false, true, false, true])
    expect(startsChapter(slides, slides.length)).toBe(false)
  })

  it('ไม่มีวันถ่ายใช้เดือนกับปีของสถานที่', () => {
    expect(slideDate(slides[0])).toBe('11 เม.ย. 2026')
    expect(slideDate(slides[4])).toBe('พ.ค. 2026')
  })
})

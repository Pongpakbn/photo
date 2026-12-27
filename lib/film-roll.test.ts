import { describe, expect, it } from 'vitest'
import { yearCoverPhoto } from './covers'
import { ROLL_LIMIT, rollPhotos } from './film-roll'
import type { PlaceWithPhotos } from './store'

const place = (id: string, month: number, count: number) =>
  ({
    id,
    name: id,
    year: 2024,
    month,
    color: '#e0492f',
    photos: Array.from({ length: count }, (_, index) => ({ id: `${id}-${index}`, placeId: id, width: 3, height: 2 })),
  }) as unknown as PlaceWithPhotos

describe('รูปบนฟิล์มของปี', () => {
  it('ปีที่ไม่มีรูปได้ฟิล์มเปล่า', () => {
    expect(rollPhotos([])).toEqual([])
    expect(rollPhotos([place('a', 1, 0)])).toEqual([])
  })

  it.each([
    [[place('a', 3, 1)], 1],
    [[place('a', 3, 40)], ROLL_LIMIT],
    [[place('b', 9, 2), place('a', 3, 1), place('c', 5, 0)], 3],
    [Array.from({ length: 30 }, (_, index) => place(`p${index}`, (index % 12) + 1, 3)), ROLL_LIMIT],
  ])('ใบแรกเป็นปกปี ไม่ซ้ำ และไม่เกินจำนวนที่กำหนด (%#)', (places, count) => {
    const roll = rollPhotos(places)
    expect(roll[0].id).toBe(yearCoverPhoto(places)?.id)
    expect(roll).toHaveLength(count)
    expect(new Set(roll.map((photo) => photo.id)).size).toBe(count)
  })

  it('ทุกที่ได้อยู่บนฟิล์มก่อนรูปที่สองของที่ใดที่หนึ่ง', () => {
    const roll = rollPhotos([place('a', 1, 9), place('b', 2, 9), place('c', 3, 9)])
    expect(new Set(roll.slice(0, 3).map((photo) => photo.placeId))).toEqual(new Set(['a', 'b', 'c']))
  })
})

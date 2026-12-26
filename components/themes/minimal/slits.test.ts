import { describe, expect, it } from 'vitest'
import { slitPhotos } from './slits'

const place = (...ids: string[]) => ({ photos: ids.map((id) => ({ id })) })
const idsOf = (places: ReturnType<typeof place>[]) => slitPhotos(places).map((photo) => photo.id)

describe('slitPhotos', () => {
  it('เอาปกของคนละสถานที่ก่อน ไม่เกินสามใบ', () => {
    expect(idsOf([place('a1', 'a2'), place('b1'), place('c1'), place('d1')])).toEqual(['a1', 'b1', 'c1'])
  })

  it('สถานที่ไม่ถึงสามที่เติมด้วยรูปอื่น ไม่ซ้ำ', () => {
    expect(idsOf([place('a1', 'a2', 'a3'), place('b1')])).toEqual(['a1', 'b1', 'a2'])
  })

  it.each([
    [[place()], []],
    [[place('a1')], ['a1']],
    [[place('a1', 'a2')], ['a1', 'a2']],
  ])('รูปไม่ถึงสามใบได้เท่าที่มี', (places, expected) => {
    expect(idsOf(places)).toEqual(expected)
  })
})

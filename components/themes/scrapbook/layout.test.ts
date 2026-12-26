import { describe, expect, it } from 'vitest'
import { introHeight, layoutBook, tiltOf, type LayoutPage, type LayoutPhoto } from './layout'

const SIZE = { width: 480, height: 620 }
const STORY = 'ก'.repeat(500)

const photo = (index: number): LayoutPhoto => ({
  id: `p${index}`,
  width: [1600, 1200, 900, 1600][index % 4],
  height: [1200, 1200, 1600, 900][index % 4],
})
const groupsOf = (count: number) => {
  const photos = Array.from({ length: count }, (_, index) => photo(index))
  return [0, 1, 2]
    .map((day) => ({ key: `d${day}`, label: `วันที่ ${day}`, photos: photos.filter((_, index) => Math.floor((index * 3) / count) === day) }))
    .filter((group) => group.photos.length > 0)
}
const itemsOf = (pages: LayoutPage<LayoutPhoto>[]) => pages.flatMap((page) => page.rows.flatMap((row) => row.items))
const layout = (count: number, story = '') => layoutBook(groupsOf(count), { ...SIZE, intro: introHeight(story, SIZE.width) })

describe('layoutBook', () => {
  it.each([1, 12, 300])('%i รูปโผล่ครั้งเดียวตามลำดับ ทั้งมีและไม่มีเรื่องเล่า', (count) => {
    const ids = Array.from({ length: count }, (_, index) => `p${index}`)
    for (const story of ['', STORY]) expect(itemsOf(layout(count, story)).map((item) => item.photo.id)).toEqual(ids)
  })

  it('เรียกซ้ำได้ผลเดิม', () => {
    expect(layout(12, STORY)).toEqual(layout(12, STORY))
  })

  it('ลบรูปหนึ่งใบแล้วมุมของใบอื่นเท่าเดิม', () => {
    const groups = groupsOf(12)
    const before = itemsOf(layoutBook(groups, { ...SIZE, intro: 130 }))
    const without = groups.map((group) => ({ ...group, photos: group.photos.filter((item) => item.id !== 'p3') }))
    for (const item of itemsOf(layoutBook(without, { ...SIZE, intro: 130 }))) {
      const old = before.find((other) => other.photo.id === item.photo.id)!
      expect([item.tilt, item.tape]).toEqual([old.tilt, old.tape])
    }
  })

  it('มุมเอียงไม่เกิน 2 องศา', () => {
    for (let index = 0; index < 500; index++) expect(Math.abs(tiltOf(`id-${index}`))).toBeLessThanOrEqual(2)
  })

  it('เรื่องเล่ายาวกินที่ของรูปในหน้าแรก', () => {
    expect(layout(12, STORY)[0].rows.length).toBeLessThan(layout(12)[0].rows.length)
  })

  it('หน้าไม่สูงเกินที่ให้ (นอกจากแถวเดียวที่สูงกว่าหน้า)', () => {
    for (const page of layout(300)) {
      const used = page.rows.reduce((total, row) => total + row.height, 0)
      expect(page.rows.length === 1 || used <= SIZE.height).toBe(true)
    }
  })

  it('ไม่มีรูปยังได้หน้าแรกหนึ่งหน้า', () => {
    expect(layout(0)).toEqual([{ key: 'page-0', rows: [] }])
  })
})

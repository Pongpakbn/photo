import { describe, expect, it } from 'vitest'
import { layoutPages, type Page, type PagePhoto } from './layout-pages'

type TestPhoto = { id: string; width: number; height: number; takenAt?: string }

// 'L' = แนวนอน, 'P' = แนวตั้ง
function photosOf(shapes: string): TestPhoto[] {
  return [...shapes].map((shape, index) => ({
    id: String(index),
    width: shape === 'P' ? 3 : 4,
    height: shape === 'P' ? 4 : 3,
  }))
}

function itemsOn(page: Page<TestPhoto>): PagePhoto<TestPhoto>[] {
  if (page.kind === 'photos') return page.photos
  return page.photo ? [page.photo] : []
}

const shownIds = (pages: Page<TestPhoto>[]) => pages.flatMap(itemsOn).map((item) => item.photo.id)
const kinds = (pages: Page<TestPhoto>[]) => pages.map((page) => page.kind)

describe('layoutPages', () => {
  it.each([
    ['1 รูป', 'L'],
    ['5 รูป', 'LPLLP'],
    ['20 รูป', 'LPLLPLLLPPLPLLLLPLPL'],
  ])('สถานที่ที่มี %s ทุกรูปโผล่ครั้งเดียว', (_, shapes) => {
    const photos = photosOf(shapes)
    const ids = shownIds(layoutPages(photos))
    expect(ids.toSorted()).toEqual(photos.map((photo) => photo.id).toSorted())
  })

  it('มีรูปเดียว หน้าชื่อเรื่องไม่มีรูปเล็ก', () => {
    const pages = layoutPages(photosOf('L'))
    expect(kinds(pages)).toEqual(['cover', 'intro'])
    expect(itemsOn(pages[1])).toEqual([])
  })

  it('จัดรูปหน้าถัดไปไม่เกิน 4 รูปต่อหน้า', () => {
    const pages = layoutPages(photosOf('LLPLLLPLPP')) // 10 รูป: ปก 1 + intro 1 + เหลือ 8 (4 + 4)
    expect(kinds(pages)).toEqual(['cover', 'intro', 'photos', 'photos'])
    expect(pages.slice(2).map((page) => itemsOn(page).length)).toEqual([4, 4])
  })

  it('เศษที่เหลืออยู่หน้าสุดท้ายได้ 1 ถึง 3 รูป', () => {
    const pages = layoutPages(photosOf('LLLLLLL')) // 7 รูป: ปก 1 + intro 1 + เหลือ 5 (4 + 1)
    expect(pages.slice(2).map((page) => itemsOn(page).length)).toEqual([4, 1])

    const pagesFive = layoutPages(photosOf('LPLLP')) // 5 รูป: ปก 1 + intro 1 + เหลือ 3
    expect(pagesFive.slice(2).map((page) => itemsOn(page).length)).toEqual([3])
  })

  it('รูปปกที่เลือกไว้ขึ้นหน้าแรกและไม่ซ้ำในหน้าอื่น', () => {
    const pages = layoutPages(photosOf('LLLL'), '2')
    expect(shownIds(pages)).toEqual(['2', '0', '1', '3'])
  })

  it('ติดวันที่เมื่อขึ้นวันใหม่ รูปไม่มีวันไม่ติด', () => {
    const takenAts = ['2026-04-11T08:00:00', '2026-04-11T09:00:00', '2026-04-12T08:00:00', '2026-04-12T09:00:00', '2026-04-13T08:00:00', undefined]
    const photos = photosOf('LLLLLL').map((photo, index) => ({ ...photo, takenAt: takenAts[index] }))
    const labels = layoutPages(photos).slice(2).flatMap(itemsOn).map((item) => item.dayLabel)
    expect(labels).toEqual(['12 เม.ย.', undefined, '13 เม.ย.', undefined])
  })
})

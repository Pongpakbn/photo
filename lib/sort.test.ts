import { describe, expect, it } from 'vitest'
import { movePhoto, sortPhotos } from './sort'

const photos: { id: string; takenAt?: string; order?: number; createdAt: number }[] = [
  { id: 'none', createdAt: 1 },
  { id: 'late', takenAt: '2026-04-12T10:00:00', createdAt: 2 },
  { id: 'early', takenAt: '2026-04-11T10:00:00', createdAt: 3 },
]
const ids = (list: { id: string }[]) => list.map((photo) => photo.id)

describe('การเรียงรูป', () => {
  it('เรียงตามวันถ่าย รูปไม่มีวันอยู่ท้าย', () => {
    expect(ids(sortPhotos(photos))).toEqual(['early', 'late', 'none'])
  })

  it('ลากสลับครั้งแรกเขียน order ให้ทุกรูป', () => {
    const moved = movePhoto(photos, 'none', 'early')
    expect(ids(sortPhotos(moved))).toEqual(['none', 'early', 'late'])
    expect(moved.map((photo) => photo.order)).toEqual([0, 1, 2])
  })
})

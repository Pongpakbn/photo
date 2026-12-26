import { describe, expect, it } from 'vitest'
import type { PlaceWithPhotos } from './store'
import { pickPair } from './time-pair'
import type { Photo } from './types'

type Shot = [id: string, takenAt?: string]

function place(name: string, shots: Shot[]): PlaceWithPhotos {
  return {
    id: name,
    name,
    year: 2026,
    month: 1,
    color: '#3f6b45',
    createdAt: 0,
    updatedAt: 0,
    photos: shots.map(([id, takenAt]) => ({ id, placeId: name, takenAt, width: 4, height: 3, createdAt: 0 })),
  }
}

const left = (takenAt?: string): Photo => ({ id: 'left', placeId: 'here', takenAt, width: 4, height: 3, createdAt: 0 })
const EVENING = left('2026-04-12T17:42:00')

const pick = (photo: Photo, places: PlaceWithPhotos[], views: Record<string, number> = {}) => {
  const match = pickPair(photo, [{ places }], new Map(Object.entries(views)))
  return match && { id: match.photo.id, minutes: match.minutes }
}

describe('เงื่อนไขของคู่', () => {
  it('ต่างปี ต่างสถานที่ เวลาใกล้กัน', () => {
    expect(pick(EVENING, [place('sea', [['a', '2025-08-01T17:45:00']])])).toEqual({ id: 'a', minutes: 3 })
  })

  it('ข้ามเที่ยงคืนได้ทั้งสองทาง', () => {
    expect(pick(left('2026-04-12T23:50:00'), [place('sea', [['a', '2025-08-01T00:05:00']])])).toEqual({ id: 'a', minutes: 15 })
    expect(pick(left('2026-04-12T00:05:00'), [place('sea', [['a', '2025-08-01T23:50:00']])])).toEqual({ id: 'a', minutes: 15 })
  })

  it('ห่าง 60 นาทียังได้ 61 นาทีไม่ได้', () => {
    expect(pick(EVENING, [place('sea', [['a', '2025-08-01T18:42:00']])])?.minutes).toBe(60)
    expect(pick(EVENING, [place('sea', [['a', '2025-08-01T18:43:00']])])).toBeUndefined()
    expect(pick(EVENING, [place('sea', [['a', '2025-08-01T16:41:00']])])).toBeUndefined()
  })

  it('ปีเดียวกันไม่จับคู่', () => {
    expect(pick(EVENING, [place('sea', [['a', '2026-08-01T17:42:00']])])).toBeUndefined()
  })

  it('สถานที่เดียวกันไม่จับคู่', () => {
    expect(pick(EVENING, [place('here', [['a', '2025-08-01T17:42:00']])])).toBeUndefined()
  })

  it('เวลา 12:00:00 ไม่เอามาจับคู่ ทั้งรูปซ้ายและรูปขวา', () => {
    const noon = place('sea', [['a', '2025-08-01T12:00:00']])
    expect(pick(left('2026-04-12T12:10:00'), [noon])).toBeUndefined()
    expect(pick(left('2026-04-12T12:00:00'), [place('sea', [['a', '2025-08-01T12:00:30']])])).toBeUndefined()
    // 12:00:30 คือเวลาจากกล้อง ไม่ใช่ค่าที่แอปเติม
    expect(pick(left('2026-04-12T12:10:00'), [place('sea', [['a', '2025-08-01T12:00:30']])])?.id).toBe('a')
  })

  it('ไม่มีคู่: สมุดว่าง รูปไม่มีวันถ่าย', () => {
    expect(pick(EVENING, [])).toBeUndefined()
    expect(pick(EVENING, [place('sea', [['a']])])).toBeUndefined()
    expect(pick(left(), [place('sea', [['a', '2025-08-01T17:42:00']])])).toBeUndefined()
  })

})

describe('เลือกใบ', () => {
  const places = [
    place('sea', [['near', '2025-08-01T17:43:00'], ['far', '2025-08-01T18:20:00']]),
    place('lake', [['mid', '2024-08-01T17:50:00']]),
  ]

  it('ยอดเท่ากันเลือกใบที่เวลาใกล้กว่า', () => {
    expect(pick(EVENING, places)?.id).toBe('near')
    expect(pick(EVENING, places, { near: 2, mid: 2, far: 2 })?.id).toBe('near')
  })

  it('ใบที่เปิดน้อยมาก่อน', () => {
    expect(pick(EVENING, places, { near: 1 })?.id).toBe('mid')
    expect(pick(EVENING, places, { near: 1, mid: 1 })?.id).toBe('far')
    expect(pick(EVENING, places, { near: 1, mid: 3, far: 2 })?.id).toBe('near')
  })

  it('เลือกจาก 16 ใบที่ใกล้สุดเท่านั้น', () => {
    const shots: Shot[] = Array.from({ length: 16 }, (_, index) => [`p${index}`, `2025-08-01T17:${43 + index}:00`])
    const many = [place('sea', [...shots, ['seventeenth', '2025-08-01T18:30:00']])]
    const viewed = Object.fromEntries(shots.map(([id]) => [id, 1]))
    expect(pick(EVENING, many, viewed)?.id).toBe('p0')
    expect(pick(EVENING, many, { ...viewed, p15: 0 })?.id).toBe('p15')
  })

  it('ใบที่กำลังแสดงอยู่ไม่ถูกเปลี่ยนเพราะยอดเปิด จนกว่าจะจับคู่ไม่ได้', () => {
    const kept = (id: string) => pickPair(EVENING, [{ places }], new Map([['far', 9]]), id)?.photo.id
    expect(kept('far')).toBe('far')
    expect(kept('deleted')).toBe('near')
  })

  it('เวลาเท่ากันได้ผลเดิมไม่ว่าเรียงข้อมูลมาอย่างไร', () => {
    const a = place('a', [['x', '2025-08-01T17:45:00']])
    const b = place('b', [['y', '2024-08-01T17:45:00']])
    expect(pick(EVENING, [a, b])).toEqual(pick(EVENING, [b, a]))
  })
})

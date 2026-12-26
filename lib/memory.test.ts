import { describe, expect, it } from 'vitest'
import { localDate, pickMemory } from './memory'
import type { PlaceWithPhotos } from './store'

type Shot = [id: string, takenAt?: string]

function place(year: number, month: number, shots: Shot[], name = `${year}-${month}`): PlaceWithPhotos {
  return {
    id: name,
    name,
    year,
    month,
    color: '#3f6b45',
    createdAt: 0,
    updatedAt: 0,
    photos: shots.map(([id, takenAt]) => ({
      id,
      placeId: name,
      takenAt: takenAt && `${takenAt}T09:30:00`,
      width: 4,
      height: 3,
      createdAt: 0,
    })),
  }
}

const book = (...places: PlaceWithPhotos[]) => [{ places }]
const pick = (today: string, ...places: PlaceWithPhotos[]) => {
  const memory = pickMemory(book(...places), today)
  return memory && { id: memory.photo.id, label: memory.label }
}

describe('ลำดับ 1: วันและเดือนตรงกันจากปีก่อนๆ', () => {
  it('ปีก่อน', () => {
    expect(pick('2026-04-12', place(2025, 4, [['a', '2025-04-12']]))).toEqual({ id: 'a', label: 'วันนี้เมื่อปีก่อน' })
  })

  it('หลายปีก่อน', () => {
    expect(pick('2026-04-12', place(2023, 4, [['a', '2023-04-12']]))).toEqual({ id: 'a', label: 'วันนี้เมื่อ 3 ปีก่อน' })
  })

  it('ชนะรูปใกล้เคียงและรูปเก่า', () => {
    const shots = place(2025, 4, [['near', '2025-04-13'], ['old', '2025-01-01'], ['same', '2024-04-12']])
    expect(pick('2026-04-12', shots)?.id).toBe('same')
  })
})

describe('ลำดับ 2: ห่างไม่เกิน 3 วัน', () => {
  it('ก่อนและหลังวันนี้ 3 วันยังนับ', () => {
    expect(pick('2026-04-12', place(2025, 4, [['a', '2025-04-09']]))?.label).toBe('ช่วงนี้เมื่อปีก่อน')
    expect(pick('2026-04-12', place(2024, 4, [['a', '2024-04-15']]))?.label).toBe('ช่วงนี้เมื่อ 2 ปีก่อน')
  })

  it('ห่าง 4 วันตกไปเป็นรูปเก่า', () => {
    expect(pick('2026-04-12', place(2025, 4, [['a', '2025-04-16']]))?.label).toBe('เปิดเจอจากเล่ม 2025')
  })

  it('ชนะรูปเก่า', () => {
    expect(pick('2026-04-12', place(2025, 4, [['old', '2025-01-01'], ['near', '2025-04-10']]))?.id).toBe('near')
  })
})

describe('ข้ามปี', () => {
  it('ต้นมกราเจอรูปปลายธันวา นับปีตามวันครบรอบที่ใกล้ที่สุด', () => {
    expect(pick('2027-01-02', place(2025, 12, [['a', '2025-12-30']]))?.label).toBe('ช่วงนี้เมื่อปีก่อน')
  })

  it('ปลายธันวาเจอรูปต้นมกรา', () => {
    expect(pick('2026-12-30', place(2025, 1, [['a', '2025-01-02']]))?.label).toBe('ช่วงนี้เมื่อ 2 ปีก่อน')
    expect(pick('2026-12-30', place(2026, 1, [['a', '2026-01-02']]))?.label).toBe('ช่วงนี้เมื่อปีก่อน')
  })

  it('รูปเมื่อ 3 วันก่อนที่อยู่คนละปีไม่ใช่ความหลัง', () => {
    expect(pick('2027-01-02', place(2026, 12, [['a', '2026-12-30']]))).toBeUndefined()
  })
})

describe('29 ก.พ.', () => {
  const leap = place(2024, 2, [['a', '2024-02-29']])

  it('ปีที่ไม่มี 29 ก.พ. นับเป็นวันที่ 28', () => {
    expect(pick('2027-02-28', leap)?.label).toBe('วันนี้เมื่อ 3 ปีก่อน')
  })

  it('ปีอธิกสุรทินตรงเฉพาะวันที่ 29', () => {
    expect(pick('2028-02-29', leap)?.label).toBe('วันนี้เมื่อ 4 ปีก่อน')
    expect(pick('2028-02-28', leap)?.label).toBe('ช่วงนี้เมื่อ 4 ปีก่อน')
  })
})

describe('ลำดับ 3: รูปเก่า', () => {
  it('ถ่ายเกิน 30 วัน ใช้ปีของเล่มในข้อความ', () => {
    expect(pick('2026-04-12', place(2026, 3, [['a', '2026-03-12']]))?.label).toBe('เปิดเจอจากเล่ม 2026')
  })

  it('ครบ 30 วันพอดียังไม่นับ', () => {
    expect(pick('2026-04-12', place(2026, 3, [['a', '2026-03-13']]))).toBeUndefined()
  })

  it('รูปไม่มีวันนับเมื่อเป็นเดือนก่อนๆ', () => {
    expect(pick('2026-04-12', place(2026, 3, [['a']]))?.label).toBe('เปิดเจอจากเล่ม 2026')
    expect(pick('2026-01-05', place(2025, 12, [['a']]))?.label).toBe('เปิดเจอจากเล่ม 2025')
  })

  it('รูปไม่มีวันของเดือนนี้หรือเดือนข้างหน้าไม่นับ', () => {
    expect(pick('2026-04-12', place(2026, 4, [['a']]), place(2026, 5, [['b']]))).toBeUndefined()
  })
})

describe('ลำดับ 4: ไม่มีรูปที่เข้าเกณฑ์', () => {
  it('สมุดว่าง', () => {
    expect(pickMemory([], '2026-04-12')).toBeUndefined()
    expect(pick('2026-04-12', place(2025, 4, []))).toBeUndefined()
  })

  it('มีแต่รูปใหม่ หรือวันถ่ายอยู่ในอนาคต', () => {
    expect(pick('2026-04-12', place(2026, 4, [['new', '2026-04-10'], ['future', '2030-01-01']]))).toBeUndefined()
  })
})

describe('สุ่มตามวันที่', () => {
  const shots: Shot[] = Array.from({ length: 20 }, (_, index) => [`p${index}`, '2024-01-15'])
  const many = place(2024, 1, shots)

  it('ผลคงที่ในวันเดียวกัน แม้ลำดับข้อมูลสลับ', () => {
    const first = pick('2026-06-01', many)
    const reversed = { ...many, photos: [...many.photos].reverse() }
    expect(pick('2026-06-01', many)).toEqual(first)
    expect(pick('2026-06-01', reversed)).toEqual(first)
  })

  it('เพิ่มรูปใหม่ของวันนี้ ใบที่เลือกไม่เปลี่ยน', () => {
    expect(pick('2026-06-01', many, place(2026, 6, [['new', '2026-06-01']]))).toEqual(pick('2026-06-01', many))
  })

  it('วันต่อๆ ไปได้หลายใบ', () => {
    const days = Array.from({ length: 30 }, (_, index) => `2026-06-${String(index + 1).padStart(2, '0')}`)
    const picked = days.map((today) => pick(today, many)!.id)
    expect(new Set(picked).size).toBeGreaterThan(10)
  })
})

it('localDate ใช้เวลาเครื่อง', () => {
  expect(localDate(new Date(2026, 0, 2, 0, 30))).toBe('2026-01-02')
  expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
})

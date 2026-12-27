import { describe, expect, it } from 'vitest'
import { autoFill, type AutoFillInput } from './auto-fill'
import type { City } from './cities'

// เมืองและพิกัดสมมติทั้งหมด
const cities: City[] = [
  ['เมืองหนึ่ง', 10, 100, 100_000],
  ['เมืองสอง', 12, 100, 100_000],
]
const one = { lat: 10, lng: 100 }
const two = { lat: 12, lng: 100 }
const today = new Date(2026, 11, 27)

const photo = (id: string, takenAt?: string, location?: { lat: number; lng: number }, isNew = true) => ({
  id,
  takenAt,
  location,
  blobs: isNew ? {} : undefined,
})

const photos = [photo('a', '2026-04-12T09:00:00', two), photo('b', '2026-04-13T09:00:00', one), photo('c', '2026-05-01T09:00:00', one)]

const fill = (input: Partial<AutoFillInput> = {}) => autoFill({ photos, cities, today, ...input })

describe('สถานที่ใหม่', () => {
  it('เติมเมืองที่มีรูปมากที่สุด เดือนจากรูปเก่าสุด และหมุดจากเมืองที่เลือก', () => {
    expect(fill()).toMatchObject({
      name: 'เมืองหนึ่ง',
      isNameFilled: true,
      date: { year: 2026, month: 4 },
      dateSource: 'photo',
      pinText: '10, 100',
      isPinFilled: true,
      otherDate: undefined,
    })
    expect(fill().otherCities.map((city) => city.name)).toEqual(['เมืองสอง'])
  })

  it('กดเลือกเมืองอื่น หมุดตามไปเมืองนั้น', () => {
    const result = fill({ typedName: 'เมืองสอง' })
    expect(result).toMatchObject({ name: 'เมืองสอง', isNameFilled: false, pinText: '12, 100' })
    expect(result.otherCities.map((city) => city.name)).toEqual(['เมืองหนึ่ง'])
  })

  it('รูปปกอยู่ในเมืองที่เติม หมุดใช้พิกัดของรูปปก', () => {
    const near = { lat: 10.01, lng: 100 }
    const result = fill({ photos: [...photos, photo('d', undefined, near)], coverPhotoId: 'd' })
    expect(result.pinText).toBe('10.01, 100')
  })

  it('ช่องที่พิมพ์หรือเลือกเองไม่ถูกทับ', () => {
    const result = fill({ typedName: 'บ้านยาย', typedPin: '1, 2', pickedDate: { year: 2020, month: 1 } })
    expect(result).toMatchObject({ name: 'บ้านยาย', pinText: '1, 2', date: { year: 2020, month: 1 }, isNameFilled: false, dateSource: 'picked', isPinFilled: false })
  })

  it('ลบจนว่างเอง ไม่เติมกลับ', () => {
    expect(fill({ typedName: '', typedPin: '' })).toMatchObject({ name: '', pinText: '', isNameFilled: false, isPinFilled: false })
  })

  it('รูปไม่มีวันที่และพิกัด ทุกช่องเป็นค่าเดิมของฟอร์ม', () => {
    expect(fill({ photos: [photo('x')] })).toMatchObject({
      name: '',
      pinText: '',
      date: { year: 2026, month: 12 },
      isNameFilled: false,
      dateSource: 'today',
      isPinFilled: false,
      otherCities: [],
      otherDate: undefined,
    })
  })

  it('ไกลจากทุกเมืองปล่อยชื่อว่าง แต่ยังปักหมุดจากรูป', () => {
    expect(fill({ photos: [photo('x', undefined, { lat: 30, lng: 30 })] })).toMatchObject({ name: '', isNameFilled: false, pinText: '30, 30' })
  })

  it('รายชื่อเมืองยังไม่มา ยังไม่เติมชื่อ', () => {
    expect(fill({ cities: undefined })).toMatchObject({ name: '', isNameFilled: false, pinText: '12, 100' })
  })

  it('เข้าจากหน้าปี ไม่มีรูปที่มีวันถ่าย ใช้ปีของหน้านั้น', () => {
    expect(fill({ photos: [], queryYear: 2019 }).date).toEqual({ year: 2019, month: 12 })
  })
})

describe('เข้ามาจากช่องของเดือน', () => {
  it('ใช้เดือนของช่อง และบอกเดือนในรูป', () => {
    expect(fill({ queryYear: 2026, queryMonth: 6 })).toMatchObject({ date: { year: 2026, month: 6 }, dateSource: 'slot', otherDate: { year: 2026, month: 4 } })
  })

  it('เดือนตรงกันไม่ต้องบอก', () => {
    expect(fill({ queryYear: 2026, queryMonth: 4 }).otherDate).toBeUndefined()
  })

  it('เลือกเดือนเองที่ยังไม่ตรงกับรูป ยังเตือน', () => {
    expect(fill({ queryYear: 2026, queryMonth: 6, pickedDate: { year: 2026, month: 7 } })).toMatchObject({
      date: { year: 2026, month: 7 },
      dateSource: 'picked',
      otherDate: { year: 2026, month: 4 },
    })
  })

  it('ทริปคร่อมสองเดือน เลือกเดือนหลังก็ไม่เตือน', () => {
    expect(fill({ queryYear: 2026, queryMonth: 5 }).otherDate).toBeUndefined()
    expect(fill({ pickedDate: { year: 2026, month: 5 } }).otherDate).toBeUndefined()
  })

  it('เดือนเดียวกันแต่คนละปี เตือน', () => {
    expect(fill({ queryYear: 2025, queryMonth: 4 }).otherDate).toEqual({ year: 2026, month: 4 })
  })

  it('รูปไม่มีวันที่ไม่นับ', () => {
    expect(fill({ photos: [photo('x')], queryYear: 2026, queryMonth: 6 }).otherDate).toBeUndefined()
    expect(fill({ photos: [photo('x'), ...photos], queryYear: 2026, queryMonth: 6 }).otherDate).toEqual({ year: 2026, month: 4 })
  })
})

describe('แก้ไขสถานที่', () => {
  const saved = { name: 'ของเดิม', year: 2020, month: 2, pin: { lat: 1, lng: 2 } }

  it('ไม่ทับชื่อ เดือน ปี และหมุดเดิม', () => {
    expect(fill({ saved })).toMatchObject({ name: 'ของเดิม', date: { year: 2020, month: 2 }, pinText: '1, 2', isPinFilled: false, otherCities: [], otherDate: undefined, dateSource: 'saved' })
  })

  it('เปลี่ยนเดือนตอนแก้ไขก็ไม่เตือน', () => {
    expect(fill({ saved, pickedDate: { year: 2020, month: 3 } })).toMatchObject({ dateSource: 'picked', otherDate: undefined })
  })

  it('หมุดว่างและมีแต่รูปเดิม ไม่ปักให้ (อาจเคยลบหมุดไว้)', () => {
    const old = [photo('a', undefined, one, false)]
    expect(fill({ saved: { ...saved, pin: undefined }, photos: old })).toMatchObject({ pinText: '', isPinFilled: false })
  })

  it('หมุดว่างแล้วเพิ่มรูปใหม่ ปักจากรูปใหม่', () => {
    const mixed = [photo('a', undefined, one, false), photo('b', undefined, two)]
    expect(fill({ saved: { ...saved, pin: undefined }, photos: mixed })).toMatchObject({ pinText: '12, 100', isPinFilled: true })
  })
})

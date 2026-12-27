import { describe, expect, it } from 'vitest'
import { citiesOfPhotos, distanceKm, nearestCity, type City } from './cities'

// เมืองและพิกัดสมมติทั้งหมด 0.1 องศาละติจูดราว 11 กม.
const cities: City[] = [
  ['เมืองใหญ่', 10, 100, 9_000_000],
  ['ชานเมือง', 10.12, 100, 20_000],
  ['เมืองบริวาร', 10.4, 100, 20_000],
  ['เมืองไกล', 12, 100, 50_000],
]

describe('distanceKm', () => {
  it('หนึ่งองศาละติจูดราว 111 กม.', () => {
    expect(distanceKm({ lat: 10, lng: 100 }, { lat: 11, lng: 100 })).toBeCloseTo(111.2, 0)
  })
})

describe('nearestCity', () => {
  it('เมืองใหญ่ชนะเมืองเล็กที่ติดกัน ถ้าจุดยังอยู่ในรัศมีของเมืองใหญ่', () => {
    expect(nearestCity(cities, { lat: 10.09, lng: 100 })).toBe('เมืองใหญ่')
  })

  it('เลยรัศมีเมืองใหญ่ไปแล้ว เมืองเล็กที่ใกล้กว่าชนะ', () => {
    expect(nearestCity(cities, { lat: 10.38, lng: 100 })).toBe('เมืองบริวาร')
  })

  it('ไกลจากทุกเมืองไม่ได้ชื่อ', () => {
    expect(nearestCity(cities, { lat: 11, lng: 100 })).toBeUndefined()
    expect(nearestCity(cities, { lat: 12, lng: 101 })).toBeUndefined()
    expect(nearestCity([], { lat: 10, lng: 100 })).toBeUndefined()
  })
})

describe('citiesOfPhotos', () => {
  const big = { lat: 10, lng: 100 }
  const far = { lat: 12.01, lng: 100 }

  it('เรียงตามจำนวนรูป เก็บตำแหน่งของรูปแรกในเมืองนั้น ข้ามรูปที่ไม่มีพิกัด', () => {
    const photos = [{ location: big }, {}, { location: far }, { location: { lat: 12, lng: 100 } }, { location: { lat: 30, lng: 30 } }]
    expect(citiesOfPhotos(cities, photos)).toEqual([
      { name: 'เมืองไกล', count: 2, location: far },
      { name: 'เมืองใหญ่', count: 1, location: big },
    ])
  })

  it('จำนวนเท่ากัน เมืองของรูปที่ส่งมาก่อนชนะ', () => {
    expect(citiesOfPhotos(cities, [{ location: far }, { location: big }]).map((city) => city.name)).toEqual(['เมืองไกล', 'เมืองใหญ่'])
  })
})

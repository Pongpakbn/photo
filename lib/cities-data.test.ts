// ตรวจไฟล์รายชื่อเมืองจริง พิกัดในนี้คือกลางเมืองและสถานที่สาธารณะ ไม่ได้มาจากรูปของใคร
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isValidPlaceName } from './backup-format'
import { nearestCity, type City } from './cities'
import { isLatLngInRange } from './location'

const cities: City[] = JSON.parse(readFileSync(new URL('../public/cities.json', import.meta.url), 'utf8'))

describe('public/cities.json', () => {
  it('ทุกแถวใส่ช่องชื่อได้และพิกัดอยู่ในช่วง', () => {
    expect(cities.length).toBeGreaterThan(5000)
    expect(cities.filter(([name, lat, lng, population]) => !isValidPlaceName(name) || name !== name.trim() || !isLatLngInRange(lat, lng) || !Number.isInteger(population) || population < 0)).toEqual([])
  })

  it.each([
    ['กรุงเทพมหานคร', 13.746, 100.534],
    ['เชียงใหม่', 18.788, 98.985],
    ['เชียงใหม่', 18.805, 98.922],
    ['ปาย', 19.358, 98.44],
    ['หัวหิน', 12.57, 99.958],
    ['พระนครศรีอยุธยา', 14.356, 100.568],
    ['โตเกียว', 35.659, 139.7],
    ['เกียวโต', 35.009, 135.667],
    ['โอซากะ', 34.666, 135.501],
    ['ฟูจิกาวางูจิโกะ', 35.5011, 138.7675],
    ['โซล', 37.563, 126.985],
    ['สิงคโปร์', 1.283, 103.86],
    ['ปารีส', 48.858, 2.294],
    ['ลอนดอน', 51.507, -0.128],
    ['นิวยอร์ก', 40.758, -73.985],
    ['ซิดนีย์', -33.857, 151.215],
  ])('%s', (name, lat, lng) => {
    expect(nearestCity(cities, { lat, lng })).toBe(name)
  })

  it('กลางมหาสมุทรไม่ได้ชื่อ', () => {
    expect(nearestCity(cities, { lat: -40, lng: -120 })).toBeUndefined()
  })
})

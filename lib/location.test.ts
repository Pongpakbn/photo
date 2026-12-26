import { describe, expect, it } from 'vitest'
import { formatLatLng, isLatLngInRange, isZeroLatLng, parseLatLng, toLatLng } from './location'

describe('toLatLng', () => {
  it('ปัดเหลือ 5 ตำแหน่ง', () => {
    expect(toLatLng(35.50110456, 138.76749999)).toEqual({ lat: 35.5011, lng: 138.7675 })
  })

  it('รับค่าที่ขอบช่วง', () => {
    expect(toLatLng(-90, 180)).toEqual({ lat: -90, lng: 180 })
  })

  it('ศูนย์เพียงค่าเดียวยังใช้ได้', () => {
    expect(toLatLng(0, 100)).toEqual({ lat: 0, lng: 100 })
  })

  it.each([
    ['0,0', 0, 0],
    ['เกือบ 0,0 หลังปัด', 0.000001, -0.000001],
    ['lat เกิน', 90.00001, 0],
    ['lng เกิน', 0, -180.00001],
    ['ไม่ใช่ตัวเลข', '35', '138'],
    ['NaN', NaN, 1],
    ['Infinity', 1, Infinity],
    ['ขาดหนึ่งค่า', 35, undefined],
  ])('ไม่มีตำแหน่ง: %s', (_, lat, lng) => {
    expect(toLatLng(lat, lng)).toBeUndefined()
  })

  it('แยกได้ว่า 0,0 อยู่ในช่วง แต่ค่าเกินไม่อยู่', () => {
    expect(isLatLngInRange(0, 0)).toBe(true)
    expect(isLatLngInRange(91, 0)).toBe(false)
  })
})

describe('isZeroLatLng', () => {
  it.each(['0, 0', ' -0.0,0.000 ', '0.000001, -0.000004'])('%s คือ 0,0', (text) => {
    expect(isZeroLatLng(text)).toBe(true)
  })

  it.each(['', 'abc', '91, 0', '0, 181', '0, 100', '0.00001, 0'])('%s ไม่ใช่ 0,0', (text) => {
    expect(isZeroLatLng(text)).toBe(false)
  })
})

describe('parseLatLng', () => {
  it.each([
    ['35.5011, 138.7675', { lat: 35.5011, lng: 138.7675 }],
    ['  -33.85678,151.21530  ', { lat: -33.85678, lng: 151.2153 }],
    ['40.68920 , -74.04450', { lat: 40.6892, lng: -74.0445 }],
  ])('อ่าน %s', (text, point) => {
    expect(parseLatLng(text)).toEqual(point)
  })

  it.each(['', '35.5011', '35.5011 138.7675', '91, 0', '0, 0', 'abc, def', '1, 2, 3', "35°30'04\"N 138°46'03\"E"])('ไม่รับ %s', (text) => {
    expect(parseLatLng(text)).toBeUndefined()
  })

  it('ข้อความจาก formatLatLng อ่านกลับได้ค่าเดิม', () => {
    const point = { lat: -0.00001, lng: -179.99999 }
    expect(parseLatLng(formatLatLng(point))).toEqual(point)
  })
})

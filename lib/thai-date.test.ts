import { describe, expect, it } from 'vitest'
import { clockTime, longDate } from './thai-date'

describe('วันเวลาถ่ายบนหลังรูป', () => {
  it('แสดงวันเดือนปี', () => {
    expect(longDate('2026-04-12T17:40:00')).toBe('12 เม.ย. 2026')
  })

  it.each([
    ['2026-04-12T17:40:00', '17:40'],
    ['2026-04-12T00:00:00', '00:00'],
    ['2026-04-12T12:00:01', '12:00'],
    ['2026-04-12T12:01:00', '12:01'],
  ])('%s แสดงเวลา %s', (takenAt, time) => {
    expect(clockTime(takenAt)).toBe(time)
  })

  it('ซ่อนเวลา 12:00:00 พอดี ซึ่งเป็นค่าที่แอปเติมให้ตอนใส่วันเอง', () => {
    expect(clockTime('2026-04-12T12:00:00')).toBeUndefined()
  })
})

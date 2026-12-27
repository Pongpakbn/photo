import { expect, it } from 'vitest'
import { nextSpeed, SPEEDS, toSpeed } from './slideshow-speed'

it('กดวนครบทุกความเร็วแล้วกลับมาปกติ', () => {
  expect(nextSpeed(1)).toBe(1.5)
  expect(nextSpeed(1.5)).toBe(2)
  expect(nextSpeed(2)).toBe(1)
})

it('ค่าที่จำไว้ใช้ได้ ค่าแปลกหรือไม่มีค่าได้ความเร็วปกติ', () => {
  for (const speed of SPEEDS) expect(toSpeed(String(speed))).toBe(speed)
  for (const value of [null, '', '0', '-1', '99', 'เร็ว']) expect(toSpeed(value)).toBe(1)
})

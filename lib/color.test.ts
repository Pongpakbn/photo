import { describe, expect, it } from 'vitest'
import { COVER_COLORS } from './cover-colors'
import { asTextColor, contrast, isLightColor } from './color'
import { yearColor } from './year-color'

describe('isLightColor', () => {
  it.each(['#ffffff', '#ffff00', '#f5d787'])('%s เป็นสีอ่อน', (hex) => expect(isLightColor(hex)).toBe(true))
  it.each(['#000000', '#2b4bb5', '#e0492f', '#b87d0e'])('%s เป็นสีเข้ม', (hex) => expect(isLightColor(hex)).toBe(false))
})

describe('asTextColor บนพื้นมืด', () => {
  const colors = [...COVER_COLORS.map((color) => color.value), yearColor(2024), yearColor(2025), yearColor(2026), '#000000', '#ffffff']

  it('ทุกสีได้คอนทราสต์อย่างน้อย 4.5:1 กับพื้นของธีมมืด', () => {
    for (const background of ['#151819', '#242829'])
      for (const color of colors) expect(contrast(asTextColor(color, background), background), `${color} บน ${background}`).toBeGreaterThanOrEqual(4.5)
  })

  it('สีที่อ่านออกอยู่แล้วไม่ถูกเปลี่ยน', () => {
    expect(asTextColor('#ffffff', '#151819')).toBe('#ffffff')
  })
})

import { describe, expect, it } from 'vitest'
import { isLightColor } from './color'

describe('isLightColor', () => {
  it.each(['#ffffff', '#ffff00', '#f5d787'])('%s เป็นสีอ่อน', (hex) => expect(isLightColor(hex)).toBe(true))
  it.each(['#000000', '#2b4bb5', '#e0492f', '#b87d0e'])('%s เป็นสีเข้ม', (hex) => expect(isLightColor(hex)).toBe(false))
})

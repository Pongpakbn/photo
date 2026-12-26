import { afterEach, describe, expect, it, vi } from 'vitest'
import { activeThemeId, DEFAULT_THEME_ID, readStoredTheme, storeTheme, THEME_IDS, toThemeId } from './theme-choice'
import { THEMES } from './themes'

afterEach(() => vi.unstubAllGlobals())

describe('การเลือกธีม', () => {
  it('ค่าที่ไม่รู้จักหรือไม่มีค่า ใช้ธีมตั้งต้น', () => {
    expect(toThemeId(null)).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('ไม่มีธีมนี้')).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('classic')).toBe('classic')
  })

  it('อ่าน localStorage ไม่ได้ ใช้ธีมตั้งต้น เขียนไม่ได้ไม่พัง', () => {
    const fail = () => {
      throw new Error('ถูกปิด')
    }
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail })
    expect(readStoredTheme()).toBe(DEFAULT_THEME_ID)
    expect(() => storeTheme('classic')).not.toThrow()
  })

  it('จอเล็กใช้เล่มเดิมเสมอ', () => {
    expect(activeThemeId(DEFAULT_THEME_ID, false)).toBe('classic')
    expect(activeThemeId(DEFAULT_THEME_ID, true)).toBe('polaroid') // ธีมตั้งต้นบนคอม
  })

  it('ทุกรหัสธีมมีชื่อ ภาพตัวอย่าง และตัวโหลด', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([...THEME_IDS])
    for (const theme of THEMES) expect(theme.name && theme.preview && theme.load).toBeTruthy()
  })
})

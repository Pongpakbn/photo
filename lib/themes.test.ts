import { existsSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { activeThemeId, ALL_THEME_IDS, COMPACT_THEME_ID, DEFAULT_THEME_ID, NARROW_THEME_IDS, readStoredTheme, storeTheme, THEME_IDS, themeScript, toThemeId } from './theme-choice'
import { themeInfo, THEMES } from './themes'

afterEach(() => vi.unstubAllGlobals())

describe('การเลือกธีม', () => {
  it('ค่าที่ไม่รู้จักหรือไม่มีค่า ใช้ธีมตั้งต้น', () => {
    expect(toThemeId(null)).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('ไม่มีธีมนี้')).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('film')).toBe('film')
  })

  it('ธีมที่ซ่อนไว้ไม่อยู่ในรายการ ค่าที่เคยเลือกไว้กลับไปใช้ธีมตั้งต้น', () => {
    expect(THEME_IDS).toEqual(['polaroid', 'film', 'postcard', 'scrapbook', 'magazine'])
    expect(toThemeId('minimal')).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('classic')).toBe(DEFAULT_THEME_ID)
    expect(toThemeId('timeline')).toBe(DEFAULT_THEME_ID) // ธีมที่ถอดออกแล้ว
  })

  it('อ่าน localStorage ไม่ได้ ใช้ธีมตั้งต้น เขียนไม่ได้ไม่พัง', () => {
    const fail = () => {
      throw new Error('ถูกปิด')
    }
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail })
    expect(readStoredTheme()).toBe(DEFAULT_THEME_ID)
    expect(() => storeTheme('classic')).not.toThrow()
  })

  it('จอแคบใช้ธีมที่เลือกถ้าพร้อมแล้ว ที่เหลือใช้เล่มเดิมไปก่อน', () => {
    for (const id of THEME_IDS) {
      expect(activeThemeId(id, true)).toBe(id)
      expect(activeThemeId(id, false)).toBe(NARROW_THEME_IDS.includes(id) ? id : COMPACT_THEME_ID)
    }
  })

  it.each([
    ['polaroid', false, 'polaroid'],
    ['magazine', false, 'classic'],
    ['film', false, 'film'],
    ['magazine', true, 'magazine'],
    [null, false, 'polaroid'],
  ])('สคริปต์ก่อนวาดหน้าเลือกธีมตรงกับ activeThemeId: เก็บไว้ %s จอกว้าง %s', (stored, isWide, expected) => {
    const setAttribute = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => stored })
    vi.stubGlobal('window', { matchMedia: () => ({ matches: isWide }) })
    vi.stubGlobal('document', { documentElement: { setAttribute } })
    new Function(themeScript())()
    expect(setAttribute).toHaveBeenCalledWith('data-theme', expected)
    expect(activeThemeId(toThemeId(stored), isWide)).toBe(expected)
  })

  it('ทุกรหัสธีมมีชื่อ ภาพตัวอย่าง และตัวโหลด', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([...THEME_IDS])
    for (const theme of THEMES) expect(theme.name && theme.preview && theme.load).toBeTruthy()
  })

  it('ธีมของจอเล็กซ่อนจากรายการแต่ยังโหลดได้', () => {
    expect(THEME_IDS).not.toContain(COMPACT_THEME_ID)
    expect(themeInfo(COMPACT_THEME_ID).load).toBeTruthy()
  })
})

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

// ตัวแปรที่บล็อก [data-theme="<id>"] { ... } ตั้งค่าไว้
function variablesOf(id: string): string[] {
  const block = read('app/globals.css').match(new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]*)\\}`))
  return [...(block?.[1] ?? '').matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]).sort()
}

const BUTTON = ['--color-primary', '--color-on-primary', '--radius-button', '--font-ui']

describe('ไฟล์ของธีม', () => {
  it('ทุกธีมนอกจากเล่มเดิมตั้งตัวแปรครบชุดเดียวกัน', () => {
    const wanted = variablesOf('polaroid')
    expect(wanted.length).toBeGreaterThan(20)
    for (const id of ALL_THEME_IDS.filter((id) => id !== 'classic')) {
      expect({ id, variables: variablesOf(id).filter((name) => !BUTTON.includes(name)) }).toEqual({ id, variables: wanted })
    }
  })

  it('สีและมุมปุ่มเป็นของส่วนกลาง ทุกธีมใช้ค่าเดียวกัน', () => {
    for (const id of ALL_THEME_IDS) {
      const changed = variablesOf(id).filter((name) => BUTTON.includes(name))
      expect({ id, changed }).toEqual({ id, changed: [] })
    }
  })

  it('ภาพตัวอย่างมีไฟล์จริงและถูกเก็บไว้ใช้ออฟไลน์', () => {
    const worker = read('public/sw.js')
    for (const { preview } of THEMES) {
      expect({ preview, exists: existsSync(new URL(`../public${preview}`, import.meta.url)) }).toEqual({ preview, exists: true })
      expect(worker).toContain(`'${preview}'`)
    }
  })
})

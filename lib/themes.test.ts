import { existsSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ALL_THEME_IDS, DEFAULT_THEME_ID, readStoredTheme, storeTheme, THEME_IDS, themeScript, toThemeId } from './theme-choice'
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

  it.each([...THEME_IDS, 'classic', 'ไม่มีธีมนี้', null])('สคริปต์ก่อนวาดหน้าเลือกธีมตรงกับที่แอปใช้ ทุกขนาดจอ: เก็บไว้ %s', (stored) => {
    const setAttribute = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => stored })
    vi.stubGlobal('document', { documentElement: { setAttribute } })
    new Function(themeScript())()
    expect(setAttribute).toHaveBeenCalledWith('data-theme', toThemeId(stored))
  })

  it('ทุกรหัสธีมมีชื่อ ภาพตัวอย่าง และตัวโหลด', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([...THEME_IDS])
    for (const theme of THEMES) expect(theme.name && theme.preview && theme.load).toBeTruthy()
  })

  it('ธีมตั้งต้นอยู่ในรายการเลือก ธีมที่ซ่อนไว้ยังโหลดได้', () => {
    expect(THEME_IDS).toContain(DEFAULT_THEME_ID)
    for (const id of ALL_THEME_IDS) expect(themeInfo(id).load).toBeTruthy()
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

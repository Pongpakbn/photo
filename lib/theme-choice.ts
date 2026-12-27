// การเลือกธีม เป็นโค้ดล้วนที่ไม่ import อะไร เพราะ layout ฝั่งเซิร์ฟเวอร์ใช้สร้างสคริปต์ก่อนวาดหน้า
// จำต่อเครื่องใน localStorage ไม่เข้าไฟล์สำรอง

export const ALL_THEME_IDS = ['polaroid', 'classic', 'timeline', 'film', 'postcard', 'scrapbook', 'magazine', 'minimal'] as const
export type ThemeId = (typeof ALL_THEME_IDS)[number]

// ซ่อนจากรายการเลือกแต่โค้ดยังอยู่ เอาชื่อออกจากชุดนี้เพื่อเปิดกลับ classic ยังใช้บนจอเล็ก ที่เหลือยังขัดไม่เสร็จ
const HIDDEN_THEME_IDS: readonly ThemeId[] = ['classic', 'timeline', 'scrapbook', 'magazine', 'minimal']
export const THEME_IDS: readonly ThemeId[] = ALL_THEME_IDS.filter((id) => !HIDDEN_THEME_IDS.includes(id))

export const DEFAULT_THEME_ID: ThemeId = 'polaroid' // ธีมตั้งต้นบนจอกว้าง
export const COMPACT_THEME_ID: ThemeId = 'classic' // จอเล็กใช้ธีมนี้เสมอ
export const WIDE_QUERY = '(min-width: 1024px)'
export const THEME_STORAGE_KEY = 'year-book:theme'

export function toThemeId(value: string | null): ThemeId {
  return THEME_IDS.find((id) => id === value) ?? DEFAULT_THEME_ID
}

export function activeThemeId(chosen: ThemeId, isWide: boolean): ThemeId {
  return isWide ? chosen : COMPACT_THEME_ID
}

export function readStoredTheme(): ThemeId {
  try {
    return toThemeId(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return DEFAULT_THEME_ID
  }
}

export function storeTheme(id: ThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id)
  } catch {
    // เก็บไม่ได้ก็ยังใช้ธีมที่เลือกไปจนปิดแท็บ
  }
}

// รันใน <head> ก่อนวาดหน้าแรก จอว่างระหว่างรอจึงเป็นสีพื้นของธีมที่จะใช้ ไม่ใช่ของธีมอื่น
export function themeScript(): string {
  const [key, query, ids, wide, compact] = [THEME_STORAGE_KEY, WIDE_QUERY, THEME_IDS, DEFAULT_THEME_ID, COMPACT_THEME_ID].map((value) =>
    JSON.stringify(value),
  )
  return `(function(){var t=${wide};try{var s=localStorage.getItem(${key});if(${ids}.indexOf(s)>=0)t=s}catch(e){}if(!window.matchMedia(${query}).matches)t=${compact};document.documentElement.setAttribute('data-theme',t)})()`
}

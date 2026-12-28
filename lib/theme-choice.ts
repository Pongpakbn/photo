// การเลือกธีม เป็นโค้ดล้วนที่ไม่ import อะไร เพราะ layout ฝั่งเซิร์ฟเวอร์ใช้สร้างสคริปต์ก่อนวาดหน้า
// จำต่อเครื่องใน localStorage ไม่เข้าไฟล์สำรอง

export const THEME_IDS = ['polaroid', 'film', 'postcard', 'scrapbook', 'magazine'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const DEFAULT_THEME_ID: ThemeId = 'polaroid' // ใช้แทนเมื่อโหลดธีมที่เลือกไม่ได้ด้วย
export const PHONE_QUERY = '(max-width: 767px)'
export const TALL_QUERY = '(max-width: 1023px) and (orientation: portrait)' // มือถือหรือแท็บเล็ตแนวตั้ง ฉากฉายรูปจัดใหม่ ตรงกับ isTall ใน slideshow-spread
export const THEME_STORAGE_KEY = 'year-book:theme'

export function toThemeId(value: string | null): ThemeId {
  return THEME_IDS.find((id) => id === value) ?? DEFAULT_THEME_ID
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
  const [key, ids, initial] = [THEME_STORAGE_KEY, THEME_IDS, DEFAULT_THEME_ID].map((value) => JSON.stringify(value))
  return `(function(){var t=${initial};try{var s=localStorage.getItem(${key});if(${ids}.indexOf(s)>=0)t=s}catch(e){}document.documentElement.setAttribute('data-theme',t)})()`
}

// สีปกเลือกได้อิสระ ตัวหนังสือจึงต้องปรับตามความสว่างของสีที่เลือก

// ความสว่างตามสูตรของ WCAG เกิน 0.3 ตัวหนังสือขาวจะคอนทราสต์ไม่ถึง 3:1
export function isLightColor(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3
}

// สีตัวหนังสือบนพื้นสีนี้
export function inkOn(hex: string): string {
  return isLightColor(hex) ? 'var(--color-ink)' : '#fff'
}

// ใช้สีนี้เป็นตัวหนังสือบนพื้นขาว สีอ่อนต้องผสมดำให้อ่านออก
export function asTextColor(hex: string): string {
  return isLightColor(hex) ? `color-mix(in srgb, ${hex} 55%, black)` : hex
}

// สีอ่อนลง สำหรับพื้นและช่องเดือน
export function paler(hex: string, percent: number): string {
  return `color-mix(in srgb, ${hex} ${percent}%, white)`
}

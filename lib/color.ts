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

const MIN_CONTRAST = 4.5

const channels = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(channels(a)), luminance(channels(b))].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

// ใช้สีนี้เป็นตัวหนังสือ บนพื้นสว่าง (ไม่ส่ง darkBackground) สีอ่อนผสมดำ
// บนพื้นมืดผสมขาวทีละน้อยจนได้คอนทราสต์ 4.5:1 กับพื้นนั้น
export function asTextColor(hex: string, darkBackground?: string): string {
  if (!darkBackground) return isLightColor(hex) ? `color-mix(in srgb, ${hex} 55%, black)` : hex
  for (let white = 0; ; white += 0.05) {
    const mixed = `#${channels(hex)
      .map((value) => Math.round(value + (255 - value) * Math.min(1, white)).toString(16).padStart(2, '0'))
      .join('')}`
    if (white >= 1 || contrast(mixed, darkBackground) >= MIN_CONTRAST) return mixed
  }
}

// สีอ่อนลง สำหรับพื้นและช่องเดือน
export function paler(hex: string, percent: number): string {
  return `color-mix(in srgb, ${hex} ${percent}%, white)`
}

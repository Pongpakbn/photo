// ความเร็วของการฉายรูป จำต่อเครื่องใน localStorage ไม่เข้าไฟล์สำรอง
export const SPEEDS = [1, 1.5, 2] as const
export type Speed = (typeof SPEEDS)[number]

const KEY = 'year-book:slideshow-speed'

export function toSpeed(value: string | null): Speed {
  return SPEEDS.find((speed) => String(speed) === value) ?? 1
}

// กดวนไปเรื่อยๆ เร็วสุดแล้วกลับมาปกติ
export function nextSpeed(speed: Speed): Speed {
  return SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
}

export function readSpeed(): Speed {
  try {
    return toSpeed(localStorage.getItem(KEY))
  } catch {
    return 1
  }
}

export function saveSpeed(speed: Speed): void {
  try {
    localStorage.setItem(KEY, String(speed))
  } catch {
    // เก็บไม่ได้ก็ยังใช้ได้จนกว่าจะปิดการฉาย
  }
}

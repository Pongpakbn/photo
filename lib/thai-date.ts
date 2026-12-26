export const MONTH_NAMES = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]

export const MONTH_ABBRS = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
]

// อ่านจากข้อความตรงๆ ไม่ผ่าน Date เพื่อไม่ให้วันเลื่อนตาม timezone
function dayAndMonth(takenAt: string) {
  return { day: Number(takenAt.slice(8, 10)), month: MONTH_ABBRS[Number(takenAt.slice(5, 7)) - 1] }
}

export function shortDate(takenAt: string): string {
  const { day, month } = dayAndMonth(takenAt)
  return `${day} ${month}`
}

export function longDate(takenAt: string): string {
  return `${shortDate(takenAt)} ${takenAt.slice(0, 4)}`
}

// 12:00:00 พอดีคือค่าที่แอปเติมให้ตอนผู้ใช้ใส่วันเอง ไม่ใช่เวลาที่ถ่ายจริง จึงไม่แสดง
export function clockTime(takenAt: string): string | undefined {
  const time = takenAt.slice(11)
  return time === '12:00:00' ? undefined : time.slice(0, 5)
}

// ไม่นับสระบนล่างและวรรณยุกต์ เพราะไม่กินความกว้าง ใช้ย่อชื่อให้พอดีบรรทัด
export function countLetters(name: string): number {
  return Math.max(1, name.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length)
}

export function coverDate(takenAts: (string | undefined)[], year: number, month: number): string {
  const dates = takenAts.filter((takenAt) => takenAt !== undefined).sort()
  if (dates.length === 0) return `${MONTH_ABBRS[month - 1]} ${year}`

  const first = dayAndMonth(dates[0])
  const last = dayAndMonth(dates[dates.length - 1])
  if (first.month !== last.month) return `${first.day} ${first.month} ถึง ${last.day} ${last.month}`
  if (first.day !== last.day) return `${first.day} ถึง ${last.day} ${last.month}`
  return `${last.day} ${last.month}`
}

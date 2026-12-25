const YEAR_COLORS = ['#e0492f', '#1f8a6d', '#2b4bb5'] // เริ่มที่ปี 2024 ปีอื่นวนใช้

export function yearColor(year: number): string {
  return YEAR_COLORS[(((year - 2024) % 3) + 3) % 3]
}

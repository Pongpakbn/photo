// สีแนะนำแบบเม็ดสีจิตรกร ผู้ใช้เลือกสีอื่นเองได้
// legacy = ค่าสีชุดก่อน ข้อมูลที่บันทึกหรือส่งออกไว้แล้วยังเก็บค่านั้นอยู่
export const COVER_COLORS = [
  { name: 'เขียววิริเดียน', value: '#1f8a6d', legacy: '#3f6b45' },
  { name: 'ฟ้าเทอร์ควอยซ์', value: '#1596a8', legacy: '#0b7378' },
  { name: 'แดงเวอร์มิลเลียน', value: '#e0492f', legacy: '#b8351f' },
  { name: 'น้ำเงินอัลตรามารีน', value: '#2b4bb5', legacy: '#2347c5' },
  { name: 'เหลืองโอเคอร์', value: '#b87d0e', legacy: '#8a5a00' },
  { name: 'ชมพูแมดเดอร์', value: '#d6456b', legacy: '#8c2f5b' },
  { name: 'ม่วงไวโอเล็ต', value: '#7a52a8', legacy: '#5a4a8a' },
  { name: 'น้ำตาลเซียนนา', value: '#b35a2b', legacy: '#8f3f22' },
]

export function currentColor(saved: string): string {
  return COVER_COLORS.find((color) => color.legacy === saved)?.value ?? saved
}

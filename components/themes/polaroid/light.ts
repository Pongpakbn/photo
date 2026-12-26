// แสงห้อง: ตามเวลาเครื่อง สลับเองได้จนกว่าจะปิดแท็บ (sessionStorage)
import { useSyncExternalStore } from 'react'
import { isEveningHour } from '@/lib/wall'

const KEY = 'year-book:light'
const listeners = new Set<() => void>()
let picked: string | null = null // ใช้เมื่อ sessionStorage ถูกปิด

function readIsEvening(): boolean {
  let value = picked
  try {
    value = sessionStorage.getItem(KEY) ?? picked
  } catch {
    // อ่านไม่ได้ ใช้ค่าในหน่วยความจำ
  }
  return value ? value === 'eve' : isEveningHour(new Date().getHours())
}

// ใส่ที่ <html> หน้าดูรูปของส่วนกลางจะได้ใช้แสงเดียวกัน ธีมอื่นไม่มีสไตล์ของค่านี้
function applyLight(): void {
  document.documentElement.dataset.light = readIsEvening() ? 'eve' : 'day'
}

// ใส่ตั้งแต่โค้ดธีมโหลดเสร็จ กลางคืนจะได้ไม่เห็นผนังเช้าแวบ
if (typeof document !== 'undefined') applyLight()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function useLight(): { isEvening: boolean; toggle: () => void } {
  const isEvening = useSyncExternalStore(subscribe, readIsEvening, () => false)
  function toggle() {
    picked = isEvening ? 'day' : 'eve'
    try {
      sessionStorage.setItem(KEY, picked)
    } catch {
      // เก็บไม่ได้ก็ยังสลับได้จนกว่าจะรีเฟรช
    }
    applyLight()
    listeners.forEach((listener) => listener())
  }
  return { isEvening, toggle }
}

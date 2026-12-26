'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

// ลงทะเบียน Service Worker เฉพาะโหมด production เพื่อไม่ให้แคชไฟล์ระหว่างพัฒนา
export default function ServiceWorker() {
  const pathname = usePathname()

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
  }, [])

  // เปิดหน้าไหนก็บอกให้เก็บหน้านั้นไว้ เปิดทางลิงก์ในแอปจะได้ดูออฟไลน์ได้ด้วย
  // ครั้งแรกที่เข้า ready รอจน Service Worker พร้อม
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.ready.then((registration) => registration.active?.postMessage({ type: 'cache-page', url: location.href })).catch(() => {})
  }, [pathname])

  return null
}

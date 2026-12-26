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

  // บอกไฟล์ /_next/static/ ที่โหลดไปแล้ว (โค้ด CSS ฟอนต์) ให้เก็บ เปิดครั้งแรกครั้งเดียวก็ใช้ออฟไลน์ได้
  // ฟังต่อไปเรื่อยๆ ธีมหรือแผนที่ที่โหลดทีหลังจึงถูกส่งด้วย
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    let observer: PerformanceObserver | undefined
    let isCancelled = false
    navigator.serviceWorker.ready
      .then((registration) => {
        if (isCancelled) return
        observer = new PerformanceObserver((list) => {
          const urls = list.getEntries().flatMap((entry) => (entry.name.includes('/_next/static/') ? [entry.name] : []))
          if (urls.length > 0) registration.active?.postMessage({ type: 'cache-assets', urls })
        })
        observer.observe({ type: 'resource', buffered: true })
      })
      .catch(() => {})
    return () => {
      isCancelled = true
      observer?.disconnect()
    }
  }, [])

  return null
}

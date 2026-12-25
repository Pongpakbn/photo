'use client'

import { useEffect } from 'react'

// ลงทะเบียน Service Worker เฉพาะโหมด production เพื่อไม่ให้แคชไฟล์ระหว่างพัฒนา
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
  }, [])

  return null
}

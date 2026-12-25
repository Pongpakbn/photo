import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

export const LEAVE_MESSAGE = 'ยังไม่ได้บันทึก ออกจากหน้านี้เลยไหม'

// เมื่อมีของยังไม่บันทึก ถามก่อนปิดแท็บ รีเฟรช หรือกด Back
export function useLeaveGuard(isDirty: boolean) {
  const router = useRouter()
  const removeGuard = useRef<() => void>(null)

  useEffect(() => {
    if (!isDirty) return
    // ซ้อนประวัติหนึ่งชั้น กด Back ครั้งแรกจึงยังอยู่หน้านี้และถามได้
    window.history.pushState(null, '', window.location.href)

    function onPopState() {
      if (window.confirm(LEAVE_MESSAGE)) {
        remove()
        window.history.back()
      } else {
        window.history.pushState(null, '', window.location.href)
      }
    }
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    function remove() {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('beforeunload', onBeforeUnload)
      removeGuard.current = null
    }

    window.addEventListener('popstate', onPopState)
    window.addEventListener('beforeunload', onBeforeUnload)
    removeGuard.current = remove
    return remove
  }, [isDirty])

  // ออกไปหน้าอื่นโดยไม่ถาม ต้องถอดประวัติที่ซ้อนไว้ก่อน
  return function leaveTo(href: string) {
    if (!removeGuard.current) return router.replace(href)
    removeGuard.current()
    window.addEventListener('popstate', () => router.replace(href), { once: true })
    window.history.back()
  }
}

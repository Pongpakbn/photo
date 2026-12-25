import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

export const LEAVE_MESSAGE = 'ยังไม่ได้บันทึก ออกจากหน้านี้เลยไหม'

const GUARD_KEY = '__yearBookLeaveGuard'

function hasGuardState(): boolean {
  const state = window.history.state
  return typeof state === 'object' && state !== null && GUARD_KEY in state
}

function pushGuardState() {
  if (hasGuardState()) return
  const state = typeof window.history.state === 'object' && window.history.state !== null ? window.history.state : {}
  window.history.pushState({ ...state, [GUARD_KEY]: true }, '', window.location.href)
}

// เมื่อมีของยังไม่บันทึก ถามก่อนปิดแท็บ รีเฟรช หรือกด Back
export function useLeaveGuard(isDirty: boolean) {
  const router = useRouter()
  const removeGuard = useRef<() => void>(null)

  useEffect(() => {
    if (!isDirty) return
    // ซ้อนประวัติหนึ่งชั้นโดยรักษา state ของ Next.js ไว้ และไม่ซ้อนซ้ำใน Strict Mode
    pushGuardState()

    function onPopState() {
      if (window.confirm(LEAVE_MESSAGE)) {
        remove()
        window.history.back()
      } else {
        pushGuardState()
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
    removeGuard.current?.()
    if (!hasGuardState()) return router.replace(href)

    let navigated = false
    const go = () => {
      if (navigated) return
      navigated = true
      window.removeEventListener('popstate', go)
      clearTimeout(timer)
      router.replace(href)
    }
    const timer = window.setTimeout(go, 150)
    window.addEventListener('popstate', go, { once: true })
    window.history.back()
  }
}

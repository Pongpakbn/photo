import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { ask, type Question } from '@/lib/ask'
import { BOOK_HREF } from '@/lib/routes'

// ปิดแท็บหรือรีเฟรช เบราว์เซอร์บังคับใช้กล่องของตัวเอง กล่องนี้ใช้ได้เฉพาะตอนไปหน้าอื่นในแอป
export const LEAVE_QUESTION: Question = {
  title: 'ออกโดยไม่บันทึกไหม',
  body: 'สิ่งที่แก้ในหน้านี้จะหายไป',
  confirm: 'ออกเลย',
  cancel: 'แก้ต่อ',
}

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

// กำลังถอดชั้นที่ซ้อนไว้เอง popstate ที่ตามมาไม่ใช่ผู้ใช้กด Back
let isPopping = false

function popGuardState() {
  if (isPopping || !hasGuardState()) return
  isPopping = true
  // รอให้ตัวฟังทุกตัวของ popstate นี้ทำงานก่อน จึงถือว่าถอดเสร็จ
  window.addEventListener('popstate', () => setTimeout(() => (isPopping = false)), { once: true })
  window.history.back()
}

// เอา ?photo= ออกจาก URL ถ้ามีชั้นที่ซ้อนไว้ต้องคงเครื่องหมายไว้ให้ถอดได้ แล้วเอาออกจากชั้นข้างใต้หลังถอดด้วย
export function clearPhotoParam() {
  if (!new URLSearchParams(window.location.search).has('photo')) return
  const isGuarded = hasGuardState()
  window.history.replaceState(isGuarded ? { [GUARD_KEY]: true } : null, '', window.location.pathname)
  if (isGuarded) window.addEventListener('popstate', () => setTimeout(clearPhotoParam), { once: true })
}

// เมื่อมีของยังไม่บันทึก ถามก่อนปิดแท็บ รีเฟรช หรือกด Back
export function useLeaveGuard(isDirty: boolean) {
  const router = useRouter()
  const removeGuard = useRef<() => void>(null)

  useEffect(() => {
    if (!isDirty) return
    // ซ้อนประวัติหนึ่งชั้นโดยรักษา state ของ Next.js ไว้ และไม่ซ้อนซ้ำใน Strict Mode
    pushGuardState()

    // ซ้อนประวัติกลับทันทีระหว่างรอคำตอบ กด Back ซ้ำจะได้ยังไม่หลุดออกไป ยืนยันแล้วจึงถอยสองชั้น
    async function onPopState() {
      pushGuardState()
      if (isPopping) return // เพิ่งบันทึกผ่านแล้วไม่ผ่านอีกระหว่างถอดชั้นเดิม
      // ระหว่างรอคำตอบ หน้านี้อาจบันทึกเสร็จหรือถูกปิดไปแล้ว
      if (!(await ask(LEAVE_QUESTION)) || removeGuard.current !== remove) return
      remove()
      // เปิดหน้านี้เป็นหน้าแรกของแท็บ ไม่มีที่ให้ถอย ไปหน้าแรกแทน
      const timer = window.setTimeout(() => router.replace(BOOK_HREF), 300)
      for (const type of ['popstate', 'pagehide']) window.addEventListener(type, () => clearTimeout(timer), { once: true })
      window.history.go(-2)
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
    return () => {
      const isDone = removeGuard.current === remove // ยังไม่ถูกถอดโดยการออกจากหน้า
      remove()
      // บันทึกสำเร็จหรือทิ้งแล้ว ถอดชั้นที่ซ้อนไว้ ไม่อย่างนั้นต้องกด Back สองครั้ง
      // รอหนึ่งจังหวะ Strict Mode หรือการบันทึกที่พลาดซ้ำจะตั้งกลับมาทันที
      if (isDone) setTimeout(() => removeGuard.current === null && popGuardState())
    }
  }, [isDirty, router])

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

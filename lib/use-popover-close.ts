import { useEffect, type FocusEvent, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'

type Options = {
  isOpen: boolean
  close: () => void
  container: RefObject<HTMLElement | null> // ครอบทั้งปุ่มที่กดเปิดและกล่องที่เปิด
  button: RefObject<HTMLButtonElement | null>
}

// กล่องที่เปิดจากปุ่ม ปิดเมื่อกด Esc คลิกข้างนอก หรือโฟกัสย้ายออกไป คืน handler ให้ใส่ที่ container
export function usePopoverClose({ isOpen, close, container, button }: Options) {
  // ฟังทั้งหน้า Esc และการคลิกข้างนอกต้องปิดได้แม้โฟกัสไม่ได้อยู่ในกล่อง
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      close()
      button.current?.focus()
    }
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) close()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [isOpen, close, container, button])

  return {
    // ไม่มีปลายทางไม่นับ เช่น Safari ไม่โฟกัสปุ่มที่คลิก ถ้าปิดตอนนั้นคลิกจะหาย
    onBlur(event: FocusEvent<HTMLElement>) {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
    },
    // Tab ออกจากหน้าไปที่แถบของเบราว์เซอร์ก็ไม่มีปลายทางเหมือนกัน จึงดูหลังโฟกัสย้ายแล้วอีกชั้น
    onKeyDown(event: ReactKeyboardEvent) {
      if (event.key !== 'Tab') return
      setTimeout(() => {
        if (!container.current?.contains(document.activeElement)) close()
      })
    },
  }
}

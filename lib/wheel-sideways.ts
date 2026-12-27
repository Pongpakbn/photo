import { useEffect } from 'react'

const LINE = 40 // Firefox บางเครื่องส่งล้อเมาส์มาเป็นบรรทัด
const NOTCH = 50 // ล้อเมาส์ส่งมาทีละก้าวใหญ่ ทัชแพดส่งถี่ทีละนิดและลื่นอยู่แล้ว
const PAUSE = 150 // มิลลิวินาทีที่เงียบไปแล้วถือว่าหยุดเลื่อน

type Wheel = Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'shiftKey'>

const isSideways = (wheel: Wheel) => wheel.shiftKey || Math.abs(wheel.deltaX) >= Math.abs(wheel.deltaY)

// ตำแหน่งใหม่ของแถบเมื่อหมุนล้อ ไม่คืนค่าเมื่อควรปล่อยให้เบราว์เซอร์จัดการเอง:
// ซูม เลื่อนแนวนอนอยู่แล้ว หรือสุดปลายแล้วจึงให้หน้าเว็บเลื่อนต่อ
// page คือความกว้างที่เห็น ใช้เมื่อตั้งเมาส์ให้เลื่อนทีละหน้าจอ
export function wheelTarget(wheel: Wheel, from: number, max: number, page: number): number | undefined {
  if (wheel.ctrlKey || isSideways(wheel)) return
  const step = wheel.deltaY * [1, LINE, page][wheel.deltaMode]
  if (step > 0 ? from >= max - 1 : from <= 1) return
  return Math.min(max, Math.max(0, from + step))
}

// หมุนล้อเมาส์บนแถบแนวนอนแล้วแถบเลื่อนซ้ายขวา
export function useWheelSideways(element: HTMLElement | null) {
  useEffect(() => {
    if (!element) return
    let target: number | undefined // ปลายทางที่ยังเลื่อนไปไม่ถึง หมุนต่อจึงนับจากตรงนี้
    let timer: ReturnType<typeof setTimeout> | undefined
    let last = -Infinity
    let isTouchpad = false // ปัดเร็วก็ส่งค่าใหญ่เท่าล้อเมาส์ได้ จึงจำไว้จนกว่าจะหยุดปัด
    const calm = matchMedia('(prefers-reduced-motion: reduce)')

    function onWheel(event: WheelEvent) {
      const isFine = event.deltaMode === 0 && Math.abs(event.deltaY) < NOTCH
      isTouchpad = isFine || (isTouchpad && event.timeStamp - last < PAUSE)
      last = event.timeStamp
      if (isSideways(event)) settle()
      const next = wheelTarget(event, target ?? element!.scrollLeft, element!.scrollWidth - element!.clientWidth, element!.clientWidth)
      if (next === undefined) return
      event.preventDefault()
      const smooth = !calm.matches && !isTouchpad
      target = smooth ? next : undefined
      element!.scrollTo({ left: next, behavior: smooth ? 'smooth' : 'instant' })
      settleSoon()
    }
    function settle() {
      target = undefined
    }
    // นับจาก scroll ครั้งสุดท้าย ไม่ใช้ scrollend เพราะ Safari รุ่นก่อนไม่มี
    function settleSoon() {
      clearTimeout(timer)
      timer = setTimeout(settle, PAUSE)
    }

    // React ผูก wheel แบบ passive จึงห้ามหน้าเว็บเลื่อนตามไม่ได้ ต้องผูกเอง
    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('scroll', settleSoon, { passive: true })
    element.addEventListener('keydown', settle)
    element.addEventListener('pointerdown', settle)
    return () => {
      clearTimeout(timer)
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('scroll', settleSoon)
      element.removeEventListener('keydown', settle)
      element.removeEventListener('pointerdown', settle)
    }
  }, [element])
}

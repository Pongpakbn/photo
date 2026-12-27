// ของที่ฉากฉายรูปหลายธีมใช้เหมือนกัน: ชิ้นที่ต้องมีใน DOM กับขนาดจอ เปลี่ยนเฉพาะเมื่อจำเป็น
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { clamp, END_READY, type View } from './slideshow-spread'

const viewNow = (): View => ({ width: window.innerWidth, height: window.innerHeight })

// เรียก sync(time) ต้นของ draw ทุกเฟรม แล้วใช้ค่าที่คืนมาวาด
export function useStageFrame<T>(shownAt: (time: number) => T) {
  const [view, setView] = useState(viewNow)
  const [shown, setShown] = useState(() => shownAt(0))

  function sync(time: number): { shown: T; view: View } {
    const wanted = shownAt(time)
    const now = viewNow()
    // ต้องมีชิ้นนั้นในเฟรมนี้เลย ไม่งั้นกดข้ามแล้วเห็นจอว่างหนึ่งเฟรม
    if (JSON.stringify(wanted) !== JSON.stringify(shown) || now.width !== view.width || now.height !== view.height) {
      flushSync(() => {
        setShown(wanted)
        setView(now)
      })
    }
    return { shown: wanted, view: now }
  }

  return { view, shown, sync }
}

// ข้อความตอนจบขึ้นหลังรูปเริ่มแผ่ since คือวินาทีตั้งแต่เข้าช่วงจบ
export function showEnd(element: HTMLElement | null, since: number) {
  if (!element) return
  element.style.opacity = String(clamp((since - END_READY) / 0.6 + 1))
  element.style.visibility = since > 0 ? '' : 'hidden' // โปรแกรมอ่านหน้าจอไม่อ่านสรุปก่อนจบ
}

// โปรแกรมอ่านหน้าจออ่านเฉพาะด้านที่หันมา ลูกของ flip คือหน้ารูปกับหลังรูป (มีเมื่อมีโน้ต)
export function hideBack(flip: Element, turn: number) {
  const [front, back] = flip.children
  front.ariaHidden = turn > 90 ? 'true' : null
  if (back) back.ariaHidden = turn > 90 ? null : 'true'
}

// หน้าสถานที่โหลดรูปเฉพาะแถวที่ใกล้จอ ทุกธีมใช้ชุดเดียวกัน
import { useEffect, useEffectEvent, useRef, useState } from 'react'

export type BoxSize = { width: number; viewportHeight: number }

// ความกว้างของกล่องกับความสูงจอ ธีมใช้คำนวณขนาดรูปแล้วจัดแถว
export function useBoxSize() {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<BoxSize>()

  useEffect(() => {
    if (!element) return
    function measure() {
      const next = { width: element!.clientWidth, viewportHeight: window.innerHeight }
      setSize((current) => (current?.width === next.width && current.viewportHeight === next.viewportHeight ? current : next))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [element])

  return { element, setElement, size }
}

export type PhotoRow = { key: string; ids: string[] } // แถวในหน้าต้องมี data-row="<key>"

type Options = {
  element: HTMLElement | null // กล่องที่ครอบทุกแถว
  rows: PhotoRow[]
  onNeed: (photoIds: string[]) => void // รูปของแถวที่ใกล้จอ ส่งครบทั้งชุดทุกครั้งที่เปลี่ยน
  margin?: string // ระยะเผื่อรอบจอ
  isScroller?: boolean // element เลื่อนในตัวเอง (เช่นฟิล์มแนวนอน) ระยะเผื่อของจอใช้ไม่ได้
  extraRows?: number // เผื่อแถวข้างเคียงอีกข้างละเท่านี้
}

export function useNearPhotos({ element, rows, onNeed, margin = '600px 0px', isScroller = false, extraRows = 0 }: Options) {
  // แถวที่อยู่ใกล้จอ พร้อมบอกว่าวัดจากการจัดแถวชุดไหน
  const [near, setNear] = useState<{ layout: string; keys: ReadonlySet<string> }>({ layout: '', keys: new Set() })
  const rowKeys = rows.map((row) => row.key).join()
  const isMeasured = near.layout === rowKeys
  const isNear = rows.map((row) => near.keys.has(row.key))
  const neededKey = rows
    .filter((_, index) => isNear.slice(Math.max(0, index - extraRows), index + extraRows + 1).includes(true))
    .flatMap((row) => row.ids)
    .join()

  useEffect(() => {
    if (!element || !rowKeys) return
    // ครั้งแรก observer แจ้งครบทุกแถวพร้อมกัน ชุดนี้จึงใช้ได้ตั้งแต่ครั้งแรกที่แจ้ง
    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = (entry.target as HTMLElement).dataset.row!
          if (entry.isIntersecting) seen.add(key)
          else seen.delete(key)
        }
        setNear({ layout: rowKeys, keys: new Set(seen) })
      },
      { root: isScroller ? element : null, rootMargin: margin },
    )
    element.querySelectorAll('[data-row]').forEach((row) => observer.observe(row))
    return () => observer.disconnect()
  }, [element, rowKeys, margin, isScroller])

  // จัดแถวใหม่ (ย่อขยายจอ) แล้วยังไม่ได้วัด ให้คงรูปชุดเดิมไว้ ไม่อย่างนั้นรูปบนจอถูกทิ้งแล้วโหลดซ้ำ
  const notify = useEffectEvent((ids: string[]) => onNeed(ids))
  useEffect(() => {
    if (isMeasured) notify(neededKey ? neededKey.split(',') : [])
  }, [isMeasured, neededKey])
}

// สลับมาธีมนี้หรือเปิดจาก ?photo= ขณะรูปเปิดอยู่ เลื่อนไปหารูปนั้นเมื่อจัดแถวแล้ว ปิดรูปจะเห็นและโฟกัสกลับได้
export function useRevealPhoto(element: HTMLElement | null, isLaidOut: boolean, viewingPhotoId: string | undefined) {
  const toReveal = useRef(viewingPhotoId)
  useEffect(() => {
    if (!element || !isLaidOut || !toReveal.current) return
    element.querySelector(`[data-photo-id="${toReveal.current}"]`)?.scrollIntoView({ block: 'center', inline: 'center' })
    toReveal.current = undefined
  }, [element, isLaidOut])
}

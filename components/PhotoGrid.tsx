import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { DraftPhoto } from '@/lib/use-draft-photos'

type PhotoGridProps = {
  photos: DraftPhoto[] // เรียงแล้ว
  selectedId?: string
  coverId?: string
  onSelect: (id: string) => void
  onMove: (fromId: string, toId: string) => void
  children?: ReactNode // ช่องต่อท้ายแถว เช่นปุ่มเพิ่มรูป
}

export default function PhotoGrid({ photos, selectedId, coverId, onSelect, onMove, children }: PhotoGridProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const stopDrag = useRef<(() => void) | null>(null)

  useEffect(() => () => stopDrag.current?.(), [])

  // ฟังที่ window เพราะปุ่มที่จับอยู่ถูกย้ายตำแหน่งใน DOM ระหว่างลาก
  function startDrag(event: PointerEvent, fromId: string) {
    event.preventDefault()
    stopDrag.current?.()
    setDraggingId(fromId)
    let lastOverId = fromId

    function onPointerMove(move: globalThis.PointerEvent) {
      const overId = document.elementFromPoint(move.clientX, move.clientY)?.closest<HTMLElement>('[data-photo-id]')?.dataset.photoId
      if (!overId || overId === lastOverId) return
      lastOverId = overId
      if (overId !== fromId) onMove(fromId, overId)
    }
    function stop() {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      stopDrag.current = null
      setDraggingId(null)
    }

    stopDrag.current = stop
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
  }

  return (
    <ul className="flex flex-wrap gap-3">
      {photos.map((photo, index) => {
        const isDragging = photo.id === draggingId
        return (
          <li
            key={photo.id}
            data-photo-id={photo.id}
            className={`relative transition-transform motion-reduce:transition-none ${isDragging ? 'z-10 scale-105 opacity-85 shadow-lg' : ''}`}
          >
            <button
              type="button"
              aria-label={`รูปที่ ${index + 1}${photo.id === coverId ? ' (ปก)' : ''}`}
              aria-pressed={photo.id === selectedId}
              onClick={() => onSelect(photo.id)}
              className={`block h-[84px] w-[108px] bg-surface p-1 outline aria-pressed:outline-3 aria-pressed:outline-ink ${isDragging ? 'outline-3 outline-ink' : 'outline-line'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL */}
              <img src={photo.url} alt="" draggable={false} className="h-full w-full object-cover" />
            </button>
            {photo.id === coverId && <span className="pointer-events-none absolute top-1 left-1 bg-ink px-1.5 text-[15px] text-on-ink">ปก</span>}
            {/* ลากที่ปุ่มจับเท่านั้น ส่วนที่เหลือของรูปยังเลื่อนหน้าจอได้ตามปกติ */}
            <span
              aria-hidden
              title="ลากเพื่อสลับลำดับ"
              onPointerDown={(event) => startDrag(event, photo.id)}
              className={`absolute right-0 bottom-0 flex h-11 w-11 touch-none items-center justify-center bg-surface/90 text-[20px] select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            >
              ⠿
            </span>
          </li>
        )
      })}
      {children && <li>{children}</li>}
    </ul>
  )
}

'use client'

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import PhotoBack from '@/components/PhotoBack'
import { ask } from '@/lib/ask'
import { countView } from '@/lib/store'
import { shortDate } from '@/lib/thai-date'
import type { ViewPhoto } from '@/lib/themes'
import { useLeaveGuard } from '@/lib/use-leave-guard'
import { noteSaver, useNoteDraft } from '@/lib/use-note-draft'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

const SWIPE_MIN_PX = 50
const DISCARD_QUESTION = {
  title: 'ทิ้งโน้ตหลังรูปไหม',
  body: 'บันทึกโน้ตไม่สำเร็จ ถ้าไปต่อ ข้อความที่พิมพ์ไว้จะหายไป',
  confirm: 'ทิ้งข้อความ',
  cancel: 'กลับไปที่โน้ต',
}
const BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-button border border-on-viewer/30 px-4 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer aria-disabled:opacity-35 aria-disabled:hover:bg-transparent'

type PhotoLightboxProps = {
  photos: ViewPhoto[]
  index: number
  color: string // สีประจำสถานที่
  placeName: string // ตราประทับหลังรูป
  onChangeIndex: (next: number) => void
  onClose: () => void
}

// ดูรูปขนาดเต็มจากหน้าอ่านเล่ม ใบที่ธีมยังไม่ได้โหลดรูปเต็มโหลดเองพร้อมใบข้างๆ รองรับคีย์บอร์ดและปัดนิ้ว
// พลิกดูหลังรูปและเขียนโน้ตได้ กรอบรูป ระยะรอบรูป และจุดสีเปลี่ยนตามธีมผ่านตัวแปรใน globals.css
export default function PhotoLightbox({ photos, index, color, placeName, onChangeIndex, onClose }: PhotoLightboxProps) {
  // จำตอน render ครั้งแรก ก่อนที่หน้าข้างหลังจะกลายเป็น inert แล้วโฟกัสหลุด
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))
  const closeButton = useRef<HTMLButtonElement>(null)
  const flipButton = useRef<HTMLButtonElement>(null)
  const noteField = useRef<HTMLTextAreaElement>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const pressedOn = useRef<EventTarget | null>(null)
  const isLeaving = useRef(false)
  const photo = photos[index]
  const photoId = photo?.id
  const isFirst = index <= 0
  const isLast = index >= photos.length - 1
  const nearby = [index, index - 1, index + 1].flatMap((at) => (photos[at] && !photos[at].url ? [photos[at].id] : []))
  const { urls: loadedUrls } = usePhotoUrlCache(nearby, 'full')
  const shownId = useRef(photoId)

  // จำเป็น id รูปใบอื่นจึงเริ่มที่ด้านหน้าเสมอ
  const [flippedId, setFlippedId] = useState<string>()
  const isFlipped = flippedId !== undefined && flippedId === photoId
  const wasFlipped = useRef(false)
  const [cardKey, setCardKey] = useState(0) // สร้างการ์ดใหม่เมื่อเปลี่ยนรูปจากด้านหลัง จะได้ไม่หมุนกลับให้เห็น
  const draft = useNoteDraft(photoId)
  const note = draft?.text ?? photo?.note ?? ''

  // บันทึกไม่สำเร็จแล้วกด Back หรือปิดแท็บ ถามก่อน
  useLeaveGuard(draft?.isFailed ?? false)

  // นับยอดเปิดรูป ใบละครั้งต่อการแสดงหนึ่งรอบ
  const countedId = useRef<string>(undefined)
  useEffect(() => {
    if (!photoId || countedId.current === photoId) return
    countedId.current = photoId
    void countView(photoId)
  }, [photoId])

  useEffect(() => {
    shownId.current = photoId
    if (!photoId) return
    const hide = noteSaver.show(photoId)
    // เปลี่ยนรูปหรือหน้าดูรูปถูกปิด บันทึกทันที ที่บันทึกไม่ได้ยังค้างอยู่ใน noteSaver
    return () => {
      hide()
      void noteSaver.flush(photoId).then((isSaved) => isSaved && noteSaver.release(photoId))
    }
  }, [photoId])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      // ธีมถูกสลับขณะเปิดรูป รูปย่อเดิมไม่อยู่แล้ว ให้หารูปเดียวกันในหน้าใหม่
      // เปิดจากลิงก์ ?photo= จะไม่มีปุ่มที่กดเปิด โฟกัสไปที่รูปนั้นในหน้าแทน
      if (opener && opener !== document.body && opener.isConnected) opener.focus()
      else document.querySelector<HTMLElement>(`[data-photo-id="${shownId.current}"]`)?.focus()
    }
  }, [opener])

  useEffect(() => {
    const field = noteField.current
    if (isFlipped && field) {
      field.focus({ preventScroll: true })
      field.setSelectionRange(field.value.length, field.value.length)
      field.scrollTop = 0 // โน้ตยาวเริ่มอ่านจากบรรทัดแรก พิมพ์แล้วจะเลื่อนไปท้ายเอง
    } else if (wasFlipped.current) {
      // โฟกัสอยู่บนด้านที่เพิ่งซ่อน ย้ายออกมาที่ปุ่มพลิก
      const active = document.activeElement
      if (active === document.body || active === field) flipButton.current?.focus()
    }
    wasFlipped.current = isFlipped
  }, [isFlipped])

  function flip() {
    if (!isFlipped) return setFlippedId(photoId)
    setFlippedId(undefined)
    void noteSaver.flush(photoId!)
  }

  // เปลี่ยนรูปหรือปิด ต้องบันทึกให้เสร็จก่อน ไม่สำเร็จให้อยู่ที่เดิมจนกว่าจะยืนยันว่าจะทิ้ง
  async function leave(go: () => void) {
    if (!photoId || isLeaving.current) return
    if (noteSaver.isUnsaved(photoId)) {
      isLeaving.current = true
      const isSaved = await noteSaver.flush(photoId)
      const isDiscarded = !isSaved && (await ask(DISCARD_QUESTION))
      isLeaving.current = false
      if (isDiscarded) noteSaver.discard(photoId)
      else if (!isSaved) return setFlippedId(photoId)
    }
    go()
  }

  const close = () => void leave(onClose)

  function goTo(next: number) {
    if (next < 0 || next >= photos.length) return
    void leave(() => {
      if (isFlipped) setCardKey((key) => key + 1)
      setFlippedId(undefined)
      onChangeIndex(next)
    })
  }

  // ฟังใหม่ทุกครั้งที่ render จะได้เห็นค่าล่าสุดเสมอ
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      if (event.key === 'Escape') {
        event.preventDefault()
        if (isFlipped) flip()
        else close()
      } else if (event.target instanceof HTMLTextAreaElement) {
        return // ลูกศรขยับเคอร์เซอร์ ไม่เปลี่ยนรูป
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goTo(index - 1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(index + 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!photo) return null

  const url = photo.url ?? loadedUrls?.[photo.id]

  function onPointerUp(event: PointerEvent) {
    if (!swipeStart.current) return
    const moveX = event.clientX - swipeStart.current.x
    const moveY = event.clientY - swipeStart.current.y
    swipeStart.current = null
    if (Math.abs(moveX) < SWIPE_MIN_PX || Math.abs(moveX) < Math.abs(moveY)) return
    goTo(moveX < 0 ? index + 1 : index - 1)
  }

  // ปิดเมื่อกดพื้นว่าง ลากเลือกข้อความในโน้ตแล้วปล่อยนอกกระดาษไม่นับ
  function closeFromBackdrop(event: MouseEvent) {
    if (event.target === event.currentTarget && pressedOn.current === event.currentTarget) close()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ดูรูปขนาดเต็ม รูปที่ ${index + 1} จาก ${photos.length}`}
      className="viewer-backdrop fixed inset-0 z-50 flex flex-col justify-between p-4 text-on-viewer"
      onPointerDownCapture={(event) => (pressedOn.current = event.target)}
      onClick={closeFromBackdrop}
    >
      <div className="flex items-center justify-between gap-4">
        <span aria-live="polite" className="text-[15px] text-on-viewer/80">
          <span aria-hidden className="viewer-dot" style={{ backgroundColor: color }} />
          รูปที่ {index + 1} จาก {photos.length}
        </span>
        <button ref={closeButton} type="button" onClick={close} className={BUTTON}>
          ปิด
        </button>
      </div>

      <div
        className="viewer-stage flex min-h-0 flex-1 items-center justify-center touch-pan-y select-none"
        onClick={closeFromBackdrop}
        onPointerDown={(event) => {
          // ดูหลังรูปอยู่ การลากคือการเลือกข้อความหรือเลื่อนอ่าน ไม่เปลี่ยนรูป
          swipeStart.current = isFlipped ? null : { x: event.clientX, y: event.clientY }
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        <div className="viewer-flip" style={{ '--ratio': photo.width / photo.height, '--natural': `${photo.width}px` } as CSSProperties}>
          <div key={cardKey} className="viewer-card" data-flipped={isFlipped || undefined}>
            <div className="viewer-face flex items-center justify-center" inert={isFlipped}>
              {url && (
                // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
                <img src={url} alt={photo.caption ?? ''} draggable={false} className="viewer-photo max-h-full max-w-full object-contain" />
              )}
            </div>
            <div className="viewer-face viewer-face-back viewer-photo select-text bg-print text-on-print" inert={!isFlipped}>
              <PhotoBack
                placeName={placeName}
                takenAt={photo.takenAt}
                text={note}
                draft={draft}
                textRef={noteField}
                onChange={(text) => noteSaver.edit(photo.id, text)}
                onRetry={() => {
                  noteField.current?.focus() // ปุ่มจะหายเมื่อสำเร็จ
                  void noteSaver.flush(photo.id)
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        {(photo.takenAt || photo.caption) && (
          <p className="max-w-[640px] text-center text-[16px] leading-[1.6] text-on-viewer/90">
            {photo.takenAt && <span className="mr-3 font-semibold">{shortDate(photo.takenAt)}</span>}
            {photo.caption}
          </p>
        )}
        {!isFlipped && draft?.isFailed && (
          <p role="alert" className="text-center text-[15px] font-medium">บันทึกโน้ตหลังรูปไม่สำเร็จ ข้อความยังอยู่หลังรูป</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          {photos.length > 1 && (
            <button type="button" onClick={() => goTo(index - 1)} aria-disabled={isFirst} className={BUTTON}>
              <span aria-hidden>‹</span> ก่อนหน้า
            </button>
          )}
          <button ref={flipButton} type="button" onClick={flip} className={BUTTON}>
            {isFlipped ? 'ดูด้านหน้า' : 'ดูหลังรูป'}
          </button>
          {photos.length > 1 && (
            <button type="button" onClick={() => goTo(index + 1)} aria-disabled={isLast} className={BUTTON}>
              ถัดไป <span aria-hidden>›</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

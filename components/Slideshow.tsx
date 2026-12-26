'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { slideDate, startsChapter, type Slide } from '@/lib/slideshow'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

const SLIDE_MS = 4000 // การจางกับซูมอยู่ใน globals.css
const IDLE_MS = 2000
const HISTORY_KEY = '__yearBookSlideshow'
const BUTTON =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-on-viewer/30 px-4 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent'

// เปิดฉายซ้อนประวัติหนึ่งชั้น ปุ่ม Back ของเบราว์เซอร์จึงปิดได้ ปุ่มปิดก็ย้อนประวัติชั้นนั้น
export function useSlideshow() {
  const [slides, setSlides] = useState<Slide[]>()
  const isClosing = useRef(false)

  useEffect(() => {
    if (!slides) return
    function onPopState() {
      isClosing.current = false
      setSlides(undefined)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [slides])

  function play(next: Slide[]) {
    // รีเฟรชขณะฉายอยู่จะเหลือชั้นเดิมค้างไว้ ไม่ซ้อนเพิ่ม
    if (!window.history.state?.[HISTORY_KEY]) window.history.pushState({ ...window.history.state, [HISTORY_KEY]: true }, '')
    setSlides(next)
  }

  function close() {
    if (isClosing.current) return // กด Esc ค้างต้องไม่ย้อนเกินหนึ่งชั้น
    isClosing.current = true
    window.history.back()
  }

  return { slides, play, close }
}

type Frame = { key: number; index: number; url?: string; isFade: boolean }

// ฉายรูปเต็มจอ โหลดเฉพาะรูปที่เห็นกับรูปถัดไป รูปถัดไปยังไม่พร้อมค้างรูปเดิมไว้
// ไหลเองใช้จางสลับ กดข้ามเองเปลี่ยนทันที จะได้ไม่กะพริบเมื่อกดรัวๆ
export default function Slideshow({ slides, onClose }: { slides: Slide[]; onClose: () => void }) {
  // จำตอน render ครั้งแรก ก่อนที่หน้าข้างหลังจะกลายเป็น inert
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))
  const root = useRef<HTMLDivElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const replayButton = useRef<HTMLButtonElement>(null)

  // index เท่ากับจำนวนรูปคือจบแล้ว
  const [wanted, setWanted] = useState({ index: 0, isFade: true })
  const [{ shown, leaving }, setFrames] = useState<{ shown?: Frame; leaving?: Frame }>({})
  const [isPlaying, setIsPlaying] = useState(true)
  const [isIdle, setIsIdle] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const isEnded = wanted.index >= slides.length
  const isRunning = isPlaying && !isEnded

  const needed = [leaving?.index, shown?.index, wanted.index, wanted.index + 1].flatMap((at) =>
    at !== undefined && slides[at] ? [slides[at].photoId] : [],
  )
  const { urls, isCurrent } = usePhotoUrlCache([...new Set(needed)], 'full')

  const photoId = slides[wanted.index]?.photoId
  const url = photoId ? urls?.[photoId] : undefined
  const isLoaded = url !== undefined || isCurrent // ครบชุดแล้วแต่ไม่มี url คือรูปถูกลบไป ให้ไปต่อได้
  const isSettled = shown?.index === wanted.index

  // ถอดรหัสรูปให้เสร็จก่อนค่อยสลับ จะได้ไม่เห็นจอว่าง
  useEffect(() => {
    if (!photoId || isSettled || !isLoaded) return
    let isCancelled = false
    function swap() {
      if (isCancelled) return
      setFrames((frames) => ({
        shown: { key: (frames.shown?.key ?? 0) + 1, index: wanted.index, url, isFade: wanted.isFade },
        leaving: wanted.isFade ? frames.shown : undefined,
      }))
    }
    const image = new Image()
    image.src = url ?? ''
    image.decode().then(swap, swap)
    return () => {
      isCancelled = true
    }
  }, [wanted, photoId, url, isLoaded, isSettled])

  // หยุดกลางรูปแล้วเล่นต่อ นับเฉพาะเวลาที่เหลือ
  const remaining = useRef(SLIDE_MS)
  useEffect(() => {
    remaining.current = SLIDE_MS
  }, [wanted])
  useEffect(() => {
    if (!isPlaying || !isSettled) return
    const startedAt = performance.now()
    const timer = setTimeout(() => setWanted({ index: wanted.index + 1, isFade: true }), remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= performance.now() - startedAt
    }
  }, [isPlaying, isSettled, wanted])

  // ปุ่มควบคุมซ่อนเมื่อเมาส์นิ่ง กลับมาเมื่อขยับเมาส์หรือกดแป้น
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pointer = useRef('')
  function wake() {
    setIsIdle(false)
    clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setIsIdle(true), IDLE_MS)
  }
  function onPointerMove(event: PointerEvent) {
    // เบราว์เซอร์ส่ง event นี้ได้แม้เมาส์ไม่ขยับ เช่น ตอนรูปเปลี่ยนใต้เคอร์เซอร์
    const at = `${event.clientX},${event.clientY}`
    if (at === pointer.current) return
    pointer.current = at
    wake()
  }

  useEffect(() => {
    idleTimer.current = setTimeout(() => setIsIdle(true), IDLE_MS)
    return () => clearTimeout(idleTimer.current)
  }, [])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    playButton.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      // ธีมถูกสลับขณะฉาย ปุ่มเดิมไม่อยู่แล้ว ใช้ปุ่มในหน้าใหม่
      if (opener && opener !== document.body && opener.isConnected) opener.focus()
      else document.querySelector<HTMLElement>('[data-slideshow-button]')?.focus()
    }
  }, [opener])

  useEffect(() => {
    // สลับแท็บแล้วหยุด กลับมาให้กดเล่นเอง
    const onVisibility = () => document.hidden && setIsPlaying(false)
    const onFullscreen = () => setIsFullscreen(document.fullscreenElement !== null)
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [])

  const wasEnded = useRef(false)
  // กันจอดับเฉพาะขณะเล่น เบราว์เซอร์ที่ไม่รองรับหรือปฏิเสธก็ฉายต่อได้ตามปกติ
  // ระบบปล่อยเองเมื่อซ่อนแท็บ ตอนนั้นการฉายหยุดด้วย กดเล่นต่อจึงได้ขอใหม่
  useEffect(() => {
    if (!isRunning || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let isOver = false
    const release = (held: WakeLockSentinel) => void held.release().catch(() => {})
    navigator.wakeLock
      .request('screen')
      .then((held) => {
        if (isOver) release(held)
        else lock = held
      })
      .catch(() => {})
    return () => {
      isOver = true
      if (lock) release(lock)
    }
  }, [isRunning])

  useEffect(() => {
    if (isEnded) replayButton.current?.focus()
    else if (wasEnded.current) playButton.current?.focus()
    wasEnded.current = isEnded
  }, [isEnded])

  function step(direction: -1 | 1) {
    setWanted((current) => {
      const index = Math.min(slides.length, Math.max(0, current.index + direction))
      return index === current.index ? current : { index, isFade: false }
    })
  }

  function replay() {
    setIsPlaying(true)
    setWanted({ index: 0, isFade: true })
    // มีใบเดียว ใบที่จะเล่นคือใบที่ค้างอยู่ ต้องสร้างใหม่ ซูมจึงเริ่มใหม่
    setFrames(({ shown }) => ({ shown: shown?.index === 0 ? { ...shown, key: shown.key + 1, isFade: true } : shown }))
  }

  function toggleFullscreen() {
    const change = document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen()
    change?.catch(() => {})
  }

  // ฟังชั้น capture แล้วหยุดไว้ คีย์ลัดของหน้าข้างหลังจะได้ไม่ทำงาน ฟังใหม่ทุก render ให้เห็นค่าล่าสุด
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      event.stopPropagation()
      wake()
      if (event.key === 'Escape') {
        event.preventDefault()
        if (document.fullscreenElement) toggleFullscreen()
        else onClose()
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        step(event.key === 'ArrowLeft' ? -1 : 1)
      } else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
        // โฟกัสอยู่บนปุ่ม ให้ Space กดปุ่มนั้นตามปกติ
        event.preventDefault()
        if (!event.repeat && !isEnded) setIsPlaying((current) => !current)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  })

  const isHidden = isIdle && !isEnded
  const label = shown && startsChapter(slides, shown.index) ? slides[shown.index] : undefined
  const caption = shown && slides[shown.index].caption
  // คลิกด้วยเมาส์ไม่ย้ายโฟกัส Space จึงยังหยุดหรือเล่นหลังคลิกปุ่มอื่น
  const keepFocus = { onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault() }

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="ฉายรูป"
      tabIndex={-1}
      data-paused={!isPlaying || undefined}
      className={`slideshow fixed inset-0 z-50 flex flex-col bg-viewer text-on-viewer outline-none ${isHidden ? 'cursor-none' : ''}`}
      onPointerMove={onPointerMove}
      onPointerDown={wake}
    >
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
        <p className="min-w-0 text-[16px]">
          {label && (
            <span key={shown!.key} className="slide-label inline-flex flex-wrap items-center gap-x-3">
              <span className="inline-flex items-center font-display text-[24px] leading-[1.6]">
                <span aria-hidden className="viewer-dot" style={{ backgroundColor: label.color }} />
                {label.placeName}
              </span>
              <span className="text-on-viewer/80">{slideDate(label)}</span>
            </span>
          )}
        </p>
        <div
          className={`ml-auto flex flex-wrap items-center justify-end gap-2 transition-opacity duration-300 ${
            isEnded ? 'invisible' : isHidden ? 'pointer-events-none opacity-0' : ''
          }`}
        >
          <span className="mr-2 text-[15px] tabular-nums text-on-viewer/80">
            {(shown?.index ?? 0) + 1} / {slides.length}
          </span>
          <button type="button" {...keepFocus} onClick={() => step(-1)} aria-disabled={wanted.index === 0} className={BUTTON}>
            <span aria-hidden>‹</span> ก่อนหน้า
          </button>
          <button
            ref={playButton}
            type="button"
            {...keepFocus}
            onClick={() => setIsPlaying((current) => !current)}
            className={`${BUTTON} min-w-20 justify-center`}
          >
            {isPlaying ? 'หยุด' : 'เล่น'}
          </button>
          <button type="button" {...keepFocus} onClick={() => step(1)} className={BUTTON}>
            ถัดไป <span aria-hidden>›</span>
          </button>
          {document.fullscreenEnabled && (
            <button type="button" {...keepFocus} onClick={toggleFullscreen} className={BUTTON}>
              {isFullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอ'}
            </button>
          )}
          <button type="button" {...keepFocus} onClick={onClose} className={BUTTON}>
            ปิด
          </button>
        </div>
      </div>

      {/* กล่องรูปกับกรอบใช้ตัวแปรชุดเดียวกับหน้าดูรูป ธีมจึงเปลี่ยนได้ */}
      <div className="viewer-stage grid min-h-0 flex-1 place-items-center">
        {[leaving, shown].map(
          (frame) =>
            frame && (
              <div
                key={frame.key}
                aria-hidden={frame === leaving || undefined}
                data-fade={(frame === shown && frame.isFade) || undefined}
                data-leaving={frame === leaving || undefined}
                data-slide={frame.index}
                className="slide col-start-1 row-start-1"
                onAnimationEnd={(event) => {
                  if (event.target === event.currentTarget && frame === leaving) setFrames(({ shown }) => ({ shown }))
                }}
              >
                {frame.url && (
                  // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
                  <img src={frame.url} alt={slides[frame.index].caption ?? ''} draggable={false} className="slide-photo" />
                )}
              </div>
            ),
        )}
      </div>

      <p className="flex min-h-14 items-center justify-center px-6 py-2 text-center text-[17px] leading-[1.6] wrap-anywhere">{caption}</p>

      {isEnded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-viewer/85">
          <p aria-live="polite" className="font-display text-[32px] leading-[1.5]">
            จบแล้ว
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button ref={replayButton} type="button" onClick={replay} className={BUTTON}>
              ดูอีกครั้ง
            </button>
            <button type="button" onClick={onClose} className={BUTTON}>
              กลับ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

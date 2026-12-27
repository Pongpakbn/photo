'use client'

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type Ref,
} from 'react'
import Icon from '@/components/Icon'
import { slideDate, startsChapter, type Slide } from '@/lib/slideshow'
import { nextSpeed, readSpeed, saveSpeed, type Speed } from '@/lib/slideshow-speed'
import { advance, imageWindow, MAX_STEP, sameMoment, segmentAt, slideAt, stepTime, timeOfSlide, type SlideState, type Timeline } from '@/lib/slideshow-timeline'
import { TALL_QUERY } from '@/lib/theme-choice'
import type { SlideshowStage, StageHandle } from '@/lib/themes'
import { useMediaQuery } from '@/lib/use-media'
import { usePhotoUrlCache, type PhotoUrls } from '@/lib/use-photo-urls'

const SLIDE_MS = 4000 // การจางกับซูมอยู่ใน globals.css
const IDLE_MS = 2000
const SLIP_DECAY = 4.5 // ฉากที่เลื่อนต่อเนื่อง กดข้ามแล้วระยะที่เหลือลดแบบ exp(-4.5·dt)
const HISTORY_KEY = '__yearBookSlideshow'
const BUTTON =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-button border border-on-viewer/30 px-4 max-md:px-2 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent'
const PHONE_ICON = 'h-5 w-5 flex-none md:hidden' // มือถือปุ่มเหลือไอคอน ข้อความมีให้โปรแกรมอ่านจอ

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

type PlayerHandle = { step: (direction: -1 | 1) => void; replay: () => void }

// index คือรูปที่กำลังจะดู เท่ากับจำนวนรูปคือจบแล้ว โครงเป็นคนถือ สลับตัวเล่นจึงต่อที่รูปเดิม
type Cursor = { index: number; isAtStart: boolean; isFade: boolean }
type Shown = { index: number; key: number } // รูปที่ขึ้นจอแล้วของแบบจางสลับ

// ตัวเล่นเปลี่ยน cursor ตรงจังหวะที่กด ห้ามส่งผ่าน effect จะกลายเป็น render ซ้อนจน React ตัดเมื่อกดรัว
type PlayerProps = {
  slides: Slide[]
  isPlaying: boolean
  speed: Speed
  cursor: Cursor
  onCursor: (cursor: Cursor) => void
  ref: Ref<PlayerHandle>
}

type Frame = { key: number; index: number; url?: string; isFade: boolean }

// แบบจางสลับ โหลดเฉพาะรูปที่เห็นกับรูปถัดไป รูปถัดไปยังไม่พร้อมค้างรูปเดิมไว้
// ไหลเองใช้จางสลับ กดข้ามเองเปลี่ยนทันที จะได้ไม่กะพริบเมื่อกดรัวๆ
function FadePlayer({ slides, isPlaying, speed, cursor: wanted, onCursor, onShown, ref }: PlayerProps & { onShown: (shown?: Shown) => void }) {
  const [{ shown, leaving }, setFrames] = useState<{ shown?: Frame; leaving?: Frame }>({})
  const frameKey = useRef(0)
  const moveTo = useCallback((index: number, isFade: boolean) => onCursor({ index, isFade, isAtStart: index === 0 }), [onCursor])
  useEffect(() => () => onShown(undefined), [onShown])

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
      const key = ++frameKey.current
      setFrames((frames) => ({
        shown: { key, index: wanted.index, url, isFade: wanted.isFade },
        leaving: wanted.isFade ? frames.shown : undefined,
      }))
      onShown({ index: wanted.index, key })
    }
    const image = new Image()
    image.src = url ?? ''
    image.decode().then(swap, swap)
    return () => {
      isCancelled = true
    }
  }, [wanted, photoId, url, isLoaded, isSettled, onShown])

  // หยุดหรือเปลี่ยนความเร็วกลางรูป นับเฉพาะเวลาที่เหลือ เก็บเป็นเวลาที่ความเร็วปกติ
  const remaining = useRef(SLIDE_MS)
  useEffect(() => {
    remaining.current = SLIDE_MS
  }, [wanted])
  useEffect(() => {
    if (!isPlaying || !isSettled) return
    const startedAt = performance.now()
    const timer = setTimeout(() => moveTo(wanted.index + 1, true), remaining.current / speed)
    return () => {
      clearTimeout(timer)
      remaining.current -= (performance.now() - startedAt) * speed
    }
  }, [isPlaying, isSettled, speed, wanted, moveTo])

  useImperativeHandle(ref, () => ({
    step(direction) {
      const index = Math.min(slides.length, Math.max(0, wanted.index + direction))
      if (index !== wanted.index) moveTo(index, false)
    },
    replay() {
      moveTo(0, true)
      // มีใบเดียว ใบที่จะเล่นคือใบที่ค้างอยู่ ต้องสร้างใหม่ ซูมจึงเริ่มใหม่
      if (shown?.index !== 0) return
      const key = ++frameKey.current
      setFrames({ shown: { ...shown, key, isFade: true } })
      onShown({ index: 0, key })
    },
  }))

  const caption = shown && slides[shown.index].caption

  return (
    <>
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
    </>
  )
}

// ส่งให้ฉากเฉพาะรูปที่ถอดรหัสแล้ว รูปที่กำลังจะเข้าจอจึงไม่ทำให้ค้าง
function useDecodedUrls(urls: PhotoUrls | undefined): PhotoUrls {
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set())
  const started = useRef(new Set<string>())
  useEffect(() => {
    for (const url of Object.values(urls ?? {})) {
      if (started.current.has(url)) continue
      started.current.add(url)
      const image = new Image()
      image.src = url
      const finish = () => setDone((current) => new Set(current).add(url))
      image.decode().then(finish, finish)
    }
  }, [urls])
  return useMemo(() => Object.fromEntries(Object.entries(urls ?? {}).filter(([, url]) => done.has(url))), [urls, done])
}

function viewAt(timeline: Timeline, time: number) {
  const index = segmentAt(timeline, time)
  return { current: slideAt(timeline, index), isAtStart: index === 0, isEnded: time >= timeline.total }
}

// แบบมีฉากของธีม นาฬิกาอยู่ใน ref แล้วสั่งฉากวาดทุกเฟรม React render ใหม่เฉพาะตอนรูปหรือสถานะเปลี่ยน
function ScenePlayer({ stage, slides, isPlaying, speed, cursor, onCursor, ref }: PlayerProps & { stage: SlideshowStage }) {
  const { buildTimeline, Stage } = stage
  const isTall = useMediaQuery(TALL_QUERY)
  const timeline = useMemo(() => buildTimeline(slides, isTall), [buildTimeline, slides, isTall])
  const scene = useRef<StageHandle>(null)
  const [initialTime] = useState(() => {
    if (cursor.index === 0) return 0 // เริ่มใหม่ ให้เห็นฉากเปิด
    return cursor.index >= slides.length ? timeline.total : timeOfSlide(timeline, cursor.index)
  })
  const clock = useRef({ timeline, time: initialTime, slip: 0 })
  const reported = useRef(cursor)

  function sync() {
    const view = viewAt(clock.current.timeline, clock.current.time)
    const index = view.isEnded ? slides.length : view.current
    if (index === reported.current.index && view.isAtStart === reported.current.isAtStart) return
    reported.current = { index, isAtStart: view.isAtStart, isFade: false }
    onCursor(reported.current)
  }

  // เปิดปิดโน้ตหรือหมุนจอทำให้เส้นเวลาเปลี่ยน อยู่ที่ช่วงเดิม
  useLayoutEffect(() => {
    const now = clock.current
    if (now.timeline === timeline) return
    clock.current = { timeline, time: sameMoment(now.timeline, timeline, now.time), slip: 0 }
  }, [timeline])

  const [extraIds, setExtraIds] = useState<string[]>([])
  const isEnded = cursor.index >= slides.length
  const keep = imageWindow(Math.min(cursor.index, slides.length - 1), slides.length)
  const thumbIds = [...new Set([...keep.thumbs.map((index) => slides[index].photoId), ...extraIds])]
  const fullIds = isEnded ? [] : [...new Set(keep.full.map((index) => slides[index].photoId))]
  const thumbs = usePhotoUrlCache(thumbIds, 'thumb')
  const full = usePhotoUrlCache(fullIds, 'full')
  const readyThumbs = useDecodedUrls(thumbs.urls)
  const readyFull = useDecodedUrls(full.urls)
  const urls = useMemo(() => ({ ...readyThumbs, ...readyFull }), [readyThumbs, readyFull]) // รูปเต็มยังไม่มาใช้รูปย่อไปก่อน

  // ขอไปแล้วแต่ไม่ได้กลับมาคือรูปถูกลบ จำไว้ จะได้ข้ามตอนย้อนด้วย
  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set())
  if (thumbs.isCurrent) {
    const gone = thumbIds.filter((id) => !thumbs.urls?.[id] && !missing.has(id))
    if (gone.length > 0) setMissing(new Set([...missing, ...gone]))
  }

  function stateOf(index: number): SlideState {
    const id = slides[index].photoId
    if (missing.has(id)) return 'missing'
    return urls[id] ? 'ready' : 'waiting'
  }

  const tick = useEffectEvent((seconds: number) => {
    const now = clock.current
    // หยุดอยู่ก็ยังข้ามรูปที่ถูกลบ
    now.time = advance(now.timeline, now.time, isPlaying ? seconds : 0, stateOf, speed)
    if (now.slip) now.slip = Math.abs(now.slip) < 0.3 ? 0 : now.slip * Math.exp(-SLIP_DECAY * Math.min(seconds, MAX_STEP))
    scene.current?.draw(now.time, now.slip)
    sync()
  })
  useEffect(() => {
    let last: number | undefined
    let frame = requestAnimationFrame(function loop(at) {
      tick(last === undefined ? 0 : (at - last) / 1000)
      last = at
      frame = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useImperativeHandle(ref, () => ({
    step(direction) {
      const now = clock.current
      const before = scene.current?.positionAt?.(now.time)
      now.time = stepTime(now.timeline, now.time, direction, (index) => missing.has(slides[index].photoId))
      const after = scene.current?.positionAt?.(now.time)
      const reach = window.innerWidth * 1.1 // ข้ามไกลแค่ไหนก็เลื่อนตามไม่เกินราวหนึ่งจอ
      now.slip = before === undefined || after === undefined ? 0 : Math.max(-reach, Math.min(reach, before + now.slip - after))
      sync()
    },
    replay() {
      clock.current.time = 0
      clock.current.slip = 0
      sync()
    },
  }))

  return (
    <div className="absolute inset-0 overflow-hidden">
      <Stage ref={scene} slides={slides} timeline={timeline} isTall={isTall} urls={urls} onNeedThumbs={setExtraIds} />
    </div>
  )
}

// โครงฉายรูปเต็มจอ: ปุ่ม แป้นพิมพ์ เต็มจอ กันจอดับ จอจบ และการคืนโฟกัสอยู่ที่นี่ที่เดียว การเล่นอยู่ที่ตัวเล่น
// ใช้ฉากของธีม (stage) ถ้าไม่ได้ลดการเคลื่อนไหว นอกนั้นใช้แบบจางสลับ
export default function Slideshow({ slides, stage, onClose }: { slides: Slide[]; stage?: SlideshowStage; onClose: () => void }) {
  // จำตอน render ครั้งแรก ก่อนที่หน้าข้างหลังจะกลายเป็น inert
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))
  const root = useRef<HTMLDivElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const replayButton = useRef<HTMLButtonElement>(null)

  const player = useRef<PlayerHandle>(null)
  const [cursor, setCursor] = useState<Cursor>({ index: 0, isAtStart: true, isFade: true })
  const [shown, setShown] = useState<Shown>()
  const [isPlaying, setIsPlaying] = useState(true)
  const [speed, setSpeed] = useState(readSpeed)
  const [isIdle, setIsIdle] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showNotes, setShowNotes] = useState(false) // โน้ตอาจเป็นเรื่องส่วนตัว ปิดไว้ทุกครั้งที่เริ่มฉาย
  const isEnded = cursor.index >= slides.length
  const isRunning = isPlaying && !isEnded

  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)')
  const scene = stage && !isStill ? stage : undefined
  const hasNotes = scene?.hasNotes === true && slides.some((slide) => slide.note)
  // ปิดโน้ตอยู่ ฉากไม่ได้ข้อความโน้ตเลย
  const sceneSlides = useMemo(() => (showNotes ? slides : slides.map((slide) => ({ ...slide, note: undefined }))), [slides, showNotes])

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
    player.current?.step(direction)
  }

  function replay() {
    setIsPlaying(true)
    setShowNotes(false)
    player.current?.replay()
  }

  function changeSpeed() {
    const next = nextSpeed(speed)
    setSpeed(next)
    saveSpeed(next)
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
  // แบบจางสลับนับรูปที่ขึ้นจอแล้ว ฉากนับรูปที่นาฬิกาอยู่
  const shownIndex = (scene ? undefined : shown?.index) ?? Math.min(cursor.index, slides.length - 1)
  // ฉากของธีมเขียนชื่อที่กับวันที่เอง
  const label = !scene && shown && startsChapter(slides, shown.index) ? slides[shown.index] : undefined
  // แบบจางสลับไม่มีฉากเปิด รูปแรกคือต้นชุดเสมอ แม้เพิ่งสลับมาจากฉาก
  const isAtStart = scene ? cursor.isAtStart : cursor.index === 0
  const fadeAway = isEnded ? 'invisible' : isHidden ? 'pointer-events-none opacity-0' : ''
  const playerProps = { ref: player, isPlaying, speed, cursor, onCursor: setCursor }
  // คลิกด้วยเมาส์ไม่ย้ายโฟกัส Space จึงยังหยุดหรือเล่นหลังคลิกปุ่มอื่น
  const keepFocus = { onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault() }

  // แตะครั้งแรกตอนปุ่มซ่อนอยู่แค่เรียกปุ่มกลับมา ต้องไม่ไปกดปุ่มที่บังเอิญอยู่ใต้นิ้ว
  const wokeByPress = useRef(false)
  function onPointerDown() {
    wokeByPress.current = isHidden
    wake()
  }
  function onClickCapture(event: MouseEvent) {
    if (wokeByPress.current && event.detail !== 0) {
      event.preventDefault()
      event.stopPropagation()
    }
    wokeByPress.current = false
  }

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
      onPointerDown={onPointerDown}
      onClickCapture={onClickCapture}
    >
      {/* ฉากของธีมเต็มจอ แถบปุ่มจึงลอยทับด้านล่างและหายไปทั้งแถบ */}
      <div
        className={`flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 max-md:px-2 ${
          scene ? `absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-viewer/90 to-transparent pt-10 transition-opacity duration-300 ${fadeAway}` : ''
        }`}
      >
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
        <div className={`ml-auto flex flex-wrap items-center justify-end gap-2 max-md:w-full max-md:justify-between max-md:gap-1 transition-opacity duration-300 ${fadeAway}`}>
          <span className="mr-2 text-[15px] max-md:mr-0 max-md:w-full max-md:text-center tabular-nums text-on-viewer/80">
            {shownIndex + 1} / {slides.length}
          </span>
          <button type="button" {...keepFocus} onClick={() => !isAtStart && step(-1)} aria-disabled={isAtStart} className={BUTTON}>
            <Icon name="left" className={PHONE_ICON} />
            <span className="max-md:sr-only"><span aria-hidden>‹</span> ก่อนหน้า</span>
          </button>
          <button
            ref={playButton}
            type="button"
            {...keepFocus}
            onClick={() => setIsPlaying((current) => !current)}
            className={`${BUTTON} md:min-w-20`}
          >
            <Icon name={isPlaying ? 'pause' : 'play'} className={PHONE_ICON} />
            <span className="max-md:sr-only">{isPlaying ? 'หยุด' : 'เล่น'}</span>
          </button>
          <button type="button" {...keepFocus} onClick={() => step(1)} className={BUTTON}>
            <Icon name="right" className={PHONE_ICON} />
            <span className="max-md:sr-only">ถัดไป <span aria-hidden>›</span></span>
          </button>
          <button type="button" {...keepFocus} onClick={changeSpeed} className={`${BUTTON} md:min-w-32 tabular-nums`}>
            <span className="max-md:sr-only">ความเร็ว</span> {speed}x
          </button>
          {hasNotes && (
            <button
              type="button"
              {...keepFocus}
              aria-pressed={showNotes}
              onClick={() => setShowNotes((current) => !current)}
              className={`${BUTTON} ${showNotes ? 'bg-on-viewer/25' : ''}`}
            >
              โน้ต
            </button>
          )}
          {document.fullscreenEnabled && (
            <button type="button" {...keepFocus} onClick={toggleFullscreen} className={BUTTON}>
              <Icon name="expand" className={PHONE_ICON} />
              <span className="max-md:sr-only">{isFullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอ'}</span>
            </button>
          )}
          <button type="button" {...keepFocus} onClick={onClose} className={BUTTON}>
            <Icon name="close" className={PHONE_ICON} />
            <span className="max-md:sr-only">ปิด</span>
          </button>
        </div>
      </div>

      {scene ? <ScenePlayer stage={scene} slides={sceneSlides} {...playerProps} /> : <FadePlayer slides={slides} {...playerProps} onShown={setShown} />}

      {isEnded && (
        // ฉากของธีมมีภาพตอนจบของตัวเอง จึงไม่ทับด้วยพื้นทึบ
        <div className={`absolute inset-0 z-20 flex flex-col items-center gap-5 ${scene ? 'justify-end pb-6' : 'justify-center bg-viewer/85'}`}>
          <p aria-live="polite" className={scene ? 'sr-only' : 'font-display text-[32px] leading-[1.5]'}>
            จบแล้ว
          </p>
          <div className={`flex flex-wrap items-center justify-center gap-3 ${scene ? 'rounded-[14px] bg-viewer/85 p-2' : ''}`}>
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

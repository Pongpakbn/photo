import { motion } from 'motion/react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import SlideshowButton from '@/components/SlideshowButton'
import BookShell from '@/components/themes/classic/BookShell'
import FlipPages from '@/components/themes/classic/FlipPages'
import MonthRows, { CLOSE_FADE_SECONDS, PREVIEW_COUNT } from '@/components/themes/classic/MonthRows'
import MonthStack from '@/components/themes/classic/MonthStack'
import { ThumbUrlsContext } from '@/components/themes/classic/PlaceCover'
import { asTextColor } from '@/lib/color'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { usePagesPerView } from '@/lib/use-pages-per-view'
import { BOOK_HREF } from '@/lib/routes'

const MONTHS_PER_SPREAD = 4
const SPREAD_LABELS = ['ม.ค.–เม.ย.', 'พ.ค.–ส.ค.', 'ก.ย.–ธ.ค.']
const SPREAD_ROMAN = ['I', 'II', 'III']
const SWIPE_MIN_PX = 50

function parseMonth(value: string | null): number | null {
  const month = Number(value)
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : null
}

function spreadOf(month: number): number {
  return Math.floor((month - 1) / MONTHS_PER_SPREAD)
}

// ปกกับรูปตัวอย่างในแถว กองกับแถวใช้ชุดเดียวกัน
export function yearThumbIds(places: PlaceWithPhotos[]): string[] {
  const ids = places.flatMap((place) =>
    [coverPhotoOf(place), ...place.photos.slice(0, PREVIEW_COUNT)].flatMap((photo) => (photo ? [photo.id] : [])),
  )
  return [...new Set(ids)]
}

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  return (
    <ThumbUrlsContext.Provider value={thumbUrls}>
      <YearBoard year={year} color={color} places={places} onPlay={onPlay} />
    </ThumbUrlsContext.Provider>
  )
}

function YearBoard({ year, color, places, onPlay }: Omit<YearProps, 'thumbUrls'>) {
  const urlMonth = parseMonth(useSearchParams().get('m'))

  // shownMonth ตามหลัง URL ตอนปิด เพื่อให้รูปจางหายก่อนหนังสือรวมกลับ (ปุ่ม Back ก็ผ่านทางนี้)
  const [shownMonth, setShownMonth] = useState(urlMonth)
  const [hasFlight, setHasFlight] = useState(false)
  const [lastMonth, setLastMonth] = useState(urlMonth)
  const [hoverColor, setHoverColor] = useState<string | null>(null)
  const [spread, setSpread] = useState(() => {
    const latest = Math.max(1, ...places.map((place) => place.month))
    return spreadOf(urlMonth ?? latest)
  })

  if (urlMonth !== null && urlMonth !== shownMonth) {
    setShownMonth(urlMonth)
    setLastMonth(urlMonth)
    setHasFlight(true)
    setHoverColor(null)
    setSpread(spreadOf(urlMonth))
  }
  const isClosing = urlMonth === null && shownMonth !== null
  const isOpen = shownMonth !== null

  useEffect(() => {
    if (!isClosing) return
    const timer = setTimeout(() => setShownMonth(null), CLOSE_FADE_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [isClosing])

  const monthHeading = useRef<HTMLHeadingElement>(null)
  const openedMonth = useRef(urlMonth)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)

  // พลิกหน้าคู่เดือนด้วยลูกศรซ้ายขวาเฉพาะตอนอยู่ที่หน้าเลือกเดือน
  useEffect(() => {
    if (isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowLeft') setSpread((current) => Math.max(0, current - 1))
      if (event.key === 'ArrowRight') setSpread((current) => Math.min(SPREAD_LABELS.length - 1, current + 1))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen])

  function onSpreadPointerUp(event: PointerEvent) {
    if (isOpen || !swipeStart.current) return
    const moveX = event.clientX - swipeStart.current.x
    const moveY = event.clientY - swipeStart.current.y
    swipeStart.current = null
    if (Math.abs(moveX) < SWIPE_MIN_PX || Math.abs(moveX) < Math.abs(moveY)) return
    setSpread((current) => (moveX < 0 ? Math.min(SPREAD_LABELS.length - 1, current + 1) : Math.max(0, current - 1)))
  }

  // เปิดเดือน: โฟกัสหัวเรื่องเดือน ปิด: โฟกัสกลับที่กองเดิม
  useEffect(() => {
    if (shownMonth !== null && openedMonth.current !== shownMonth) monthHeading.current?.focus({ preventScroll: true })
    if (shownMonth === null && openedMonth.current !== null) {
      document.querySelector<HTMLElement>(`[data-month="${openedMonth.current}"] a`)?.focus({ preventScroll: true })
    }
    openedMonth.current = shownMonth
  }, [shownMonth])

  // มาจากกองในหน้านี้ ให้ย้อนประวัติ ปุ่ม Back ของเบราว์เซอร์จะได้ไม่เปิดเดือนซ้ำ
  function goBack(event: MouseEvent) {
    if (!hasFlight) return
    event.preventDefault()
    window.history.back()
  }

  const placesOf = (month: number) => places.filter((place) => place.month === month)
  const perView = usePagesPerView()
  const monthsPerPage = MONTHS_PER_SPREAD / perView
  const openPlaces = shownMonth !== null ? placesOf(shownMonth) : []
  const openPhotoCount = openPlaces.reduce((sum, place) => sum + place.photos.length, 0)
  const ambientColor = isOpen ? (hoverColor ?? openPlaces[0]?.color ?? color) : color

  // คอม: หน้าละ 2 เดือนเรียงลงมามีเส้นคั่นบาง มือถือ: หน้าเดียว 4 เดือนแบบ 2×2
  function renderMonths(pageIndex: number, isTurning: boolean) {
    const spreadIndex = Math.floor((pageIndex * monthsPerPage) / MONTHS_PER_SPREAD)
    const isLeftPage = perView === 2 && pageIndex % 2 === 0
    return (
      <div className="relative flex h-full flex-col">
        <motion.div
          aria-hidden
          initial={false}
          animate={{ opacity: isOpen ? 0 : 1 }}
          transition={{ duration: 0.15 }}
          className={`pointer-events-none flex items-center px-6 pt-4 text-[11px] tracking-[0.18em] text-muted/70 ${
            isLeftPage ? 'justify-start' : 'justify-end'
          }`}
        >
          <span>{isLeftPage ? `บันทึกประจำปี ${year}` : `${SPREAD_ROMAN[spreadIndex]} · ${SPREAD_LABELS[spreadIndex]}`}</span>
        </motion.div>
        <div
          className={`grid flex-1 items-center px-4 py-2 md:px-7 ${
            perView === 2
              ? `grid-cols-1 divide-y transition-colors duration-150 ${isOpen ? 'divide-transparent' : 'divide-line/65'}`
              : 'grid-cols-2 content-evenly gap-y-5 py-4'
          }`}
        >
          {Array.from({ length: monthsPerPage }, (_, index) => {
            const month = pageIndex * monthsPerPage + index + 1
            return (
              <div
                key={month}
                data-month={month}
                className={`relative flex justify-center ${perView === 2 ? 'py-5' : ''} ${month === lastMonth ? 'z-10' : ''}`}
              >
                <MonthStack year={year} month={month} places={placesOf(month)} openMonth={shownMonth} canFly={!isTurning} />
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <main
      className="desk relative isolate min-h-dvh overflow-x-clip"
      style={{ '--ambient': ambientColor } as CSSProperties}
    >
      <div
        inert={isOpen}
        className={`flex flex-col gap-4 px-3 py-4 md:px-14 md:py-6 ${isOpen ? 'pointer-events-none absolute inset-0 overflow-hidden' : 'min-h-dvh'}`}
      >
        <motion.header
          className="flex flex-wrap items-center justify-between gap-x-4"
          initial={false}
          animate={{ opacity: isOpen ? 0 : 1 }}
          transition={{ duration: 0.15 }}
        >
          <Link href={BOOK_HREF} className="text-link">
            <span aria-hidden>‹</span> กลับไปชั้นสมุด
          </Link>
          <h1 className="order-first w-full text-center font-display text-[40px] leading-[1.3] md:order-none md:w-auto" style={{ color: asTextColor(color) }}>{year}</h1>
          <div className="flex items-center gap-x-4">
            {onPlay && <SlideshowButton className="text-link" onClick={onPlay} />}
            <Link href={`/add?year=${year}`} className="text-link">เพิ่มสถานที่</Link>
          </div>
        </motion.header>

        <BookShell
          color={color}
          isHidden={isOpen}
          canPrev={spread > 0}
          canNext={spread < SPREAD_LABELS.length - 1}
          onPrev={() => setSpread((current) => Math.max(0, current - 1))}
          onNext={() => setSpread((current) => Math.min(SPREAD_LABELS.length - 1, current + 1))}
          className="flex-1"
        >
          <div
            className="flex flex-1 flex-col touch-pan-y"
            onPointerDown={(event) => {
              if (!isOpen) swipeStart.current = { x: event.clientX, y: event.clientY }
            }}
            onPointerUp={onSpreadPointerUp}
            onPointerCancel={() => (swipeStart.current = null)}
          >
            <FlipPages key={perView} view={spread} perView={perView} renderPage={renderMonths} className="flex-1" />
          </div>
        </BookShell>

        <motion.nav
          aria-label="พลิกหน้าเดือน"
          className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[16px] md:gap-4"
          initial={false}
          animate={{ opacity: isOpen ? 0 : 1 }}
          transition={{ duration: 0.15 }}
        >
          <button type="button" onClick={() => setSpread(Math.max(0, spread - 1))} aria-disabled={spread === 0} className="turn-button">
            <span aria-hidden>‹</span> ก่อนหน้า
          </button>

          <div className="flex items-center gap-1 rounded-[10px] border border-line/85 bg-paper/75 p-1 shadow-[0_1px_2px_rgba(30,27,23,0.05)] backdrop-blur-xs">
            {SPREAD_LABELS.map((label, index) => {
              const hasEntries = places.some((place) => spreadOf(place.month) === index)
              const isActive = spread === index
              return (
                <button
                  key={label}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setSpread(index)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-button px-3 text-[14px] font-medium transition-colors ${
                    isActive ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'
                  }`}
                >
                  <span className="opacity-70">{SPREAD_ROMAN[index]}</span>
                  <span className="hidden sm:inline">{label}</span>
                  {hasEntries && (
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: isActive ? '#fcfaf5' : asTextColor(color) }}
                    />
                  )}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setSpread(Math.min(SPREAD_LABELS.length - 1, spread + 1))}
            aria-disabled={spread === SPREAD_LABELS.length - 1}
            className="turn-button"
          >
            พลิกหน้า <span aria-hidden>›</span>
          </button>
        </motion.nav>
      </div>

      {shownMonth !== null && (
        <div className="relative z-10 flex min-h-dvh flex-col gap-2 px-4 py-5 md:px-14 md:py-7">
          <motion.div
            className="flex flex-col gap-4 border-b border-line/80 pb-5"
            initial={hasFlight ? { opacity: 0 } : false}
            animate={{ opacity: isClosing ? 0 : 1 }}
            transition={{ duration: 0.15 }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link href={`/${year}`} scroll={false} onClick={goBack} className="text-link">
                <span aria-hidden>‹</span> กลับไปเล่ม {year}
              </Link>
              <Link
                href={`/add?year=${year}&month=${shownMonth}`}
                className="inline-flex min-h-11 items-center rounded-button bg-primary px-5 text-[15px] font-medium text-on-primary shadow-[0_8px_16px_-8px_rgba(30,24,16,.55)] transition-transform hover:-translate-y-0.5 focus-visible:outline-ink motion-reduce:transition-none"
              >
                เพิ่มสถานที่
              </Link>
            </div>
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <p className="text-[12px] font-medium tracking-[0.22em] text-muted tabular-nums">
                  {String(shownMonth).padStart(2, '0')} · {year}
                </p>
                <h1 ref={monthHeading} tabIndex={-1} className="focus-visible:outline-none font-display text-[36px] leading-[1.2] md:text-[44px]">
                  {MONTH_NAMES[shownMonth - 1]}
                </h1>
              </div>
              {openPlaces.length > 0 && (
                <p className="text-[15px] text-muted tabular-nums">
                  {openPlaces.length} สถานที่ · {openPhotoCount} ภาพ
                </p>
              )}
            </header>
          </motion.div>

          <MonthRows
            year={year}
            month={shownMonth}
            places={openPlaces}
            hasFlight={hasFlight}
            isClosing={isClosing}
            onHoverColor={setHoverColor}
          />
        </div>
      )}
    </main>
  )
}

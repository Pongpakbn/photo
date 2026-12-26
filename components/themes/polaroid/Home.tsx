import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import ColorPicker from '@/components/ColorPicker'
import { coverPhotoOf } from '@/lib/sort'
import type { YearSummary } from '@/lib/store'
import { MONTH_ABBRS, longDate } from '@/lib/thai-date'
import type { HomeProps, MemoryPhoto } from '@/lib/themes'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { yearPrintPlace } from './picks'
import Wall, { AddLink, Icon } from './Wall'
import { Hanger, Wire } from './Wire'

const YEARS_PER_ROPE = 5

export default function Home({ years, isEmpty, thumbUrls, memory, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  return (
    <Wall
      actions={
        <>
          {themePicker}
          <AddLink href="/add" />
        </>
      }
    >
      {memory && <Hero {...memory} />}
      {isEmpty && (
        <section className="pl-hero">
          <Link href="/add" className="pl-empty pl-empty-hero">
            <Icon name="plus" />
            <span className="pl-empty-title">ยังไม่มีรูปบนผนัง</span>
            <span>เพิ่มที่แรก</span>
          </Link>
        </section>
      )}
      <YearRope years={years} thumbUrls={thumbUrls} colors={yearColors} onPickColor={onPickYearColor} hasPlaces={!isEmpty} />
      <div className="pl-backup">{backupPanel}</div>
    </Wall>
  )
}

// รูปใหญ่ติดหมุดในจุดรับแสง คือ "วันนี้ในสมุด"
function Hero({ place, photo, label, url }: MemoryPhoto) {
  const href = `/${place.year}/${place.id}?photo=${photo.id}`
  const date = photo.takenAt ? longDate(photo.takenAt) : `${MONTH_ABBRS[place.month - 1]} ${place.year}`
  return (
    <section className="pl-hero">
      <Link href={href} className="pl-print" aria-label={`${label} ${place.name} ${date} เปิดรูป`}>
        <i aria-hidden className="pl-pin" />
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        <img src={url} alt="" />
        <span className="pl-cap">
          <span className="pl-cap-name">
            <i aria-hidden className="pl-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </span>
          <small>{date}</small>
        </span>
      </Link>
      <article>
        <h1>
          วันนี้ในสมุด
          <svg aria-hidden className="pl-rays" viewBox="0 0 65 60">
            <path d="M8 28L13 7M21 34L40 14M28 46L54 41" fill="none" stroke="#b04b2c" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </h1>
        <p>
          {label} · {place.name}
        </p>
        <Link href={href} className="pl-button pl-link">
          หยิบรูปมาดู
          <Icon name="arrow" />
        </Link>
        <svg aria-hidden className="pl-curve" viewBox="0 0 100 65">
          <path d="M94 43Q35 64 11 10M7 32L10 8 34 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      </article>
    </section>
  )
}

type YearRopeProps = {
  years: YearSummary[]
  thumbUrls: PhotoUrls
  colors: HomeProps['yearColors']
  onPickColor: HomeProps['onPickYearColor']
  hasPlaces: boolean
}

// ราวปี ใหม่ไปเก่า เกิน 5 ปีเลื่อนทีละปีด้วยปุ่มหรือลูกศรซ้ายขวา
function YearRope({ years, thumbUrls, colors, onPickColor, hasPlaces }: YearRopeProps) {
  const newestFirst = [...years].reverse()
  const [start, setStart] = useState(0)
  const maxStart = Math.max(0, newestFirst.length - YEARS_PER_ROPE)
  const offset = Math.min(start, maxStart)
  const shown = newestFirst.slice(offset, offset + YEARS_PER_ROPE)
  const rope = useRef<HTMLDivElement>(null)
  const focusYear = useRef<number>(null) // ปีที่ต้องโฟกัสหลังราวเลื่อน

  useEffect(() => {
    if (focusYear.current === null) return
    rope.current?.querySelector<HTMLElement>(`[data-year="${focusYear.current}"] a`)?.focus()
    focusYear.current = null
  }, [offset])

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    const current = (event.target as HTMLElement).closest<HTMLElement>('a[data-year-link]')
    if (!step || !current) return
    const next = newestFirst.findIndex((item) => item.year === Number(current.dataset.yearLink)) + step
    const year = newestFirst[next]?.year
    if (year === undefined) return
    event.preventDefault()
    if (next >= offset && next < offset + YEARS_PER_ROPE) {
      rope.current?.querySelector<HTMLElement>(`[data-year="${year}"] a`)?.focus()
      return
    }
    focusYear.current = year
    setStart(offset + step)
  }

  return (
    <section aria-labelledby="pl-years">
      <div className="pl-section">
        <h2 id="pl-years">เลือกปี</h2>
        <small>{hasPlaces ? `${years.length} ปี` : 'ยังว่างอยู่'}</small>
        {maxStart > 0 && (
          <div className="pl-arrows">
            <button type="button" className="pl-button" onClick={() => offset > 0 && setStart(offset - 1)} aria-disabled={offset === 0}>
              <Icon name="left" />
              ปีใหม่กว่า
            </button>
            <button type="button" className="pl-button" onClick={() => offset < maxStart && setStart(offset + 1)} aria-disabled={offset === maxStart}>
              ปีเก่ากว่า
              <Icon name="right" />
            </button>
          </div>
        )}
      </div>
      <div ref={rope} onKeyDown={onKeyDown}>
        <Wire className="pl-years">
          {shown.map((summary, index) => (
            <Hanger key={summary.year} index={index} at={(index + 0.5) / shown.length} data-year={summary.year}>
              <YearPrint
                summary={summary}
                thumbUrls={thumbUrls}
                color={colors[summary.year]}
                onPickColor={(color) => onPickColor(summary.year, color)}
              />
            </Hanger>
          ))}
        </Wire>
      </div>
    </section>
  )
}

type YearPrintProps = {
  summary: YearSummary
  thumbUrls: PhotoUrls
  color?: string
  onPickColor: (color: string) => void
}

function YearPrint({ summary: { year, places }, thumbUrls, color, onPickColor }: YearPrintProps) {
  const [isPicking, setIsPicking] = useState(false)
  const pickerButton = useRef<HTMLButtonElement>(null)
  const place = yearPrintPlace(places)
  const cover = place && coverPhotoOf(place)
  const url = cover && thumbUrls[cover.id]

  return (
    <>
      <Link href={`/${year}`} className="pl-print" aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`} data-year-link={year}>
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        {url ? <img src={url} alt="" /> : <span className="pl-blank" />}
        <b className="pl-year">{year}</b>
      </Link>
      {color && (
        <div
          className="pl-cover-color"
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !isPicking) return
            setIsPicking(false)
            pickerButton.current?.focus()
          }}
        >
          <button ref={pickerButton} type="button" className="pl-button" aria-expanded={isPicking} onClick={() => setIsPicking(!isPicking)}>
            <i aria-hidden className="pl-dot" style={{ '--c': color } as CSSProperties} />
            สีปก {year}
          </button>
          {isPicking && (
            <div className="pl-picker">
              <ColorPicker value={color} onChange={onPickColor} />
            </div>
          )}
        </div>
      )}
    </>
  )
}

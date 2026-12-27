import Link from 'next/link'
import type { CSSProperties } from 'react'
import Icon from '@/components/Icon'
import TimePair from '@/components/TimePair'
import YearColorButton from '@/components/YearColorButton'
import { yearCoverPhoto } from '@/lib/covers'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import type { YearSummary } from '@/lib/store'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { useYearWindow } from '@/lib/use-year-window'
import Wall from './Wall'
import { Hanger, Wire } from './Wire'

const YEARS_PER_ROPE = 5
const PHONE_ROPE = 3 // มือถือราวละ 3 ปี เห็นพร้อมกันสองราว
const YEAR_COLOR = { wrap: 'pl-cover-color', button: 'pl-button', dot: 'pl-dot', picker: 'pl-picker' }

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  return (
    <Wall home>
      {memory && <Hero {...memory} pair={pair} />}
      {isEmpty && (
        <section className="pl-hero">
          <Link href="/add" className="pl-empty pl-empty-hero">
            <Icon name="plus" className="pl-ic" />
            <span className="pl-empty-title">ยังไม่มีรูปบนราว</span>
            <span>เพิ่มที่แรก</span>
          </Link>
        </section>
      )}
      <YearRope years={years} thumbUrls={thumbUrls} colors={yearColors} onPickColor={onPickYearColor} hasPlaces={!isEmpty} />
      <div className="pl-backup">{backupPanel}</div>
    </Wall>
  )
}

// รูปใหญ่ติดหมุดในจุดรับแสง คือ "วันนี้ในสมุด" มีคู่เวลาใกล้กันให้หนีบสองใบเทียบกัน
function Hero({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const href = photoHref(place, photo.id)
  const date = photoDate(photo, place)
  return (
    <section className="pl-hero">
      {pair ? (
        <PairPrint left={memory} right={pair} />
      ) : (
        <Link href={href} className="pl-print" aria-label={memoryName(memory)}>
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
      )}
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
        {pair && (
          <p className="pl-pair-note">
            <b>{pairGapText(pair.minutes)}</b>
            <small>ลากเส้นกลางเพื่อเทียบ · กดรูปเพื่อเปิดดู</small>
          </p>
        )}
        <Link href={href} className="pl-button pl-link">
          หยิบรูปมาดู
          <Icon name="arrow" className="pl-ic" />
        </Link>
        <svg aria-hidden className="pl-curve" viewBox="0 0 100 65">
          <path d="M94 43Q35 64 11 10M7 32L10 8 34 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      </article>
    </section>
  )
}

// โพลารอยด์สองใบหนีบคู่กัน ซ้ายคือรูปของวันนี้ ขวาคือปีอื่นที่เวลาใกล้กัน
function PairPrint({ left, right }: { left: MemoryPhoto; right: PairPhoto }) {
  const sides = pairSides(left, right)
  return (
    <div className="pl-pair">
      <i aria-hidden className="pl-clip" />
      <TimePair left={sides[0]} right={sides[1]} />
      <div className="pl-pair-caps">
        {sides.map((side) => (
          <p key={side.photo.id}>
            <span className="pl-cap-name">
              <i aria-hidden className="pl-dot" style={{ '--c': side.place.color } as CSSProperties} />
              {side.place.name}
            </span>
            <small>
              {side.time} · {side.date}
            </small>
          </p>
        ))}
      </div>
    </div>
  )
}

type YearRopeProps = {
  years: YearSummary[]
  thumbUrls: PhotoUrls
  colors: HomeProps['yearColors']
  onPickColor: HomeProps['onPickYearColor']
  hasPlaces: boolean
}

// ราวปี ใหม่ไปเก่า เกินที่แขวนได้เลื่อนทีละปีด้วยปุ่มหรือลูกศรซ้ายขวา
function YearRope({ years, thumbUrls, colors, onPickColor, hasPlaces }: YearRopeProps) {
  const isPhone = useIsPhone()
  const perRope = isPhone ? PHONE_ROPE : YEARS_PER_ROPE
  const { shown, hasMore, isNewest, isOldest, newer, older, containerRef, onKeyDown } = useYearWindow(years, isPhone ? PHONE_ROPE * 2 : YEARS_PER_ROPE)
  const ropes = shown.length > perRope ? [shown.slice(0, perRope), shown.slice(perRope)] : [shown]

  return (
    <section aria-labelledby="pl-years">
      <div className="pl-section">
        <h2 id="pl-years">เลือกปี</h2>
        <small>{hasPlaces ? `${years.length} ปี` : 'ยังว่างอยู่'}</small>
        {hasMore && (
          <div className="pl-arrows">
            <button type="button" className="pl-button" onClick={newer} aria-disabled={isNewest}>
              <Icon name="left" className="pl-ic" />
              ปีใหม่กว่า
            </button>
            <button type="button" className="pl-button" onClick={older} aria-disabled={isOldest}>
              ปีเก่ากว่า
              <Icon name="right" className="pl-ic" />
            </button>
          </div>
        )}
      </div>
      <div ref={containerRef} onKeyDown={onKeyDown}>
        {ropes.map((rope, at) => (
          <Wire key={at} className="pl-years">
            {rope.map((summary, index) => (
              <Hanger key={summary.year} index={at * perRope + index} at={(index + 0.5) / rope.length} data-year={summary.year}>
                <YearPrint
                  summary={summary}
                  thumbUrls={thumbUrls}
                  color={colors[summary.year]}
                  onPickColor={(color) => onPickColor(summary.year, color)}
                />
              </Hanger>
            ))}
          </Wire>
        ))}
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
  const cover = yearCoverPhoto(places)
  const url = cover && thumbUrls[cover.id]

  return (
    <>
      <Link href={`/${year}`} className="pl-print" aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`} data-year-link={year}>
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        {url ? <img src={url} alt="" /> : <span className="pl-blank" />}
        <b className="pl-year">{year}</b>
      </Link>
      {color && <YearColorButton year={year} color={color} onPick={onPickColor} classes={YEAR_COLOR} />}
    </>
  )
}

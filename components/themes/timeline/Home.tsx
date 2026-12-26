import Link from 'next/link'
import type { CSSProperties } from 'react'
import EmptyBook from '@/components/EmptyBook'
import Icon from '@/components/Icon'
import ThemeHeader from '@/components/ThemeHeader'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { yearCoverPhoto } from '@/lib/covers'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import { MONTH_ABBRS } from '@/lib/thai-date'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'
import { BRAND } from './brand'

const YEARS_PER_PAGE = 4
const RULER_DAYS = 4 // จำนวนวันก่อนและหลังบนไม้บรรทัด

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE, 'y')
  const hasHero = memory !== undefined || isEmpty

  return (
    <main className="th-page">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className={hasHero ? 'tl-home' : 'tl-home tl-only-years'}>
        {memory && <Hero {...memory} pair={pair} />}
        {isEmpty && <EmptyBook />}
        <section aria-labelledby="tl-years">
          <div className="th-section tl-head">
            <h2 id="tl-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} เล่ม`}</small>
            <YearArrows window={list} isVertical />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="tl-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="tl-row">
                  <Link href={`/${year}`} className="tl-year-link" data-year-link={year} aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}>
                    <i aria-hidden className="tl-node" style={{ '--c': color } as CSSProperties} />
                    <span>
                      <b className="tl-num">{year}</b>
                      <small>{places.length} สถานที่</small>
                    </span>
                    <span className="tl-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                    </span>
                    <Icon name="arrow" />
                  </Link>
                  {color && <YearColorButton year={year} color={color} onPick={(next) => onPickYearColor(year, next)} isCompact />}
                </div>
              )
            })}
          </div>
        </section>
      </div>
      <div className="th-backup">{backupPanel}</div>
    </main>
  )
}

// รูปของวันนี้ ใต้รูปเป็นไม้บรรทัดวัน มีคู่เวลาใกล้กันให้เทียบสองใบและบอกเวลาแทน
function Hero({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="tl-today" className="tl-hero">
      <div className="tl-head">
        <h1 id="tl-today">วันนี้ในสมุด</h1>
        <span className="tl-label">
          <i aria-hidden />
          {label}
        </span>
      </div>
      {sides ? (
        <>
          <div className="tl-frame">
            <TimePair left={sides[0]} right={sides[1]} />
          </div>
          <div className="tl-pair-caps">
            {sides.map((side) => (
              <Link key={side.photo.id} href={side.href}>
                <span className="tl-name">
                  <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                  {side.place.name}
                </span>
                <small>
                  {side.time} · {side.date}
                </small>
              </Link>
            ))}
          </div>
          <p className="tl-gap">
            {pairGapText(pair.minutes)} <small>ลากเส้นกลางเพื่อเทียบ</small>
          </p>
        </>
      ) : (
        <>
          <Link href={photoHref(place, photo.id)} className="tl-frame" aria-label={memoryName(memory)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </Link>
          <div className="tl-caption">
            <span className="tl-name">
              <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
              {place.name}
            </span>
            <span>{photoDate(photo, place)}</span>
          </div>
          {photo.takenAt && <Ruler takenAt={photo.takenAt} />}
        </>
      )}
    </section>
  )
}

// ไม้บรรทัดวัน วันของรูปอยู่กลาง
function Ruler({ takenAt }: { takenAt: string }) {
  const date = Date.UTC(Number(takenAt.slice(0, 4)), Number(takenAt.slice(5, 7)) - 1, Number(takenAt.slice(8, 10)))
  return (
    <div aria-hidden className="tl-ruler">
      {Array.from({ length: RULER_DAYS * 2 + 1 }, (_, index) => {
        const day = new Date(date + (index - RULER_DAYS) * 86_400_000)
        const isActive = index === RULER_DAYS
        return (
          <span key={index} className={isActive ? 'tl-active' : undefined}>
            {day.getUTCDate()}
            {isActive && ` ${MONTH_ABBRS[day.getUTCMonth()]}`}
          </span>
        )
      })}
    </div>
  )
}

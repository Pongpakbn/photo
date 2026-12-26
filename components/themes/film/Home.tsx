import Link from 'next/link'
import type { CSSProperties } from 'react'
import EmptyBook from '@/components/EmptyBook'
import Icon from '@/components/Icon'
import ThemeHeader from '@/components/ThemeHeader'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { asTextColor } from '@/lib/color'
import { yearCoverPhoto } from '@/lib/covers'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'
import { BRAND } from './brand'

const YEARS_PER_PAGE = 5
const PANEL = '#212527' // ต้องตรงกับพื้นของ .fm-hero ใช้คำนวณสีตัวหนังสือ

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE)

  return (
    <main className="th-page">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className="fm-body">
        {memory && <Hero {...memory} pair={pair} />}
        {isEmpty && <EmptyBook />}
        <section aria-labelledby="fm-years">
          <div className="th-section fm-section">
            <h2 id="fm-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="fm-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="fm-year">
                  <Link href={`/${year}`} data-year-link={year} aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                    <b>{year}</b>
                  </Link>
                  {color && <YearColorButton year={year} color={color} onPick={(next) => onPickYearColor(year, next)} />}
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

// แถบใหญ่: ซ้ายเป็นชื่อที่และลิงก์เปิดรูป ขวาเป็นรูปของวันนี้หรือคู่เวลา
function Hero({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="fm-today" className="fm-hero">
      <article>
        <p className="fm-tag" style={{ color: asTextColor(place.color, PANEL) }}>
          วันนี้ในสมุด
        </p>
        <h1 id="fm-today">{place.name}</h1>
        <p>{label}</p>
        {sides ? (
          <>
            <p className="fm-gap">{pairGapText(pair.minutes)}</p>
            {sides.map((side) => (
              <Link key={side.photo.id} href={side.href} className="th-button fm-side">
                <i aria-hidden className="th-dot fm-dot" style={{ '--c': side.place.color } as CSSProperties} />
                <span>
                  {side.place.name}
                  <small>
                    {side.time} · {side.date}
                  </small>
                </span>
              </Link>
            ))}
          </>
        ) : (
          <>
            <small>{photoDate(photo, place)}</small>
            <Link href={photoHref(place, photo.id)} className="th-button fm-open">
              เปิดดูรูป
              <Icon name="arrow" />
            </Link>
          </>
        )}
      </article>
      <div className="fm-shot">
        {sides ? (
          <TimePair left={sides[0]} right={sides[1]} />
        ) : (
          <Link href={photoHref(place, photo.id)} aria-label={memoryName(memory)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </Link>
        )}
      </div>
    </section>
  )
}

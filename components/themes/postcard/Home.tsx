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
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'
import { BRAND } from './brand'
import Stamp from './Stamp'

const YEARS_PER_PAGE = 4

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE, 'y')

  return (
    <main className="th-page">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className={memory || isEmpty ? 'pc-home' : 'pc-home pc-home-solo'}>
        {memory && <Card {...memory} pair={pair} />}
        {isEmpty && <EmptyBook />}
        <section aria-labelledby="pc-years">
          <h2 id="pc-years" className="pc-tag">
            เลือกปี
          </h2>
          <div ref={containerRef} onKeyDown={onKeyDown} className="pc-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="pc-year">
                  <Link href={`/${year}`} data-year-link={year} aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    <span className="pc-mini">{url && <img src={url} alt="" className="th-cover" />}</span>
                    <b>{year}</b>
                    <Icon name="arrow" />
                  </Link>
                  {color && <YearColorButton year={year} color={color} onPick={(next) => onPickYearColor(year, next)} isCompact />}
                </div>
              )
            })}
          </div>
          <YearArrows window={list} isVertical />
        </section>
      </div>
      <div className="th-backup">{backupPanel}</div>
    </main>
  )
}

// โปสการ์ดของวันนี้ แบบคู่ใช้การ์ดใบเดียวกันใส่คู่เวลา สองคำบรรยายอยู่บนขอบกระดาษ
function Card({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="pc-today" className="pc-memory">
      <h1 id="pc-today">วันนี้ในสมุด</h1>
      <div className="pc-card">
        {sides ? (
          <div className="pc-picture">
            <TimePair left={sides[0]} right={sides[1]} />
          </div>
        ) : (
          <Link href={photoHref(place, photo.id)} className="pc-picture" aria-label={memoryName(memory)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </Link>
        )}
        {sides && (
          <div className="pc-sides">
            {sides.map((side) => (
              <Link key={side.photo.id} href={side.href}>
                <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                <span>
                  {side.place.name}
                  <small>
                    {side.time} · {side.date}
                  </small>
                </span>
              </Link>
            ))}
          </div>
        )}
        <Stamp name={place.name} date={photoDate(photo, place)} />
      </div>
      {sides ? (
        <p className="pc-line">
          {label} · {pairGapText(pair.minutes)}
        </p>
      ) : (
        <Link href={photoHref(place, photo.id)} className="pc-line">
          <span>
            {label} · {place.name}
          </span>
          <Icon name="arrow" />
        </Link>
      )}
    </section>
  )
}

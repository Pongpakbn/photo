import Link from 'next/link'
import type { CSSProperties } from 'react'
import EmptyBook from '@/components/EmptyBook'
import HomeSpace from '@/components/HomeSpace'
import Icon from '@/components/Icon'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { yearCoverPhoto } from '@/lib/covers'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'
import { tiltOf } from './layout'

const YEARS_PER_PAGE = 5

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE)

  return (
    <main className="th-page">
      <HomeSpace />
      <div className="sb-home">
        {memory && <Today {...memory} pair={pair} />}
        <section aria-labelledby="sb-years" className="sb-shelf">
          {isEmpty && <EmptyBook />}
          <div className="th-section">
            <h2 id="sb-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="sb-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="sb-year">
                  <Link
                    href={`/${year}`}
                    data-year-link={year}
                    className="sb-kraft sb-volume"
                    style={{ '--c': color, rotate: `${tiltOf(String(year))}deg` } as CSSProperties}
                    aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}
                  >
                    <span className="sb-mount">
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      <span className="sb-volume-photo">{url && <img src={url} alt="" className="th-cover" />}</span>
                    </span>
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

// รูปของวันนี้ (หรือคู่เวลา) เสียบมุมอยู่บนแผ่นคราฟต์ที่ซ้อนกันสองแผ่น
function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)
  const href = photoHref(place, photo.id)

  return (
    <section aria-labelledby="sb-today" className="sb-today">
      <div className="sb-stack">
        <span aria-hidden className="sb-kraft sb-under" />
        <div className="sb-kraft sb-top">
          <div className="sb-mount sb-hero">
            {sides ? (
              <TimePair left={sides[0]} right={sides[1]} />
            ) : (
              <Link href={href} className="sb-picture" aria-label={memoryName(memory)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                <img src={url} alt="" className="th-cover" />
              </Link>
            )}
          </div>
          <div className="sb-sides">
            {sides ? (
              sides.map((side) => (
                <Link key={side.photo.id} href={side.href}>
                  <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                  <span>
                    {side.place.name}
                    <small>
                      {side.time} · {side.date}
                    </small>
                  </span>
                </Link>
              ))
            ) : (
              <span>
                <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
                <span>
                  {place.name}
                  <small>{photoDate(photo, place)}</small>
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="sb-copy">
        <h1 id="sb-today">วันนี้ในสมุด</h1>
        <p>
          {label} · {place.name}
        </p>
        {sides && (
          <p>
            <b>{pairGapText(pair.minutes)}</b>
          </p>
        )}
        <Link href={href} className="th-button">
          เปิดดูรูป
          <Icon name="arrow" />
        </Link>
      </div>
    </section>
  )
}

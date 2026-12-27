import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import EmptyBook from '@/components/EmptyBook'
import HomeSpace from '@/components/HomeSpace'
import Icon from '@/components/Icon'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { yearCoverPhoto } from '@/lib/covers'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'

const YEARS_PER_PAGE = 5

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE)

  return (
    <main className="th-page">
      <HomeSpace />
      <div className="tl-home">
        {memory && <Today {...memory} pair={pair} />}
        <section aria-labelledby="tl-years" className="tl-shelf">
          {isEmpty && <EmptyBook />}
          <div className="th-section">
            <h2 id="tl-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="tl-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="tl-year">
                  <Link
                    href={`/${year}`}
                    data-year-link={year}
                    className="tl-pad"
                    style={{ '--c': color } as CSSProperties}
                    aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    <span className="tl-pad-photo">{url && <img src={url} alt="" className="th-cover" />}</span>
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

// รูปของวันนี้ (หรือคู่เวลา) วางทับปฏิทินฉีกที่ขึ้นวันนี้
function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)
  const href = photoHref(place, photo.id)

  return (
    <section aria-labelledby="tl-today" className="tl-today">
      <div className="tl-print">
        {sides ? (
          <>
            <TimePair left={sides[0]} right={sides[1]} />
            <div className="tl-sides">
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
          </>
        ) : (
          <>
            <Link href={href} className="tl-picture" aria-label={memoryName(memory)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              <img src={url} alt="" className="th-cover" />
            </Link>
            <p className="tl-sides">
              <span>
                <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
                <span>
                  {place.name}
                  <small>{photoDate(photo, place)}</small>
                </span>
              </span>
            </p>
          </>
        )}
      </div>
      <Calendar />
      <div className="tl-copy">
        <h1 id="tl-today">วันนี้ในสมุด</h1>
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

// ปฏิทินฉีกของวันนี้ตามเครื่อง แผ่นรองคราฟต์มีรูแขวน แถบโลหะหนีบหัวกระดาษ
function Calendar() {
  const [now] = useState(() => new Date())
  return (
    <div className="tl-board">
      <time className="tl-block" dateTime={`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`}>
        <span>{MONTH_NAMES[now.getMonth()]}</span>
        <b>{now.getDate()}</b>
        <span>{now.toLocaleDateString('th-TH', { weekday: 'long' })}</span>
      </time>
    </div>
  )
}

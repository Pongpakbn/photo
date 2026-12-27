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
import { useIsPhone } from '@/lib/use-media'
import { useYearWindow } from '@/lib/use-year-window'
import Stamp from './Stamp'

const YEARS_PER_PAGE = 5
const PHONE_YEARS = 6 // มือถือแถวละสามดวง

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, useIsPhone() ? PHONE_YEARS : YEARS_PER_PAGE)

  return (
    <main className="th-page">
      <HomeSpace />
      <div className="pc-home">
        {memory && <Today {...memory} pair={pair} />}
        <section aria-labelledby="pc-years" className="pc-shelf">
          {isEmpty && <EmptyBook />}
          <div className="th-section">
            <h2 id="pc-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="pc-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="pc-year">
                  <Link href={`/${year}`} data-year-link={year} aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}>
                    <span className="pc-perf">
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      <span className="pc-year-photo">{url && <img src={url} alt="" className="th-cover" />}</span>
                      <b>{year}</b>
                    </span>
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

// โปสการ์ดสองใบซ้อนกัน ใบหน้าเป็นรูป (หรือคู่เวลา) ใบหลังมีตราประทับกับคำบรรยาย
function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="pc-today" className="pc-today">
      <div className="pc-front">
        {sides ? (
          <>
            <TimePair left={sides[0]} right={sides[1]} />
            <div className="pc-sides">
              {sides.map((side) => (
                <Link key={side.photo.id} href={side.href}>
                  <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                  <span>
                    {side.place.name}
                    <small>
                      {side.time}
                      <i> · </i>
                      <span>{side.date}</span>
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <>
            <Link href={photoHref(place, photo.id)} className="pc-picture" aria-label={memoryName(memory)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              <img src={url} alt="" className="th-cover" />
            </Link>
            <p className="pc-sides">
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
      <div className="pc-behind">
        <Stamp name={place.name} date={photoDate(photo, place)} />
        <div>
          <h1 id="pc-today">วันนี้ในสมุด</h1>
          <p>
            {label} · {place.name}
          </p>
          {sides && (
            <p>
              <b>{pairGapText(pair.minutes)}</b>
            </p>
          )}
          <Link href={photoHref(place, photo.id)} className="th-button">
            พลิกการ์ดดู
            <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </section>
  )
}

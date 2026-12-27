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
import { countLetters } from '@/lib/thai-date'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useYearWindow } from '@/lib/use-year-window'
import { tiltOf } from './layout'
import { Clip, Flight, TORN } from './Paper'

const YEARS_PER_PAGE = 5
const PHONE_YEARS = 6 // มือถือแถวละสามเล่ม

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, useIsPhone() ? PHONE_YEARS : YEARS_PER_PAGE)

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
            {list.shown.map(({ year, places }, index) => {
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
                    <span aria-hidden className="sb-rings" />
                    <span className="sb-stuck" data-way={index % 3}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      <span className="sb-stuck-photo">{url && <img src={url} alt="" className="th-cover" />}</span>
                      {index % 3 === 1 ? <Clip /> : <span className="sb-tape" />}
                    </span>
                    <span className="sb-label">
                      <b>{year}</b>
                    </span>
                    <span className="sb-band" />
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

// หน้าสมุดห่วงลวดของวันนี้: รูปเสียบมุม กระดาษกราฟฉีกแปะเทป และตั๋วของวันนั้น
function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)
  const href = photoHref(place, photo.id)
  const ticket = photoDate(photo, place)

  return (
    <section aria-labelledby="sb-today" className="sb-today">
      <div className="sb-book">
        <span aria-hidden className="sb-kraft sb-page" />
        <span aria-hidden className="sb-kraft sb-page" />
        <div className="sb-kraft sb-top">
          <span aria-hidden className="sb-rings" />
          <div className="sb-print">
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
                    <b>{side.place.name}</b>
                    <small>
                      {side.time}
                      <i> · </i>
                      <span>{side.date}</span>
                    </small>
                  </Link>
                ))
              ) : (
                <span>
                  <b>{place.name}</b>
                  <small>{photoDate(photo, place)}</small>
                </span>
              )}
            </div>
          </div>
          <div className="sb-notes">
            <div className="sb-torn" style={TORN}>
              <div className="sb-graph">
                <h1 id="sb-today">วันนี้ในสมุด</h1>
                <p>
                  {label} · {place.name}
                </p>
                {sides && <p>{pairGapText(pair.minutes)}</p>}
                <Link href={href} className="th-button">
                  เปิดดูรูป
                  <Icon name="arrow" />
                </Link>
              </div>
            </div>
            <span aria-hidden className="sb-tape" />
            <Flight />
            <div aria-hidden className="sb-ticket">
              <span className="sb-stub">{ticket}</span>
              <span className="sb-ticket-body">
                <small>ตั๋วเดินทาง</small>
                <b style={{ fontSize: `min(1em, ${(140 / countLetters(place.name)).toFixed(1)}cqw)` }}>{place.name}</b>
                <span>
                  {sides?.find((side) => side.photo.id === photo.id)?.time ?? place.year}
                  <i>No. {photo.takenAt ? photo.takenAt.slice(0, 10).replaceAll('-', '') : place.year}</i>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

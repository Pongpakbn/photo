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
  const newest = list.shown[0] && yearCoverPhoto(list.shown[0].places)

  return (
    <main className="th-page">
      <HomeSpace />
      <div className="mz-home">
        {memory && <Today {...memory} pair={pair} underUrl={newest && thumbUrls[newest.id]} />}
        <section aria-labelledby="mz-years" className="mz-shelf">
          {isEmpty && <EmptyBook />}
          <div className="th-section">
            <h2 id="mz-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="mz-years">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              return (
                <div key={year} className="mz-year">
                  <Link
                    href={`/${year}`}
                    data-year-link={year}
                    className="mz-cover"
                    style={{ '--c': color } as CSSProperties}
                    aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    {url && <img src={url} alt="" className="th-cover" />}
                    <span className="mz-strap">
                      <span>สมุดรูปท่องเที่ยว</span>
                      <span>เล่มที่ {years.findIndex((item) => item.year === year) + 1}</span>
                    </span>
                    <b>{year}</b>
                    <span className="mz-lines">
                      <span>
                        {[...new Set(places.map((place) => place.name))].slice(0, 3).map((name) => (
                          <span key={name}>{name}</span>
                        ))}
                      </span>
                      <Barcode year={year} />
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

const BARS = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2]

function Barcode({ year }: { year: number }) {
  return (
    <svg aria-hidden className="mz-barcode" viewBox="0 0 50 36">
      <rect width="50" height="36" fill="#fff" />
      {BARS.map((width, index) => (
        <rect key={index} x={5 + BARS.slice(0, index).reduce((sum, bar) => sum + bar * 0.75 + 0.75, 0)} y="4" width={width * 0.75} height="21" fill="#111" />
      ))}
      <text x="25" y="33" fontSize="7" textAnchor="middle" fill="#111" letterSpacing="1.6">
        {year}
      </text>
    </svg>
  )
}

// นิตยสารที่กางอยู่: หน้าซ้ายจัดตัวหนังสือแบบเปิดเรื่อง รูปของวันนี้พิมพ์เต็มหน้าขวาจนชนขอบและกินข้ามสัน
function Today({ pair, underUrl, ...memory }: MemoryPhoto & { pair?: PairPhoto; underUrl?: string }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)
  const href = photoHref(place, photo.id)
  const [now] = useState(() => new Date())

  return (
    <section aria-labelledby="mz-today" className="mz-today">
      <svg aria-hidden width="0" height="0" className="absolute">
        <clipPath id="mz-pages" clipPathUnits="objectBoundingBox">
          <path d="M0 .022C.16 .002 .4 -.012 .5 .034C.6 -.012 .84 .002 1 .022V.985C.84 .966 .6 .955 .5 1C.4 .955 .16 .966 0 .985Z" />
        </clipPath>
      </svg>
      <span aria-hidden className="mz-under">
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        {underUrl && <img src={underUrl} alt="" className="th-cover" />}
      </span>
      <div className="mz-open">
        <span aria-hidden className="mz-leaf" />
        <span aria-hidden className="mz-leaf" />
        <div className="mz-spread">
          <div className="mz-copy">
            <p className="mz-folio">
              <span>Snapsake</span>
              <span>
                {MONTH_NAMES[now.getMonth()]} {now.getFullYear()}
              </span>
            </p>
            <h1 id="mz-today">
              วันนี้
              <br />
              ในสมุด
            </h1>
            <p className="mz-deck">
              {label} · {place.name}
              {sides && <b>{pairGapText(pair.minutes)}</b>}
            </p>
            <div className="mz-credits">
              {sides ? (
                sides.map((side, index) => (
                  <Link key={side.photo.id} href={side.href}>
                    <i>{index ? 'ขวา' : 'ซ้าย'}</i>
                    <span>
                      <b>{side.place.name}</b>
                      {side.date}
                      <br />
                      {side.time}
                    </span>
                  </Link>
                ))
              ) : (
                <span>
                  <i>ภาพ</i>
                  <span>
                    <b>{place.name}</b>
                    {photoDate(photo, place)}
                  </span>
                </span>
              )}
            </div>
            <Link href={href} className="th-button">
              เปิดดูรูป
              <Icon name="arrow" />
            </Link>
          </div>
          <div className="mz-plate">
            {sides ? (
              <TimePair left={sides[0]} right={sides[1]} />
            ) : (
              <Link href={href} className="mz-picture" aria-label={memoryName(memory)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                <img src={url} alt="" className="th-cover" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

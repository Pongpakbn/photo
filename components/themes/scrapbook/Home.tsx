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
                    <Rings count={9} />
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

// ห่วงลวดคู่ร้อยรูที่ขอบกระดาษ
function Rings({ count }: { count: number }) {
  return (
    <svg aria-hidden className="sb-rings" viewBox={`0 0 34 ${count * 22}`} preserveAspectRatio="none">
      {Array.from({ length: count }, (_, index) => (
        <g key={index} transform={`translate(0 ${index * 22 + 5})`} fill="none" strokeLinecap="round">
          <rect x="21" y="0" width="7" height="11" rx="1.5" fill="#54391d" stroke="#8d6b43" strokeWidth="0.8" />
          <path d="M25 3.4C16 -3 4 -1 3 4M25 8C16 1.6 4 3.6 3 8.6" stroke="#26221d" strokeWidth="2.7" />
          <path d="M23 1.6C16 -2.6 6 -1.4 4 2.6M23 6.2C16 2 6 3.2 4 7.2" stroke="#b9b2a6" strokeWidth="0.8" />
        </g>
      ))}
    </svg>
  )
}

function Clip() {
  return (
    <svg aria-hidden className="sb-clip" viewBox="0 0 24 62" fill="none" strokeLinecap="round">
      <path d="M6 20V48a6 6 0 0 0 12 0V12a5 5 0 0 0-10 0V42a2 2 0 0 0 5 0V20" stroke="#0004" strokeWidth="2.6" transform="translate(1.4 1.6)" />
      <path d="M6 20V48a6 6 0 0 0 12 0V12a5 5 0 0 0-10 0V42a2 2 0 0 0 5 0V20" stroke="#8b8a86" strokeWidth="2.6" />
      <path d="M6 20V48a6 6 0 0 0 12 0V12a5 5 0 0 0-10 0V42a2 2 0 0 0 5 0V20" stroke="#f3f2ee" strokeWidth="0.9" transform="translate(-0.5 -0.4)" />
    </svg>
  )
}

// ขอบกระดาษที่ฉีกด้วยมือ คำนวณครั้งเดียว ชั้นล่างเป็นเนื้อกระดาษขาว ชั้นบนเป็นหน้าที่พิมพ์เส้น
const tear = (seed: number, depth: number) => {
  const wave = (at: number) => (Math.sin(at * 0.9 + seed) * 0.4 + Math.sin(at * 2.7 + seed * 3) * 0.35 + Math.sin(at * 7.1 + seed) * 0.25 + 1) * depth
  const points: string[] = ['0% 0%', '100% 0%']
  for (let at = 0; at <= 48; at++) points.push(`calc(100% - ${wave(at).toFixed(2)}px) ${((at / 48) * 100).toFixed(1)}%`)
  for (let at = 0; at <= 60; at++) points.push(`${(100 - (at / 60) * 100).toFixed(1)}% calc(100% - ${wave(at + 60).toFixed(2)}px)`)
  return `polygon(${points.join(',')})`
}
const TORN = { '--under': tear(2, 3), '--over': tear(2.35, 6) } as CSSProperties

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
          <Rings count={17} />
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
                      {side.time} · {side.date}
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
            <svg aria-hidden className="sb-flight" viewBox="0 0 380 130" fill="none" stroke="#fffaf0" strokeLinecap="round">
              <path d="M8 96C52 112 96 96 104 66C110 42 80 32 74 54C66 84 142 92 196 58C232 36 262 26 296 30" strokeWidth="2.4" strokeDasharray="7 8" />
              <path d="M4 88 14 104M15 88 3 103" strokeWidth="3" />
              <path d="M306 30 352 12 330 52 322 36ZM322 36 352 12" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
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

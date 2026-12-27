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
                    <b>{year}</b>
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    <span className="mz-cover-photo">{url && <img src={url} alt="" className="th-cover" />}</span>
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

// หน้าคู่ที่กางอยู่: ข้อความหน้าซ้าย รูปของวันนี้ (หรือคู่เวลา) กินข้ามสันไปหน้าขวา อีกฉบับโผล่ข้างใต้
function Today({ pair, underUrl, ...memory }: MemoryPhoto & { pair?: PairPhoto; underUrl?: string }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)
  const href = photoHref(place, photo.id)

  return (
    <section aria-labelledby="mz-today" className="mz-today">
      <div className="mz-open">
        <span aria-hidden className="mz-under">
          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
          {underUrl && <img src={underUrl} alt="" className="th-cover" />}
        </span>
        <div className="mz-spread">
          <div className="mz-copy">
            <h1 id="mz-today">วันนี้ในสมุด</h1>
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
          <div className="mz-plate">
            {sides ? (
              <TimePair left={sides[0]} right={sides[1]} />
            ) : (
              <Link href={href} className="mz-picture" aria-label={memoryName(memory)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                <img src={url} alt="" className="th-cover" />
              </Link>
            )}
            <div className="mz-sides">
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
      </div>
    </section>
  )
}

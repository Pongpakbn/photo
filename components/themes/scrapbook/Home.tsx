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

const YEARS_PER_PAGE = 4
const TILTS = [-1.4, 0.8, -0.7, 1.2]

// วันที่แบบพิมพ์ดีดใช้กับตัวเลขเท่านั้น ไม่มีวันถ่ายใช้เดือนปีแบบปกติ
const typed = (takenAt: string) => takenAt.slice(0, 10).split('-').reverse().join(' / ')

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE, 'y')

  return (
    <main className="th-page">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className={memory || isEmpty ? 'sb-book sb-spread' : 'sb-book sb-single'}>
        {(memory || isEmpty) && <div className="sb-page sb-grid">{memory ? <Today {...memory} pair={pair} /> : <EmptyBook />}</div>}
        {(memory || isEmpty) && <span aria-hidden className="sb-rings" />}
        <section className="sb-page" aria-labelledby="sb-years">
          <h2 id="sb-years">เลือกปี</h2>
          <div ref={containerRef} onKeyDown={onKeyDown} className="sb-tickets">
            {list.shown.map(({ year, places }, index) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              const photos = places.reduce((total, place) => total + place.photos.length, 0)
              return (
                <div key={year} className="sb-year">
                  <Link
                    href={`/${year}`}
                    data-year-link={year}
                    className="sb-ticket"
                    style={{ '--c': color ?? 'var(--color-line)', rotate: `${TILTS[index % TILTS.length]}deg` } as CSSProperties}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    <span className="sb-pic">{url && <img src={url} alt="" className="th-cover" />}</span>
                    <span>
                      <b>{year}</b>
                      <small>
                        {places.length} สถานที่ · {photos} รูป
                      </small>
                    </span>
                    <span aria-hidden className="sb-stub">
                      <Icon name="arrow" />
                      <i />
                    </span>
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

function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="sb-today">
      <h1 id="sb-today" className="sb-under">
        วันนี้ในสมุด
      </h1>
      <div className="sb-today">
        <span aria-hidden className="sb-tape" />
        {sides && <span aria-hidden className="sb-tape sb-tape-2" />}
        {sides ? (
          <>
            <div className="sb-picture">
              <TimePair left={sides[0]} right={sides[1]} />
            </div>
            <div className="sb-sides">
              {sides.map((side) => (
                <Link key={side.photo.id} href={side.href}>
                  <b>{side.place.name}</b>
                  <time>{typed(side.photo.takenAt!)}</time>
                  <small>{side.time}</small>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <Link href={photoHref(place, photo.id)} aria-label={memoryName(memory)}>
            <span className="sb-picture">
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              <img src={url} alt="" className="th-cover" />
            </span>
            <span className="sb-caption">
              <b>{place.name}</b>
              {photo.takenAt ? <time>{typed(photo.takenAt)}</time> : <span>{photoDate(photo, place)}</span>}
            </span>
          </Link>
        )}
      </div>
      {sides ? (
        <p className="sb-note">
          {label} · {pairGapText(pair.minutes)}
        </p>
      ) : (
        <Link href={photoHref(place, photo.id)} className="sb-note">
          {label}
          <Icon name="arrow" />
        </Link>
      )}
    </section>
  )
}

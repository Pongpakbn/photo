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

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE, 'y')

  return (
    <main className="th-page mz-home">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className={memory || isEmpty ? 'mz-cover' : 'mz-cover mz-solo'}>
        {memory && <Lead {...memory} pair={pair} />}
        {isEmpty && <EmptyBook />}
        <section aria-labelledby="mz-issues">
          <div className="mz-section">
            <h2 id="mz-issues">เลือกฉบับ</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `ทั้งหมด ${years.length} ปี`}</small>
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="mz-issues">
            {list.shown.map(({ year, places }) => {
              const cover = yearCoverPhoto(places)
              const url = cover && thumbUrls[cover.id]
              const color = yearColors[year]
              const photos = places.reduce((total, place) => total + place.photos.length, 0)
              return (
                <div key={year} className="mz-issue">
                  <Link href={`/${year}`} data-year-link={year}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    <span className="mz-mini">{url && <img src={url} alt="" className="th-cover" />}</span>
                    <span>
                      <b>{year}</b>
                      <small>
                        {places.length} สถานที่ · {photos} รูป
                      </small>
                    </span>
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

// ภาพนำของฉบับ แบบคู่ใช้พื้นที่เดียวกันและพาดหัวเป็นสองชื่อ
function Lead({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="mz-today" className="mz-lead">
      <div className="mz-section">
        <h2 id="mz-today">วันนี้ในสมุด</h2>
        <small>
          {label} / {sides ? pairGapText(pair.minutes) : photoDate(photo, place)}
        </small>
      </div>
      {sides ? (
        <>
          <div className="mz-image">
            <TimePair left={sides[0]} right={sides[1]} />
          </div>
          <div className="mz-headlines">
            {sides.map((side) => (
              <Link key={side.photo.id} href={side.href}>
                <b>{side.place.name}</b>
                <small>
                  <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                  {side.time} · {side.date}
                </small>
              </Link>
            ))}
          </div>
        </>
      ) : (
        <Link href={photoHref(place, photo.id)} aria-label={memoryName(memory)} className="mz-single">
          <span className="mz-image">
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </span>
          <span className="mz-bar">
            <b>{place.name}</b>
            <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
            {photo.caption && <span>{photo.caption}</span>}
            <span className="mz-round">
              <Icon name="arrow" />
            </span>
          </span>
        </Link>
      )}
    </section>
  )
}

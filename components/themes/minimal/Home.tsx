import Link from 'next/link'
import type { CSSProperties } from 'react'
import EmptyBook from '@/components/EmptyBook'
import Icon from '@/components/Icon'
import ThemeHeader from '@/components/ThemeHeader'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { memoryName, pairGapText, pairSides, photoHref } from '@/lib/memory-text'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useYearWindow } from '@/lib/use-year-window'
import { BRAND } from './brand'
import { slitPhotos } from './slits'

const YEARS_PER_PAGE = 4

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, YEARS_PER_PAGE, 'y')

  return (
    <main className="th-page">
      <ThemeHeader brand={BRAND} actions={themePicker} add="/add" />
      <div className={memory || isEmpty ? 'mn-home' : 'mn-home mn-solo'}>
        {memory && <Today {...memory} pair={pair} />}
        {isEmpty && <EmptyBook />}
        <section aria-labelledby="mn-years">
          <h2 id="mn-years" className="mn-heading">
            เลือกปี
          </h2>
          <div ref={containerRef} onKeyDown={onKeyDown} className="mn-years">
            {list.shown.map(({ year, places }) => {
              const color = yearColors[year]
              return (
                <div key={year} className="mn-year">
                  <Link href={`/${year}`} data-year-link={year} aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}>
                    <b>{year}</b>
                    <span className="mn-slits">
                      {slitPhotos(places).map((photo) => (
                        <span key={photo.id}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                          {thumbUrls[photo.id] && <img src={thumbUrls[photo.id]} alt="" className="th-cover" />}
                        </span>
                      ))}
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

function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="mn-today" className="mn-today">
      <h2 id="mn-today" className="mn-heading">
        <Icon name="sun" />
        วันนี้ในสมุด
      </h2>
      {sides ? (
        <>
          <div className="mn-frame">
            <TimePair left={sides[0]} right={sides[1]} />
          </div>
          <div className="mn-sides">
            {sides.map((side) => (
              <Link key={side.photo.id} href={side.href}>
                <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                <span>{side.place.name}</span>
                <small>
                  {side.time} · {side.date}
                </small>
              </Link>
            ))}
          </div>
          <p className="mn-muted">
            {label} · {pairGapText(pair.minutes)}
          </p>
        </>
      ) : (
        <Link href={photoHref(place, photo.id)} aria-label={memoryName(memory)} className="mn-memory">
          <span className="mn-frame">
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </span>
          <span className="mn-caption">
            <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
            <span>{place.name}</span>
            <small>{label}</small>
            <Icon name="arrow" />
          </span>
        </Link>
      )}
    </section>
  )
}

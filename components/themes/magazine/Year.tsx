import Link from 'next/link'
import type { CSSProperties } from 'react'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { MONTHS, STACK_LIMIT } from '@/lib/covers'
import { BOOK_HREF } from '@/lib/routes'
import { coverPhotoOf } from '@/lib/sort'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import { mosaicRows } from './layout'
import { Folio, PageShape } from './Paper'

const TILES = 12 // เกินนี้ภาพละเดือนละใบ

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)
  const byMonth = MONTHS.map((month) => places.filter((place) => place.month === month))
  const every = byMonth.flatMap((list) => list.slice(0, STACK_LIMIT))
  const rows = mosaicRows(every.length > TILES ? byMonth.flatMap((list) => list.slice(0, 1)) : every)

  return (
    <main className="th-page mz-year-page">
      <ThemeHeader
        back={{ href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <YearTitle year={year} color={color} />
      {/* หน้าสารบัญของฉบับ สองหน้าเท่ากัน: ซ้ายเป็นรายการสิบสองเดือน ขวาเป็นตารางรูปในขอบกระดาษ ไม่มีอะไรคร่อมสัน */}
      <div className="mz-issue" style={{ '--c': color } as CSSProperties}>
        <PageShape />
        <span aria-hidden className="mz-leaf" />
        <span aria-hidden className="mz-leaf" />
        <div className="mz-contents">
          <div className="mz-toc">
            <Folio left="Snapsake" right={`ฉบับปี ${year}`} />
            <p className="mz-toc-title">สารบัญ</p>
            <div className="mz-toc-list">
              {MONTHS.map((month) => {
                const name = MONTH_NAMES[month - 1]
                const list = byMonth[month - 1]
                return (
                  <section key={month} className="mz-entry" data-month={month} aria-label={name}>
                    <em aria-hidden>{String(month).padStart(2, '0')}</em>
                    <h2>{name}</h2>
                    {list.length > 0 ? (
                      <>
                        <PlaceLinks year={year} places={list} />
                        <small>{list.reduce((sum, place) => sum + place.photos.length, 0)} รูป</small>
                      </>
                    ) : (
                      <Link href={`/add?year=${year}&month=${month}`} className="th-button mz-add" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
                        <span aria-hidden>+</span>
                      </Link>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
          <div className="mz-mosaic">
            {rows.map((row) => (
              <div key={row[0].item.id}>
                {row.map(({ item: place, span }) => {
                  const cover = coverPhotoOf(place)
                  const url = cover && thumbUrls[cover.id]
                  return (
                    <Link key={place.id} href={`/${year}/${place.id}`} style={{ flex: span }} aria-label={`เดือน${MONTH_NAMES[place.month - 1]} เปิด ${place.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                      <span className="mz-tile-text">
                        <em>{String(place.month).padStart(2, '0')}</em>
                        <span>{place.name}</span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            ))}
            {rows.length === 0 && <p className="mz-blank-issue">ฉบับนี้ยังไม่มีรูป</p>}
          </div>
        </div>
      </div>
    </main>
  )
}

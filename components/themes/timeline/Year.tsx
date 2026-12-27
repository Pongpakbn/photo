'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { MONTHS, STACK_LIMIT } from '@/lib/covers'
import { BOOK_HREF } from '@/lib/routes'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import type { PhotoUrls } from '@/lib/use-photo-urls'

const ROWS = [MONTHS.slice(0, 4), MONTHS.slice(4, 8), MONTHS.slice(8)]

export default function Year({ year, color, places, thumbUrls, onPlay, allYears }: YearProps) {
  const compare = Number(useSearchParams().get('compare'))
  const isComparing = MONTHS.includes(compare)
  useFocusMonth(year)

  return (
    <main className="th-page tl-year-page">
      <ThemeHeader
        back={isComparing ? { href: `/${year}?m=${compare}`, label: String(year) } : { href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      {isComparing ? (
        <Compare month={compare} years={allYears ?? []} thumbUrls={thumbUrls} />
      ) : (
        <>
          <YearTitle year={year} color={color} />
          {/* ใบปฏิทินสี่เดือนแขวนจากแถบยึดเส้นเดียวกัน */}
          {ROWS.map((months) => (
            <div key={months[0]} className="tl-row">
              {months.map((month) => (
                <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
              ))}
            </div>
          ))}
        </>
      )}
    </main>
  )
}

type MonthProps = { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }

function Month({ year, month, places, thumbUrls }: MonthProps) {
  const name = MONTH_NAMES[month - 1]
  return (
    <section className="tl-month" data-month={month} aria-label={name}>
      <div className="tl-leaf">
        <h2>
          <Link href={`/${year}?compare=${month}`} aria-label={`เทียบเดือน${name}ทุกปี`}>
            {name}
          </Link>
        </h2>
        <Pictures year={year} month={month} places={places} thumbUrls={thumbUrls} context={`เดือน${name}`} />
      </div>
      {places.length > 0 && <PlaceLinks year={year} places={places} />}
    </section>
  )
}

// รูปปกของที่ในเดือนนั้น ไม่เกินสามใบ เดือนว่างเป็นใบเปล่ากดเพิ่มได้
function Pictures({ year, month, places, thumbUrls, context }: MonthProps & { context: string }) {
  if (places.length === 0) {
    return (
      <Link href={`/add?year=${year}&month=${month}`} className="tl-add" aria-label={`เพิ่มสถานที่ใน${context}`}>
        <span aria-hidden>+</span>
      </Link>
    )
  }
  return (
    <div className="tl-shots">
      {places.slice(0, STACK_LIMIT).map((place) => {
        const cover = coverPhotoOf(place)
        const url = cover && thumbUrls[cover.id]
        return (
          <Link key={place.id} href={`/${year}/${place.id}`} aria-label={`${context} เปิด ${place.name}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
          </Link>
        )
      })}
    </div>
  )
}

// เดือนเดียวกันของทุกปี เรียงใหม่ไปเก่า ปีละใบ
function Compare({ month, years, thumbUrls }: { month: number; years: YearSummary[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]
  return (
    <>
      <h1 className="tl-compare-title">เดือน{name} ทุกปี</h1>
      <div className="tl-compare">
        {[...years].reverse().map(({ year, places }) => {
          const inMonth = places.filter((place) => place.month === month)
          return (
            <section key={year} className="tl-month" aria-label={String(year)}>
              <div className="tl-leaf">
                <h2>
                  <Link href={`/${year}?m=${month}`}>{year}</Link>
                </h2>
                <Pictures year={year} month={month} places={inMonth} thumbUrls={thumbUrls} context={`เดือน${name} ${year}`} />
              </div>
              {inMonth.length > 0 && <PlaceLinks year={year} places={inMonth} />}
            </section>
          )
        })}
      </div>
    </>
  )
}

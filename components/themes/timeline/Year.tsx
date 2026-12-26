import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { CSSProperties } from 'react'
import Icon from '@/components/Icon'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { coversOfMonth, MONTHS } from '@/lib/covers'
import { earliestTakenAt } from '@/lib/sort'
import type { PlaceWithPhotos, YearSummary } from '@/lib/store'
import { MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { BRAND } from './brand'

const firstDay = (place: PlaceWithPhotos) => {
  const takenAt = earliestTakenAt(place.photos)
  return takenAt && <small className="tl-when">{shortDate(takenAt)}</small>
}

export default function Year({ year, color, places, thumbUrls, onPlay, allYears }: YearProps) {
  const compare = Number(useSearchParams().get('compare'))
  const isComparing = MONTHS.includes(compare)
  useFocusMonth(year)

  return (
    <main className="th-page">
      <ThemeHeader
        brand={BRAND}
        back={isComparing ? { href: `/${year}?m=${compare}`, label: String(year) } : { href: '/', label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      {isComparing ? (
        <Compare month={compare} years={allYears ?? []} thumbUrls={thumbUrls} />
      ) : (
        <>
          <YearTitle year={year} color={color} />
          <Axis year={year} places={places} thumbUrls={thumbUrls} />
        </>
      )}
    </main>
  )
}

// แกน 12 เดือนเป็นตาราง 3 แถว (บน แกน ล่าง) เดือนที่มีรูปสลับการ์ดบนกับล่าง
function Axis({ year, places, thumbUrls }: { year: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const months = MONTHS.map((month) => ({ month, places: places.filter((place) => place.month === month) }))
  const busy = months.filter((item) => item.places.length > 0).map((item) => item.month)

  return (
    <div className="tl-axis">
      {months.map(({ month, places: inMonth }) => {
        const name = MONTH_NAMES[month - 1]
        const cover = coversOfMonth(inMonth, month)[0]
        const url = cover && thumbUrls[cover.id]
        const isLow = busy.indexOf(month) % 2 === 1
        return (
          // การ์ดกับหมุดของเดือนเดียวกันอยู่ในกล่องเดียว ลำดับ Tab จึงไล่ตามเดือน
          <div key={month} className="tl-month" data-month={month} style={{ '--col': month, '--c': inMonth[0]?.color } as CSSProperties}>
            <div className="tl-point" data-busy={inMonth.length > 0 || undefined}>
              <Link href={`/${year}?compare=${month}`} className="th-button tl-month-name" aria-label={`เทียบเดือน${name}ทุกปี`}>
                {name}
              </Link>
              {inMonth.length === 0 && (
                <Link href={`/add?year=${year}&month=${month}`} className="th-button tl-add" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
                  <Icon name="plus" />
                </Link>
              )}
            </div>
            {inMonth.length > 0 && (
              <div className={isLow ? 'tl-event tl-low' : 'tl-event'}>
                <Link href={`/${year}/${inMonth[0].id}`} className="tl-lead" aria-label={`เดือน${name} เปิด ${inMonth[0].name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                  {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                </Link>
                <PlaceLinks year={year} places={inMonth} detail={firstDay} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// เดือนเดียวกันของทุกปี เรียงใหม่ไปเก่า
function Compare({ month, years, thumbUrls }: { month: number; years: YearSummary[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]
  return (
    <>
      <h1 className="tl-compare-title">เดือน{name} ทุกปี</h1>
      <div className="tl-compare">
        {[...years].reverse().map(({ year, places }) => {
          const inMonth = places.filter((place) => place.month === month)
          const cover = coversOfMonth(places, month)[0]
          const url = cover && thumbUrls[cover.id]
          return (
            <section key={year} aria-label={String(year)}>
              <h2 className="tl-num">
                <Link href={`/${year}?m=${month}`}>{year}</Link>
              </h2>
              {inMonth.length > 0 ? (
                <>
                  <Link href={`/${year}/${inMonth[0].id}`} className="tl-lead" aria-label={`${year} เปิด ${inMonth[0].name}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                  </Link>
                  <PlaceLinks year={year} places={inMonth} detail={firstDay} />
                </>
              ) : (
                <Link href={`/add?year=${year}&month=${month}`} className="th-empty tl-none">
                  <Icon name="plus" />
                  ไม่มีรูปในเดือนนี้
                </Link>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

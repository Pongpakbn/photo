import Link from 'next/link'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { MONTHS, STACK_LIMIT } from '@/lib/covers'
import { BOOK_HREF } from '@/lib/routes'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { tiltOf } from './layout'

const FOLDS = [MONTHS.slice(0, 4), MONTHS.slice(4, 8), MONTHS.slice(8)]

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)

  return (
    <main className="th-page sb-year-page">
      <ThemeHeader
        back={{ href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <YearTitle year={year} color={color} />
      {/* กระดาษพับยาวสามแถบ แถบละสี่เดือน */}
      {FOLDS.map((months) => (
        <div key={months[0]} className="sb-fold">
          {months.map((month) => (
            <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
          ))}
        </div>
      ))}
    </main>
  )
}

function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]
  return (
    <section className="sb-month" data-month={month} aria-label={name}>
      <div className="sb-kraft sb-panel">
        {places.length === 0 ? (
          <Link href={`/add?year=${year}&month=${month}`} className="sb-slot" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
            <span aria-hidden>+</span>
          </Link>
        ) : (
          <div className="sb-prints">
            {places.slice(0, STACK_LIMIT).map((place) => {
              const cover = coverPhotoOf(place)
              const url = cover && thumbUrls[cover.id]
              return (
                <Link
                  key={place.id}
                  href={`/${year}/${place.id}`}
                  className="sb-mount"
                  style={{ rotate: `${tiltOf(place.id)}deg` }}
                  aria-label={`เดือน${name} เปิด ${place.name}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                  {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                </Link>
              )
            })}
          </div>
        )}
        <h2>{name}</h2>
      </div>
      {places.length > 0 && <PlaceLinks year={year} places={places} />}
    </section>
  )
}

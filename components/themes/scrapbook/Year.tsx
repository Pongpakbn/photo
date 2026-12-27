import Link from 'next/link'
import type { CSSProperties } from 'react'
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
import { Clip } from './Paper'

const LEAVES = [MONTHS.slice(0, 6), MONTHS.slice(6)]

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)

  return (
    <main className="th-page sb-year-page" style={{ '--c': color } as CSSProperties}>
      <ThemeHeader
        back={{ href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <YearTitle year={year} color={color} />
      {/* สมุดห่วงลวดกางทั้งเล่ม หน้าละหกเดือน */}
      <div className="sb-spread">
        {LEAVES.map((months) => (
          <div key={months[0]} className="sb-kraft sb-leaf">
            {months.map((month) => (
              <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
            ))}
          </div>
        ))}
        <span aria-hidden className="sb-spine" />
      </div>
    </main>
  )
}

function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]
  const shown = places.slice(0, STACK_LIMIT)
  return (
    <section className="sb-month" data-month={month} aria-label={name}>
      {places.length === 0 ? (
        <Link href={`/add?year=${year}&month=${month}`} className="sb-slot" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
          <span aria-hidden>+</span>
        </Link>
      ) : (
        <div className="sb-pile" data-count={shown.length}>
          {shown.map((place, index) => {
            const cover = coverPhotoOf(place)
            const url = cover && thumbUrls[cover.id]
            const way = (month + index) % 4 // ติดสลับกันสี่แบบ
            return (
              <Link
                key={place.id}
                href={`/${year}/${place.id}`}
                className={way === 1 ? 'sb-snap sb-mount' : 'sb-snap'}
                data-way={way}
                style={{ '--tilt': `${tiltOf(place.id) * 2.4}deg` } as CSSProperties}
                aria-label={`เดือน${name} เปิด ${place.name}`}
              >
                <span className="sb-snap-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                  {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                </span>
                {way === 2 ? <Clip /> : way !== 1 && <span aria-hidden className="sb-tape" />}
              </Link>
            )
          })}
        </div>
      )}
      <h2 className={places.length ? 'sb-label' : undefined}>
        <b>{name}</b>
      </h2>
      {places.length > 0 && <PlaceLinks year={year} places={places} />}
    </section>
  )
}

'use client'

import Link from 'next/link'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { MONTHS, STACK_LIMIT } from '@/lib/covers'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import { useIsPhone } from '@/lib/use-media'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { BOOK_HREF } from '@/lib/routes'

const FOLDS = [MONTHS.slice(0, 4), MONTHS.slice(4, 8), MONTHS.slice(8)]
const PHONE_FOLDS = [MONTHS.slice(0, 3), MONTHS.slice(3, 6), MONTHS.slice(6, 9), MONTHS.slice(9)]

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)
  const folds = useIsPhone() ? PHONE_FOLDS : FOLDS

  return (
    <main className="th-page pc-year-page">
      <ThemeHeader
        back={{ href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <YearTitle year={year} color={color} />
      {/* โปสการ์ดพับแถบละสี่หน้า มือถือแถบละสาม รอยพับสลับขึ้นลง */}
      {folds.map((months) => (
        <div key={months[0]} className="pc-fold">
          {months.map((month) => (
            <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
          ))}
        </div>
      ))}
    </main>
  )
}

function Picture({ place, thumbUrls }: { place: PlaceWithPhotos; thumbUrls: PhotoUrls }) {
  const cover = coverPhotoOf(place)
  const url = cover && thumbUrls[cover.id]
  // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
  return url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />
}

// เดือนที่ไปแล้วเป็นหน้ารูปของโปสการ์ด เดือนที่ยังว่างเป็นหลังการ์ด ชื่อสถานที่อยู่ใต้การ์ด ไม่ทับรูป
function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]

  return (
    <section className="pc-panel" data-month={month} aria-label={name}>
      <div className="pc-sheet">
        {places.length === 0 ? (
          <Link href={`/add?year=${year}&month=${month}`} className="pc-back" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
            <b aria-hidden>+</b>
          </Link>
        ) : (
          <div className="pc-shots">
            {places.slice(0, STACK_LIMIT).map((place) => (
              <Link key={place.id} href={`/${year}/${place.id}`} aria-label={`เดือน${name} เปิด ${place.name}`}>
                <Picture place={place} thumbUrls={thumbUrls} />
              </Link>
            ))}
          </div>
        )}
        <h2 className="pc-month-name">{name}</h2>
      </div>
      {places.length > 0 && <PlaceLinks year={year} places={places} />}
    </section>
  )
}

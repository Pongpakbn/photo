'use client'

import Link from 'next/link'
import Icon from '@/components/Icon'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import ThemeHeader from '@/components/ThemeHeader'
import YearTitle from '@/components/YearTitle'
import { MONTHS } from '@/lib/covers'
import { coverPhotoOf } from '@/lib/sort'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { BRAND } from './brand'

const LINKS = { list: 'mz-places', link: 'mz-place', dot: 'th-dot', more: 'th-button th-more' }

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)

  return (
    <main className="th-page">
      <ThemeHeader
        brand={BRAND}
        back={{ href: '/', label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <YearTitle year={year} color={color} />
      <div className="mz-months">
        {MONTHS.map((month) => (
          <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
        ))}
      </div>
    </main>
  )
}

function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]

  return (
    <section className="mz-month" data-month={month} aria-label={name}>
      <h2>{name}</h2>
      {places.length === 0 ? (
        <Link href={`/add?year=${year}&month=${month}`} className="mz-add" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
          <Icon name="plus" />
        </Link>
      ) : (
        <PlaceLinks
          year={year}
          places={places}
          classes={LINKS}
          lead={(place) => {
            const cover = coverPhotoOf(place)
            const url = cover && thumbUrls[cover.id]
            // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
            return <span className="mz-mini">{url && <img src={url} alt="" className="th-cover" />}</span>
          }}
          detail={(place) => <small>{place.photos.length} รูป</small>}
        />
      )}
    </section>
  )
}

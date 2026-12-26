'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import Icon from '@/components/Icon'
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
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { BRAND } from './brand'

const NAMES_ON_PHOTOS = 2 // มากกว่านี้ช่องแคบเกินจะวางชื่อบนภาพ ชื่อย้ายลงเป็นรายการ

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
      <div className="pc-months">
        {MONTHS.map((month) => (
          <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
        ))}
      </div>
    </main>
  )
}

function Picture({ place, thumbUrls }: { place: PlaceWithPhotos; thumbUrls: PhotoUrls }) {
  const cover = coverPhotoOf(place)
  const url = cover && thumbUrls[cover.id]
  // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
  return url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />
}

function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const name = MONTH_NAMES[month - 1]

  return (
    <section className="pc-month" data-month={month} aria-label={name}>
      <h2>{name}</h2>
      {places.length === 0 ? (
        <Link href={`/add?year=${year}&month=${month}`} className="pc-empty" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
          <Icon name="plus" />
        </Link>
      ) : places.length <= NAMES_ON_PHOTOS ? (
        <div className="pc-tiles">
          {places.map((place) => (
            <Link key={place.id} href={`/${year}/${place.id}`}>
              <Picture place={place} thumbUrls={thumbUrls} />
              <span className="pc-plate">
                <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
                <span>{place.name}</span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <>
          <div aria-hidden className="pc-tiles">
            {places.slice(0, STACK_LIMIT).map((place) => (
              <span key={place.id}>
                <Picture place={place} thumbUrls={thumbUrls} />
              </span>
            ))}
          </div>
          <PlaceLinks year={year} places={places} />
        </>
      )}
    </section>
  )
}

'use client'

import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import Icon from '@/components/Icon'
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
      <div className="fm-months">
        {MONTHS.map((month) => (
          <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
        ))}
      </div>
    </main>
  )
}

// เดือนหนึ่งซ้อนภาพสถานที่แนวตั้ง แต่ละภาพเป็นลิงก์ของที่นั้น
function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const [showAll, setShowAll] = useState(false)
  const name = MONTH_NAMES[month - 1]
  const shown = showAll ? places : places.slice(0, STACK_LIMIT)

  return (
    <section className="fm-month" data-month={month} aria-label={name}>
      <h2>{name}</h2>
      {places.length === 0 ? (
        <Link href={`/add?year=${year}&month=${month}`} className="fm-empty" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
          <Icon name="plus" />
        </Link>
      ) : (
        <div className="fm-tiles">
          {shown.map((place) => {
            const cover = coverPhotoOf(place)
            const url = cover && thumbUrls[cover.id]
            return (
              <Link key={place.id} href={`/${year}/${place.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
                <span className="fm-plate">
                  <i aria-hidden className="th-dot fm-dot" style={{ '--c': place.color } as CSSProperties} />
                  <span>{place.name}</span>
                </span>
              </Link>
            )
          })}
          {places.length > STACK_LIMIT && (
            <button type="button" className="th-button th-more" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? 'ย่อรายการ' : `ดูทั้งหมด (${places.length})`}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

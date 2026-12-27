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
import { useIsPhone } from '@/lib/use-media'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { BOOK_HREF } from '@/lib/routes'

const STRIPS = [MONTHS.slice(0, 4), MONTHS.slice(4, 8), MONTHS.slice(8)]
const PHONE_STRIPS = [MONTHS.slice(0, 3), MONTHS.slice(3, 6), MONTHS.slice(6, 9), MONTHS.slice(9)]

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)
  const strips = useIsPhone() ? PHONE_STRIPS : STRIPS

  return (
    <main className="th-page fm-page">
      <ThemeHeader
        back={{ href: BOOK_HREF, label: 'เลือกปี' }}
        actions={onPlay && <SlideshowButton className="th-button" onClick={onPlay} />}
        add={`/add?year=${year}`}
      />
      <div className="fm-table">
        <div className="fm-year">
          <YearTitle year={year} color={color} />
          {/* ฟิล์มเส้นละ 4 เฟรม 12 เดือนเป็นสามเส้น มือถือเส้นละ 3 เฟรม */}
          {strips.map((months) => (
            <div key={months[0]} className="fm-cut">
              <div aria-hidden className="fm-reel" />
              {months.map((month) => (
                <Month key={month} year={year} month={month} places={places.filter((place) => place.month === month)} thumbUrls={thumbUrls} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

// เดือนหนึ่งคือหนึ่งเฟรม หลายที่แบ่งเฟรมกัน ชื่อที่เขียนบนพื้นใต้ฟิล์ม
function Month({ year, month, places, thumbUrls }: { year: number; month: number; places: PlaceWithPhotos[]; thumbUrls: PhotoUrls }) {
  const [showAll, setShowAll] = useState(false)
  const name = MONTH_NAMES[month - 1]
  const named = showAll ? places : places.slice(0, STACK_LIMIT)

  return (
    <section className="fm-month" data-month={month} aria-label={name}>
      <div className="fm-frame">
        <h2 className="fm-print">
          {name}
          <code aria-hidden>{month}A</code>
        </h2>
        {places.length === 0 && (
          <Link href={`/add?year=${year}&month=${month}`} className="fm-empty" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
            <Icon name="plus" />
          </Link>
        )}
        {places.slice(0, STACK_LIMIT).map((place) => {
          const cover = coverPhotoOf(place)
          const url = cover && thumbUrls[cover.id]
          return (
            <Link key={place.id} href={`/${year}/${place.id}`} aria-label={`เดือน${name} เปิด ${place.name}`} className="fm-shot">
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              {url ? <img src={url} alt="" className="th-cover" /> : <span className="th-blank" />}
            </Link>
          )
        })}
        <span aria-hidden className="fm-print">
          <code>▶ {month}</code>
          {month % 2 ? <s /> : <code>VELA 400</code>}
        </span>
        {/* ดินสอไขแดง คนเลือกรูปบนโต๊ะไฟวงเฟรมที่สนใจด้วยดินสอนี้ */}
        {places.length > 0 && (
          <svg aria-hidden viewBox="0 0 150 100" preserveAspectRatio="none" className="fm-ring">
            <path pathLength="1" d="M141 15C104 1 36 1 13 21-5 41-1 78 32 92c37 12 94 8 111-13C157 57 148 22 116 8" />
          </svg>
        )}
      </div>
      <div className="fm-names">
        {named.map((place) => (
          <Link key={place.id} href={`/${year}/${place.id}`} title={place.name}>
            <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
            <span>{place.name}</span>
          </Link>
        ))}
        {places.length > STACK_LIMIT && (
          <button type="button" className="th-button th-more" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            {showAll ? 'ย่อรายการ' : `ดูทั้งหมด (${places.length})`}
          </button>
        )}
      </div>
    </section>
  )
}

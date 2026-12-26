import Link from 'next/link'
import Icon from '@/components/Icon'
import PlaceLinks from '@/components/PlaceLinks'
import SlideshowButton from '@/components/SlideshowButton'
import YearTitle from '@/components/YearTitle'
import { coversOfMonth } from '@/lib/covers'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import { useFocusMonth } from '@/lib/use-focus-month'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import Wall from './Wall'
import { Hanger, Wire } from './Wire'

const MONTHS_PER_ROPE = 6
const TITLE = { wrap: 'pl-intro pl-year-title', button: 'pl-button pl-square', heading: 'pl-year', dot: 'pl-dot', icon: 'pl-ic' }
const PLACES = { list: 'pl-places', link: 'pl-button', dot: 'pl-dot', more: 'pl-button pl-more' }

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  useFocusMonth(year)

  return (
    <Wall back={{ href: '/', label: 'เลือกปี' }} actions={onPlay && <SlideshowButton className="pl-button" onClick={onPlay} />} add={`/add?year=${year}`}>
      <YearTitle year={year} color={color} classes={TITLE} />
      {[0, MONTHS_PER_ROPE].map((first) => (
        <Wire key={first} className="pl-months">
          {Array.from({ length: MONTHS_PER_ROPE }, (_, index) => {
            const value = first + index + 1
            return (
              <Hanger key={value} index={index} at={(index + 0.5) / MONTHS_PER_ROPE} data-month={value}>
                <Month year={year} month={value} places={places.filter((place) => place.month === value)} thumbUrls={thumbUrls} />
              </Hanger>
            )
          })}
        </Wire>
      ))}
    </Wall>
  )
}

type MonthProps = {
  year: number
  month: number
  places: PlaceWithPhotos[]
  thumbUrls: PhotoUrls
}

function Month({ year, month, places, thumbUrls }: MonthProps) {
  const name = MONTH_NAMES[month - 1]

  if (places.length === 0) {
    return (
      <Link href={`/add?year=${year}&month=${month}`} className="pl-empty" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
        <Icon name="plus" className="pl-ic" />
        {name}
      </Link>
    )
  }

  const [front, ...under] = coversOfMonth(places, month)

  return (
    <>
      <div className="pl-stack">
        {/* ใบที่ซ้อนอยู่ข้างใต้เป็นของตกแต่ง กดที่ชื่อด้านล่างเพื่อเปิดแต่ละที่ */}
        {under.map((photo, index) => (
          <span key={photo.id} aria-hidden className={`pl-print pl-under pl-under-${index + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={thumbUrls[photo.id]} alt="" />
          </span>
        ))}
        <Link href={`/${year}/${places[0].id}`} className="pl-print" aria-label={`เดือน${name} เปิด ${places[0].name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
          {front && thumbUrls[front.id] ? <img src={thumbUrls[front.id]} alt="" /> : <span className="pl-blank" />}
          <span className="pl-cap">{name}</span>
        </Link>
      </div>
      <PlaceLinks year={year} places={places} classes={PLACES} />
    </>
  )
}

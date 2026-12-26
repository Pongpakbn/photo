import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, type CSSProperties } from 'react'
import SlideshowButton from '@/components/SlideshowButton'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { YearProps } from '@/lib/themes'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { coversOfMonth, STACK_LIMIT } from './picks'
import Wall, { AddLink, Icon } from './Wall'
import { Hanger, Wire } from './Wire'

const MONTHS_PER_ROPE = 6

export default function Year({ year, color, places, thumbUrls, onPlay }: YearProps) {
  const month = Number(useSearchParams().get('m'))

  // ลิงก์ ?m= (เช่นกลับจากหน้าสถานที่) โฟกัสเดือนนั้น
  useEffect(() => {
    if (!month) return
    const target = document.querySelector<HTMLElement>(`[data-month="${month}"] a`)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  }, [month, year])

  return (
    <Wall
      back={{ href: '/', label: 'เลือกปี' }}
      actions={
        <>
          {onPlay && <SlideshowButton className="pl-button" onClick={onPlay} />}
          <AddLink href={`/add?year=${year}`} />
        </>
      }
    >
      <div className="pl-intro pl-year-title">
        <Link href={`/${year - 1}`} className="pl-button pl-square" aria-label={`ปีก่อน ${year - 1}`}>
          <Icon name="left" />
        </Link>
        <h1 className="pl-year">
          <i aria-hidden className="pl-dot" style={{ '--c': color } as CSSProperties} />
          {year}
        </h1>
        <Link href={`/${year + 1}`} className="pl-button pl-square" aria-label={`ปีถัดไป ${year + 1}`}>
          <Icon name="right" />
        </Link>
      </div>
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
  const [showAll, setShowAll] = useState(false)
  const name = MONTH_NAMES[month - 1]

  if (places.length === 0) {
    return (
      <Link href={`/add?year=${year}&month=${month}`} className="pl-empty" aria-label={`เพิ่มสถานที่ในเดือน${name}`}>
        <Icon name="plus" />
        {name}
      </Link>
    )
  }

  const [front, ...under] = coversOfMonth(places, month)
  const shown = showAll ? places : places.slice(0, STACK_LIMIT)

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
      <div className="pl-places">
        {shown.map((place) => (
          <Link key={place.id} href={`/${year}/${place.id}`} className="pl-button">
            <i aria-hidden className="pl-dot" style={{ '--c': place.color } as CSSProperties} />
            <span>{place.name}</span>
          </Link>
        ))}
        {places.length > STACK_LIMIT && (
          <button type="button" className="pl-button pl-more" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            {showAll ? 'ย่อรายการ' : `ดูทั้งหมด (${places.length})`}
          </button>
        )}
      </div>
    </>
  )
}

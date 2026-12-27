'use client'

import Link from 'next/link'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { STACK_LIMIT } from '@/lib/covers'
import type { PlaceWithPhotos } from '@/lib/store'

type PlaceLinksProps = {
  year: number
  places: PlaceWithPhotos[] // ของเดือนเดียว
  classes?: { list: string; link: string; dot: string; more: string }
  detail?: (place: PlaceWithPhotos) => ReactNode // ต่อท้ายชื่อ เช่นวันแรกของทริปหรือจำนวนรูป
  lead?: (place: PlaceWithPhotos) => ReactNode // นำหน้าชื่อ เช่นภาพเล็ก
}

const BASE = { list: 'th-places', link: 'th-button th-place', dot: 'th-dot', more: 'th-button th-more' }

// ทุกสถานที่ของเดือนเป็นลิงก์แยกกัน เกิน 3 ที่มี "ดูทั้งหมด"
export default function PlaceLinks({ year, places, classes = BASE, detail, lead }: PlaceLinksProps) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? places : places.slice(0, STACK_LIMIT)

  return (
    <div className={classes.list}>
      {shown.map((place) => (
        <Link key={place.id} href={`/${year}/${place.id}`} className={classes.link} title={place.name}>
          {lead?.(place)}
          <i aria-hidden className={classes.dot} style={{ '--c': place.color } as CSSProperties} />
          <span>{place.name}</span>
          {detail?.(place)}
        </Link>
      ))}
      {places.length > STACK_LIMIT && (
        <button type="button" className={classes.more} aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'ย่อรายการ' : `ดูทั้งหมด (${places.length})`}
        </button>
      )}
    </div>
  )
}

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import SlideshowButton from '@/components/SlideshowButton'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { frameRatio, groupByDay, packRows, type DayGroup } from '@/lib/wall'
import Wall, { AddLink, Icon } from './Wall'
import { Hanger, Wire } from './Wire'

const PRINT_EDGE = 18 // ขอบกระดาษซ้ายรวมขวา
const MIN_GAP = 20
const NEAR_MARGIN = '600px 0px' // โหลดรูปของราวที่อยู่ใกล้จอเท่านี้

// ความกว้างของผนังกับความสูงรูป ทุกใบสูงเท่ากัน
function useWallSize() {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ width: number; height: number }>()

  useEffect(() => {
    if (!element) return
    function measure() {
      const height = Math.round(Math.min(210, Math.max(140, window.innerHeight * 0.19)))
      setSize({ width: element!.clientWidth, height })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [element])

  return { element, setElement, size }
}

export default function Place({ place, photos, thumbUrls, onNeedThumbs, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useWallSize()
  const [nearRows, setNearRows] = useState<ReadonlySet<string>>(new Set())

  const widthOf = (photo: ViewPhoto) => Math.round(size!.height * frameRatio(photo.width, photo.height)) + PRINT_EDGE
  const groups = groupByDay(photos).map((group) => ({
    ...group,
    rows: size ? packRows(group.photos, widthOf, size.width, MIN_GAP) : [],
  }))
  const rows = groups.flatMap((group) => group.rows)
  const rowKeys = rows.map((row) => row[0].id).join()
  const neededIds = rows.filter((row) => nearRows.has(row[0].id)).flatMap((row) => row.map((photo) => photo.id))
  const neededKey = neededIds.join()
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

  useEffect(() => {
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) =>
        setNearRows((current) => {
          const next = new Set(current)
          for (const entry of entries) {
            const key = (entry.target as HTMLElement).dataset.row!
            if (entry.isIntersecting) next.add(key)
            else next.delete(key)
          }
          return next
        }),
      { rootMargin: NEAR_MARGIN },
    )
    element.querySelectorAll('[data-row]').forEach((row) => observer.observe(row))
    return () => observer.disconnect()
  }, [element, rowKeys])

  useEffect(() => {
    onNeedThumbs(neededKey ? neededKey.split(',') : [])
  }, [neededKey, onNeedThumbs])

  // สลับมาธีมนี้ขณะเปิดรูปอยู่ เลื่อนไปหารูปนั้น ปิดแล้วจะเห็นและโฟกัสกลับได้
  const toReveal = useRef(viewingPhotoId)
  useEffect(() => {
    if (!element || !rowKeys || !toReveal.current) return
    element.querySelector(`[data-photo-id="${toReveal.current}"]`)?.scrollIntoView({ block: 'center' })
    toReveal.current = undefined
  }, [element, rowKeys])

  return (
    <Wall
      plain
      back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
      actions={
        <>
          <Link href={`/add?id=${place.id}`} className="pl-button">
            แก้ไขเล่มนี้
          </Link>
          {onPlay && <SlideshowButton className="pl-button" onClick={onPlay} />}
          <AddLink href={`/add?year=${place.year}&month=${place.month}`} />
        </>
      }
    >
      <div className="pl-intro">
        <div>
          <small>
            {MONTH_NAMES[place.month - 1]} {place.year} · {photos.length} รูป
          </small>
          <h1>
            <i aria-hidden className="pl-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </h1>
        </div>
        {place.story && <p>{place.story}</p>}
      </div>

      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="pl-photos">
        {groups.map((group) => (
          <section key={group.key} id={`pl-day-${group.key}`} className="pl-day" aria-label={group.label ?? 'รูปทั้งหมด'}>
            {group.label && <h2 tabIndex={-1}>{group.label}</h2>}
            {group.rows.map((row) => (
              <div key={row[0].id} data-row={row[0].id} className="pl-row">
                <Wire>
                  {row.map((photo, index) => (
                    <Hanger key={photo.id} index={numberOf.get(photo.id)!} at={(index + 0.5) / row.length} width={widthOf(photo)}>
                      <button type="button" className="pl-print" data-photo-id={photo.id} onClick={() => onOpenPhoto(photo.id)}>
                        <span className="pl-frame" style={{ height: size!.height }}>
                          {thumbUrls[photo.id] && (
                            // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
                            <img src={thumbUrls[photo.id]} alt="" decoding="async" />
                          )}
                        </span>
                        <span className="pl-caption">{photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}</span>
                        {photo.note && (
                          <span className="note-fold">
                            <span className="sr-only">มีโน้ตหลังรูป</span>
                          </span>
                        )}
                      </button>
                    </Hanger>
                  ))}
                </Wire>
              </div>
            ))}
          </section>
        ))}
      </div>
    </Wall>
  )
}

// ทริปที่เกินหนึ่งวัน กระโดดไปวันอื่นได้จากแถบนี้
function DayJump({ groups }: { groups: DayGroup<ViewPhoto>[] }) {
  function jump(key: string) {
    const section = document.getElementById(`pl-day-${key}`)
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    section?.querySelector('h2')?.focus({ preventScroll: true })
    section?.scrollIntoView({ block: 'start', behavior: isStill ? 'auto' : 'smooth' })
  }

  return (
    <nav aria-label="กระโดดไปวัน" className="pl-jump">
      <Icon name="arrow" />
      {groups.map((group) => (
        <button key={group.key} type="button" className="pl-button pl-chip" onClick={() => jump(group.key)}>
          {group.label}
        </button>
      ))}
    </nav>
  )
}

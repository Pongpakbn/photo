import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import SlideshowButton from '@/components/SlideshowButton'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { frameRatio, groupByDay, packDayRows, type DayGroup } from '@/lib/wall'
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
  // ราวที่อยู่ใกล้จอ พร้อมบอกว่าวัดจากการจัดราวชุดไหน
  const [near, setNear] = useState<{ layout: string; rows: ReadonlySet<string> }>({ layout: '', rows: new Set() })

  const widthOf = (photo: ViewPhoto) => Math.round(size!.height * frameRatio(photo.width, photo.height)) + PRINT_EDGE
  const groups = groupByDay(photos)
  // ราวหนึ่งมีได้หลายวัน แต่ละช่วงคือรูปของวันเดียว key คือ id ของรูปแรกบนราว
  const rows = (size ? packDayRows(groups, widthOf, size.width, MIN_GAP) : []).map((segments) => {
    const rowPhotos = segments.flatMap((segment) => segment.photos)
    return { key: rowPhotos[0].id, segments, photos: rowPhotos }
  })
  const rowKeys = rows.map((row) => row.key).join()
  const isMeasured = near.layout === rowKeys
  const neededIds = rows.filter((row) => near.rows.has(row.key)).flatMap((row) => row.photos.map((photo) => photo.id))
  const neededKey = neededIds.join()
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

  useEffect(() => {
    if (!element) return
    // ครั้งแรก observer แจ้งครบทุกราวพร้อมกัน ชุดนี้จึงใช้ได้ตั้งแต่ครั้งแรกที่แจ้ง
    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = (entry.target as HTMLElement).dataset.row!
          if (entry.isIntersecting) seen.add(key)
          else seen.delete(key)
        }
        setNear({ layout: rowKeys, rows: new Set(seen) })
      },
      { rootMargin: NEAR_MARGIN },
    )
    element.querySelectorAll('[data-row]').forEach((row) => observer.observe(row))
    return () => observer.disconnect()
  }, [element, rowKeys])

  // จัดราวใหม่ (ย่อขยายจอ) แล้วยังไม่ได้วัด ให้คงรูปชุดเดิมไว้ ไม่อย่างนั้นรูปบนจอถูกทิ้งแล้วโหลดซ้ำ
  useEffect(() => {
    if (isMeasured) onNeedThumbs(neededKey ? neededKey.split(',') : [])
  }, [isMeasured, neededKey, onNeedThumbs])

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
        {rows.map((row) => (
          <div key={row.key} data-row={row.key} className={row.segments.some((segment) => segment.isStart && segment.label) ? 'pl-row pl-tagged' : 'pl-row'}>
            <Wire>
              {row.segments.map((segment) => (
                // กล่องของวันไม่มีผลกับการวางบนราว มีไว้บอกโปรแกรมอ่านจอว่ารูปไหนเป็นของวันไหน
                <div key={segment.key} className="pl-segment" role={segment.label ? 'group' : undefined} aria-label={segment.label}>
                  {segment.photos.map((photo, index) => (
                    <Hanger key={photo.id} index={numberOf.get(photo.id)!} at={(row.photos.indexOf(photo) + 0.5) / row.photos.length} width={widthOf(photo)}>
                      {index === 0 && segment.isStart && segment.label && (
                        <h2 id={`pl-day-${segment.key}`} className="pl-day-tag" tabIndex={-1}>
                          {segment.label}
                        </h2>
                      )}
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
                </div>
              ))}
            </Wire>
          </div>
        ))}
      </div>
    </Wall>
  )
}

// ทริปที่เกินหนึ่งวัน กระโดดไปวันอื่นได้จากแถบนี้
function DayJump({ groups }: { groups: DayGroup<ViewPhoto>[] }) {
  function jump(key: string, button: HTMLElement) {
    const label = document.getElementById(`pl-day-${key}`)
    if (!label) return
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // แถบนี้ค้างอยู่ด้านบน มีหลายวันจะสูงหลายบรรทัด เว้นให้พ้นป้ายวัน
    label.style.scrollMarginTop = `${button.closest('nav')!.offsetHeight + 12}px`
    label.focus({ preventScroll: true })
    label.scrollIntoView({ block: 'start', behavior: isStill ? 'auto' : 'smooth' })
  }

  return (
    <nav aria-label="กระโดดไปวัน" className="pl-jump">
      <Icon name="arrow" />
      {groups.map((group) => (
        <button key={group.key} type="button" className="pl-button pl-chip" onClick={(event) => jump(group.key, event.currentTarget)}>
          {group.label}
        </button>
      ))}
    </nav>
  )
}

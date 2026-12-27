import { useCallback, useEffect, useEffectEvent, useState, type CSSProperties } from 'react'
import DayJump from '@/components/DayJump'
import Icon from '@/components/Icon'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { clockTime, countLetters, MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { coverFirst, GAP, insideSpreads, openBook, pageLayout, ROW_GAP, type PageLayout } from './layout'
import { Folio } from './Paper'

const SIDES = ['left', 'right'] as const

// หนังสือเล่มเดียว เปิดทีละหน้าคู่ คู่แรกคือหน้าเปิดเรื่อง: ตัวหนังสือซ้าย รูปปกขวา
export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const [room, setRoom] = useState<{ width: number; height: number }>()
  const measure = useCallback((element: HTMLDivElement) => {
    const observer = new ResizeObserver(() => setRoom({ width: element.clientWidth, height: element.clientHeight }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // จำเป็นรูป ไม่ใช่เลขหน้า ย่อขยายจอแล้วจัดหน้าใหม่ยังอยู่ที่รูปเดิม from คือหน้าที่กำลังพลิกออก
  const [open, setOpen] = useState<{ at?: string; from?: string }>({ at: viewingPhotoId })

  const ordered = coverFirst(photos, place.coverPhotoId)
  const numberOf = new Map(ordered.map((photo, index) => [photo.id, index + 1]))
  const byId = new Map(photos.map((photo) => [photo.id, photo]))
  // มีสองรูปลงหน้าเปิดเรื่องทั้งคู่ ไม่เปิดหน้าคู่ใหม่ให้รูปใบเดียว
  const openers = ordered.slice(0, ordered.length === 2 ? 2 : 1)
  const rest = groupByDay(ordered.slice(openers.length))
  const days = rest.filter(({ label }) => label)
  const dayAt = new Map(days.flatMap((day, index) => day.photos.map((photo) => [photo.id, index] as const)))

  const book = room && openBook(room)
  const spreads: (PageLayout | undefined)[][] = book
    ? [[undefined, pageLayout(openers, book.inner.width, book.inner.height)], ...insideSpreads(rest.flatMap((group) => group.photos), book.inner.width, book.inner.height)]
    : []
  const idsOf = (page?: PageLayout) => page?.rows.flatMap((row) => row.ids) ?? []
  const spreadIds = spreads.map((pages) => pages.flatMap(idsOf))
  const spreadOf = (id?: string) => spreadIds.findIndex((ids) => id !== undefined && ids.includes(id))
  const view = Math.max(0, spreadOf(open.at))
  const from = spreadOf(open.from)
  const isTurning = from >= 0 && from !== view
  const isForward = view > from
  // หน้าก่อนกับหน้าถัดไปวาดรอไว้ พลิกแล้วรูปมาทันที
  const mounted = spreads.map((_, at) => at).filter((at) => Math.abs(at - view) <= 1 || (isTurning && at === from))

  const widthOf = new Map(spreads.flat().flatMap((page) => page?.rows.flatMap((row) => row.ids.map((id, index) => [id, row.widths[index]] as const)) ?? []))
  const neededKey = mounted.flatMap((at) => spreadIds[at]).join()
  const fullKey = mounted
    .flatMap((at) => spreadIds[at])
    .filter((id) => widthOf.get(id)! > THUMB_WIDTH)
    .join()
  useEffect(() => onNeedThumbs(neededKey ? neededKey.split(',') : []), [neededKey, onNeedThumbs])
  useEffect(() => onNeedFull(fullKey ? fullKey.split(',') : []), [fullKey, onNeedFull])

  function turn(to: number) {
    if (to === view || !spreads[to]) return
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setOpen({ at: spreadIds[to][0], from: isStill ? undefined : spreadIds[view][0] })
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (viewingPhotoId || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if ((event.target as Element).closest?.('input, select, textarea, [role="dialog"], dialog')) return
    if (event.key === 'ArrowLeft') turn(view - 1)
    if (event.key === 'ArrowRight') turn(view + 1)
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  const shownDays = spreadIds[view]?.flatMap((id) => dayAt.get(id) ?? []) ?? []

  const page = (layout: PageLayout) => (
    <div className="mz-column" style={{ width: layout.width, gap: ROW_GAP }}>
      {layout.rows.map((row) => (
        <div key={row.ids[0]} className="mz-row" style={{ gap: GAP }}>
          {row.ids.map((id, index) => {
            const photo = byId.get(id)!
            return (
              <PhotoTile
                key={id}
                photo={photo}
                url={fullUrls[id] ?? thumbUrls[id]}
                onOpen={onOpenPhoto}
                className="mz-shot"
                style={{ width: row.widths[index] }}
                frameStyle={{ height: row.height }}
              >
                <Caption photo={photo} number={numberOf.get(id)!} />
              </PhotoTile>
            )
          })}
        </div>
      ))}
    </div>
  )

  return (
    <main className="th-page mz-place">
      <ThemeHeader
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />

      <div ref={measure} className="mz-table">
        {book && (
          <div
            className="mz-book"
            style={{ width: book.width, height: book.height, '--edge': `${book.edge}px`, '--far': `${book.width * 2}px` } as CSSProperties}
            onAnimationEnd={(event) => event.animationName === 'mz-arrive' && setOpen(({ at }) => ({ at }))}
          >
            {mounted.flatMap((at) =>
              SIDES.map((side, index) => {
                const isWaiting = at !== view && !(isTurning && at === from)
                const layout = spreads[at][index]
                const isMoving = isTurning && (side === 'left') !== (isForward === (at === from))
                const move = !isMoving ? undefined : at === from ? 'leave' : at === view ? 'arrive' : undefined
                return (
                  <div
                    key={`${at}-${side}`}
                    className={`mz-page mz-page-${side}`}
                    inert={at !== view}
                    data-waiting={isWaiting || undefined}
                    data-move={move}
                    // หน้าซ้ายใหม่ทับเก่า หน้าขวาเก่าทับใหม่ เหมือนกระดาษที่เย็บเล่ม
                    style={{ zIndex: isWaiting ? 0 : side === 'left' ? at + 1 : spreads.length - at }}
                  >
                    {layout ? (
                      <>
                        <div className="mz-folio mz-days-here">
                          {[...new Set(idsOf(layout).flatMap((id) => dayAt.get(id) ?? []))].map((day) => (
                            <Day key={day} label={days[day].label!} />
                          ))}
                          <span>{at === 0 ? `${MONTH_NAMES[place.month - 1]} ${place.year}` : side === 'left' ? 'Snapsake' : place.name}</span>
                        </div>
                        {page(layout)}
                      </>
                    ) : (
                      <>
                        <Folio left="Snapsake" right={`${photos.length} รูป`} />
                        <div className="mz-opening" style={{ '--letters': countLetters(place.name) } as CSSProperties}>
                          <h1>{place.name}</h1>
                          {place.story && <p className="mz-lead">{place.story}</p>}
                        </div>
                      </>
                    )}
                    <span className="mz-page-number">
                      {at === 0 && side === 'left' && <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />}
                      {at * 2 + index + 2}
                    </span>
                    <span aria-hidden className="mz-page-shade" />
                  </div>
                )
              }),
            )}
          </div>
        )}
      </div>

      {spreads.length > 1 && (
        <div className="mz-turner">
          {days.length > 1 && (
            <DayJump
              groups={days}
              classes={{ nav: 'mz-jump', button: 'th-button th-chip', select: 'th-chip', icon: 'th-ic' }}
              pages={{
                shown: shownDays.length > 0 ? [Math.min(...shownDays), Math.max(...shownDays)] : [0, -1],
                onJump: (to) => turn(spreadOf(days[to].photos[0].id)),
              }}
            />
          )}
          <nav aria-label="พลิกหน้า">
            <button type="button" className="th-button" aria-disabled={view === 0} onClick={() => turn(view - 1)}>
              <Icon name="left" />
              ก่อนหน้า
            </button>
            <span aria-live="polite">
              <span className="sr-only">หน้าคู่ที่ </span>
              {view + 1} / {spreads.length}
            </span>
            <button type="button" className="th-button" aria-disabled={view === spreads.length - 1} onClick={() => turn(view + 1)}>
              ถัดไป
              <Icon name="right" />
            </button>
          </nav>
        </div>
      )}
    </main>
  )
}

// วันของรูปในหน้านี้ เลขใหญ่สีแดงที่หัวหน้า
function Day({ label }: { label: string }) {
  const [date, ...month] = label.split(' ')
  return (
    <h2>
      <b data-word={month.length === 0 || undefined}>{date}</b> {month.join(' ')}
    </h2>
  )
}

function Caption({ photo, number }: { photo: ViewPhoto; number: number }) {
  return (
    <span className="mz-caption">
      <em className="mz-number">{String(number).padStart(2, '0')}</em>{' '}
      {photo.caption} {photo.takenAt && (
        <small>
          <span>{shortDate(photo.takenAt)} ·</span> <span>{clockTime(photo.takenAt)} น.</span>
        </small>
      )}
    </span>
  )
}

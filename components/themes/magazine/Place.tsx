import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { clockTime, countLetters, MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { frameRatio, groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { CAPTION, coverFirst, GAP, insideSpreads, openingBox, ROW_GAP } from './layout'
import { Folio } from './Paper'

const EDGE = 42 // ขอบซ้ายขวาของแต่ละหน้า ต้องตรงกับ .mz-side

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const ordered = coverFirst(photos, place.coverPhotoId)
  const numberOf = new Map(ordered.map((photo, index) => [photo.id, index + 1]))
  const byId = new Map(photos.map((photo) => [photo.id, photo]))
  const screen = size?.viewportHeight ?? 0
  const half = Math.floor((size?.width ?? 0) / 2)
  const width = size ? half - EDGE * 2 : 0 // ที่ลงรูปของหนึ่งหน้า
  // มีสองรูปลงหน้าเปิดเรื่องหน้าละใบ ไม่เปิดหน้าคู่ใหม่ให้รูปใบเดียว
  const openers = size ? ordered.slice(0, ordered.length === 2 ? 2 : 1) : []
  const isPair = openers.length === 2
  const opening = openers.map((photo) => openingBox(photo, width, Math.max(360, screen * (isPair ? 0.5 : 0.7))))
  const groups = groupByDay(ordered.slice(Math.max(1, openers.length)))
  const dayOf = new Map(groups.filter(({ label }) => label).map((group) => [group.photos[0].id, group]))
  const inside = groups.flatMap((group) => group.photos).map((photo) => ({ id: photo.id, ratio: frameRatio(photo.width, photo.height), isStart: dayOf.has(photo.id) }))
  const spreads = size ? insideSpreads(inside, width, Math.max(440, screen * 0.94 - 110)) : []
  const rows = spreads.flatMap(({ pages }) => pages.flat())
  const widths = new Map(rows.flatMap((row) => row.ids.map((id, index) => [id, row.widths[index]] as const)))
  openers.forEach((photo, index) => widths.set(photo.id, opening[index].width))

  useNearPhotos({
    element,
    rows: openers.length > 0 ? [{ key: 'cover', ids: openers.map((photo) => photo.id) }, ...rows.map(({ ids }) => ({ key: ids[0], ids }))] : [],
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, size !== undefined, viewingPhotoId)

  const urlOf = (photo: ViewPhoto) => fullUrls[photo.id] ?? thumbUrls[photo.id]
  const timeOf = (photo: ViewPhoto) => (photo.takenAt ? `${clockTime(photo.takenAt)} น.` : '')
  const issue = `${MONTH_NAMES[place.month - 1]} ${place.year}`
  const tile = (photo: ViewPhoto, box: { width: number; height: number }, date?: string) => (
    <PhotoTile key={photo.id} photo={photo} url={urlOf(photo)} onOpen={onOpenPhoto} className="mz-shot" style={{ width: box.width }} frameStyle={box}>
      <span className="mz-caption" style={{ minHeight: CAPTION }}>
        <em className="mz-number">{String(numberOf.get(photo.id)).padStart(2, '0')}</em>
        <span>
          {photo.caption} <small>{[date, timeOf(photo)].filter(Boolean).join(' · ')}</small>
        </span>
      </span>
    </PhotoTile>
  )
  const opener = (index: number) => tile(openers[index], opening[index], openers[index].takenAt && shortDate(openers[index].takenAt))

  return (
    <main className="th-page">
      <ThemeHeader
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />
      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="mz-story">
        {/* หน้าเปิดเรื่อง: ตัวหนังสือหน้าซ้าย รูปปกหน้าขวา ไม่ตัดรูปและไม่คร่อมสัน */}
        <div className="mz-paper mz-feature" data-row="cover">
          <div className="mz-side mz-feature-copy">
            <Folio left="Snapsake" right={issue} />
            <h1 style={{ '--letters': countLetters(place.name) } as CSSProperties}>{place.name}</h1>
            {place.story && <p className="mz-lead">{place.story}</p>}
            <p className="mz-credit">
              <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
              {photos.length} รูป
            </p>
            {isPair && opener(0)}
          </div>
          <div className="mz-side mz-plate-page" data-pair={isPair || undefined}>
            {openers.length > 0 && opener(openers.length - 1)}
          </div>
        </div>
        {spreads.map((spread, at) => (
          <div key={at} className="mz-paper">
            {spread.pages.map((page, side) => (
              <div key={side} className="mz-side">
                <div className="mz-column" style={{ width: spread.width, gap: ROW_GAP }}>
                  {page.map((row) => (
                    <div key={row.ids[0]} data-row={row.ids[0]} className="mz-row" style={{ gap: GAP }}>
                      {row.ids.map((id, index) => {
                        const day = dayOf.get(id)
                        const [date, ...month] = day?.label?.split(' ') ?? []
                        return (
                          <div key={id} style={{ width: row.widths[index] }}>
                            {/* แถวที่มีวันใหม่ ใบอื่นเว้นที่เท่ากัน ขอบบนของรูปจึงเสมอกัน */}
                            {row.hasDay && (
                              <div className="mz-day-line">
                                {day && (
                                  <h2 id={dayId(day.key)} tabIndex={-1}>
                                    <b data-word={month.length === 0 || undefined}>{date}</b> {month.join(' ')}
                                  </h2>
                                )}
                              </div>
                            )}
                            {tile(byId.get(id)!, { width: row.widths[index], height: row.height })}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
                <p className="mz-foot">
                  {side ? place.name : at * 2 + 4}
                  <span>{side ? at * 2 + 5 : 'Snapsake'}</span>
                </p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  )
}

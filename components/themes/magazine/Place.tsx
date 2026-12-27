import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { clockTime, MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { coverFirst, GAP, layoutSpreads, ratioOf } from './layout'

const EDGE = 30 // ขอบกระดาษแต่ละข้าง ต้องตรงกับ .mz-paper
const WIDE = 2 // กว้างเกินนี้ภาพเปิดเรื่องกินทั้งสองหน้า

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const [cover, ...rest] = coverFirst(photos, place.coverPhotoId)
  const numberOf = new Map([cover, ...rest].filter(Boolean).map((photo, index) => [photo.id, index + 1]))
  const width = size ? size.width - EDGE * 2 : 0
  const screen = size?.viewportHeight ?? 0
  const target = Math.round(Math.min(260, Math.max(150, screen * 0.25)))

  // ภาพเปิดเรื่องอยู่หน้าซ้าย ไม่ข้ามสัน ภาพกว้างมากกินทั้งสองหน้า
  const isWide = cover !== undefined && ratioOf(cover) > WIDE
  const coverHeight = cover && size ? Math.min(Math.max(240, screen * 0.45), (isWide ? width : width / 2 - EDGE) / ratioOf(cover)) : 0
  // ภาพเปิดเรื่องแยกออกไปแล้ว จึงแบ่งวันเฉพาะรูปที่เหลือ
  const groups = groupByDay(rest)
  const spreads = size ? layoutSpreads(groups, width, target) : []
  const rows = spreads.flatMap((spread) => spread.rows)
  const widths = new Map(rows.flatMap((row) => row.items.map((item) => [item.item.id, item.width] as const)))
  if (cover) widths.set(cover.id, coverHeight * ratioOf(cover))
  const nearRows = size
    ? [...(cover ? [{ key: 'cover', ids: [cover.id] }] : []), ...rows.map((row) => ({ key: row.key, ids: row.items.map(({ item }) => item.id) }))]
    : []

  useNearPhotos({
    element,
    rows: nearRows,
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, nearRows.length > 0, viewingPhotoId)

  const tile = (photo: ViewPhoto, height: number, isOpening = false) => {
    const time = photo.takenAt && clockTime(photo.takenAt)
    const when = photo.takenAt && isOpening ? [shortDate(photo.takenAt), time && `${time} น.`].filter(Boolean).join(' · ') : time && `${time} น.`
    return (
      <PhotoTile
        key={photo.id}
        photo={photo}
        url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
        onOpen={onOpenPhoto}
        className={isOpening ? (isWide ? 'mz-shot mz-opening mz-wide' : 'mz-shot mz-opening') : 'mz-shot'}
        style={isOpening ? undefined : { width: ratioOf(photo) * height }}
        frameStyle={{ width: ratioOf(photo) * height, height }}
      >
        <span className="mz-caption">
          <em className="mz-number">{String(numberOf.get(photo.id)).padStart(2, '0')}</em>
          <span>
            {photo.caption}{' '}
            {when && <small>{when}</small>}
          </span>
        </span>
      </PhotoTile>
    )
  }

  return (
    <main className="th-page">
      <ThemeHeader
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />
      <div className="th-place-head">
        <div>
          <small>
            {MONTH_NAMES[place.month - 1]} {place.year} · {photos.length} รูป
          </small>
          <h1>
            <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </h1>
        </div>
        {place.story && <p>{place.story}</p>}
      </div>

      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="mz-story">
        {cover && size && (
          <div className="mz-paper" data-row="cover">
            {tile(cover, coverHeight, true)}
          </div>
        )}
        {spreads.map((spread) => (
          <section key={spread.key} className="mz-paper" aria-labelledby={spread.label ? dayId(spread.day) : undefined}>
            {spread.label && (
              <h2 id={dayId(spread.day)} tabIndex={-1}>
                {spread.label}
              </h2>
            )}
            {spread.rows.map((row) => (
              <div key={row.key} data-row={row.key} className="mz-row" style={{ gap: GAP }}>
                {row.items.map(({ item }) => tile(item, row.height))}
              </div>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}

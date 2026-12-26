import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { coverDate, MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { BRAND } from './brand'
import { coverFirst, layoutRows, ratioOf } from './layout'

const GAP = 24
const COVER_SHARE = 0.62 // ส่วนของความกว้างที่รูปปกใช้ บทความได้ 38%

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const [cover, ...rest] = coverFirst(photos, place.coverPhotoId)
  const numberOf = new Map([cover, ...rest].filter(Boolean).map((photo, index) => [photo.id, index + 1]))
  const maxHeight = Math.round(Math.max(360, (size?.viewportHeight ?? 0) * 0.72))
  const coverRoom = size ? size.width * COVER_SHARE - GAP : 0
  const coverHeight = cover && size ? Math.min(maxHeight, coverRoom / ratioOf(cover)) : 0
  // ปกแยกออกไปแล้ว จึงแบ่งวันเฉพาะรูปที่เหลือ
  const groups = groupByDay(rest)
  const rows = size ? layoutRows(groups, { width: size.width, gap: GAP, maxHeight }) : []
  const nearRows = size
    ? [
        ...(cover ? [{ key: 'cover', ids: [cover.id] }] : []),
        ...rows.map((row) => ({ key: row.key, ids: row.items.map((item) => item.photo.id) })),
      ]
    : []
  const widths = new Map(rows.flatMap((row) => row.items.map((item) => [item.photo.id, item.width] as const)))
  if (cover) widths.set(cover.id, coverHeight * ratioOf(cover))

  useNearPhotos({
    element,
    rows: nearRows,
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, nearRows.length > 0, viewingPhotoId)

  const tile = (photo: ViewPhoto, height: number, width: number, date?: string) => (
    <PhotoTile
      key={photo.id}
      photo={photo}
      url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
      onOpen={onOpenPhoto}
      className="mz-shot"
      style={{ width }}
      frameStyle={{ height }}
    >
      <span className="mz-caption">
        <b>{numberOf.get(photo.id)}</b>
        <span>
          {date && <small>{date} </small>}
          {photo.caption}
        </span>
      </span>
    </PhotoTile>
  )
  const dates = coverDate(photos.map((photo) => photo.takenAt), place.year, place.month)

  return (
    <main className="th-page">
      <ThemeHeader
        brand={BRAND}
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />

      <div ref={setElement} className="mz-story">
        <div className="mz-opening" data-row={cover ? 'cover' : undefined}>
          <article className={place.story ? undefined : 'mz-bare'} style={{ '--c': place.color } as CSSProperties}>
            <small>
              {MONTH_NAMES[place.month - 1]} {place.year}
            </small>
            <h1>{place.name}</h1>
            {place.story ? (
              <p>{place.story}</p>
            ) : (
              <small>
                {dates} · {photos.length} รูป
              </small>
            )}
          </article>
          {cover && size && <div className="mz-hero">{tile(cover, coverHeight, coverHeight * ratioOf(cover), cover.takenAt && shortDate(cover.takenAt))}</div>}
        </div>

        {groups.length > 1 && <DayJump groups={groups} />}

        {rows.map((row) => (
          <div key={row.key} data-row={row.key}>
            {row.label && (
              <h2 id={dayId(row.dayKey!)} className="mz-day" tabIndex={-1}>
                {row.label}
              </h2>
            )}
            <div className={`mz-row mz-${row.align}`} style={{ gap: GAP }}>
              {row.items.map(({ photo, width }) => tile(photo, row.height, width))}
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}

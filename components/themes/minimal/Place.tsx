import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, justifyRows, THUMB_WIDTH } from '@/lib/wall'
import { BRAND } from './brand'

const GAP = 12

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const target = Math.round(Math.min(300, Math.max(170, (size?.viewportHeight ?? 0) * 0.28)))
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))
  const groups = groupByDay(photos)
  const days = groups.map((group) => ({
    ...group,
    rows: (size ? justifyRows(group.photos, (photo) => photo.width / photo.height, size.width, target, GAP) : []).map((row) => ({
      ...row,
      key: row.items[0].item.id,
      ids: row.items.map(({ item }) => item.id),
    })),
  }))
  const rows = days.flatMap((day) => day.rows)
  const widths = new Map(rows.flatMap((row) => row.items.map(({ item, width }) => [item.id, width] as const)))

  useNearPhotos({
    element,
    rows,
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, rows.length > 0, viewingPhotoId)

  return (
    <main className="th-page">
      <ThemeHeader
        brand={BRAND}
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

      <div ref={setElement} className="mn-photos">
        {days.map((day) => (
          <section key={day.key} aria-label={day.label}>
            {day.label && (
              <h2 id={dayId(day.key)} className="mn-day" tabIndex={-1}>
                {day.label}
              </h2>
            )}
            {day.rows.map((row) => (
              <div key={row.key} data-row={row.key} className="th-justified" style={{ gap: GAP }}>
                {row.items.map(({ item: photo, width }) => (
                  // ไม่มีเลขและคำบรรยายใต้รูป ชื่อปุ่มบอกแทน หน้าดูรูปแสดงคำบรรยาย
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                    onOpen={onOpenPhoto}
                    className="th-tile"
                    style={{ width }}
                    frameStyle={{ height: row.height }}
                    label={photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}
                  />
                ))}
              </div>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}

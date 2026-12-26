import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { frameRatio, groupByDay, packDayRows } from '@/lib/wall'
import { BRAND } from './brand'

const PRINT_EDGE = 16 // ขอบกระดาษซ้ายรวมขวา ต้องตรงกับ .pc-print
const GAP = 20

export default function Place({ place, photos, thumbUrls, onNeedThumbs, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const height = Math.round(Math.min(230, Math.max(150, (size?.viewportHeight ?? 0) * 0.22)))
  const widthOf = (photo: ViewPhoto) => Math.round(height * frameRatio(photo.width, photo.height)) + PRINT_EDGE
  const groups = groupByDay(photos)
  const rows = (size ? packDayRows(groups, widthOf, size.width, GAP) : []).map((segments) => {
    const ids = segments.flatMap((segment) => segment.photos.map((photo) => photo.id))
    return { key: ids[0], segments, ids }
  })
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

  useNearPhotos({ element, rows, onNeed: onNeedThumbs })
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

      <div ref={setElement} className="pc-photos">
        {rows.map((row) => (
          <div key={row.key} data-row={row.key} className={row.segments.some((segment) => segment.isStart && segment.label) ? 'pc-row pc-dated' : 'pc-row'} style={{ gap: GAP }}>
            {row.segments.map((segment) => (
              <div key={segment.key} className="pc-segment" style={{ gap: GAP }} role={segment.label ? 'group' : undefined} aria-label={segment.label}>
                {segment.photos.map((photo, index) => (
                  <div key={photo.id} className="pc-slot" style={{ width: widthOf(photo) }}>
                    {index === 0 && segment.isStart && segment.label && (
                      <h2 id={dayId(segment.key)} className="pc-day" tabIndex={-1}>
                        {segment.label}
                      </h2>
                    )}
                    <PhotoTile photo={photo} url={thumbUrls[photo.id]} onOpen={onOpenPhoto} className="pc-print" frameStyle={{ height }}>
                      <span className="pc-caption">
                        <b>{numberOf.get(photo.id)}</b>
                        {photo.caption}
                      </span>
                    </PhotoTile>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  )
}

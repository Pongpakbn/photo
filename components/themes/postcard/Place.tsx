import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { fillHeight, frameRatio, groupByDay, packDayRows, singleRows, THUMB_WIDTH } from '@/lib/wall'

const PRINT_EDGE = 16 // ขอบกระดาษซ้ายรวมขวา ต้องตรงกับ .pc-print
const GAP = 20

export default function Place({ place, photos, thumbUrls, fullUrls, onNeedThumbs, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  // จอแคบเตี้ยลงจนรูป 3:2 ลงแถวละสองใบ
  const pairHeight = (((size?.width ?? 0) - GAP * 3) / 2 - PRINT_EDGE) / 1.5
  const height = Math.round(Math.min(230, pairHeight, Math.max(150, (size?.viewportHeight ?? 0) * 0.22)))
  const widthOf = (photo: ViewPhoto) => Math.round(height * frameRatio(photo.width, photo.height)) + PRINT_EDGE
  const groups = groupByDay(photos)
  // ทุกแถวขยายให้เต็มความกว้าง ยกเว้นแถวสุดท้าย
  function wideRows() {
    const widths = new Map<string, number>()
    const rows = (size ? packDayRows(groups, widthOf, size.width, GAP) : []).map((segments, index, all) => {
      const inRow = segments.flatMap((segment) => segment.photos)
      const ratios = inRow.map((photo) => frameRatio(photo.width, photo.height))
      const rowHeight = index < all.length - 1 ? fillHeight(ratios, size!.width, height, GAP, PRINT_EDGE) : height
      inRow.forEach((photo, at) => widths.set(photo.id, Math.floor(rowHeight * ratios[at])))
      const ids = inRow.map((photo) => photo.id)
      return { key: ids[0], segments, ids, height: rowHeight }
    })
    return { rows, widths }
  }
  const { rows, widths } = useIsPhone() ? singleRows(groups, size?.width ?? 0, PRINT_EDGE, (size?.viewportHeight ?? 0) * 0.72) : wideRows()
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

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
                  <div key={photo.id} className="pc-slot" style={{ width: widths.get(photo.id)! + PRINT_EDGE }}>
                    {index === 0 && segment.isStart && segment.label && (
                      <h2 id={dayId(segment.key)} className="pc-day" tabIndex={-1}>
                        {segment.label}
                      </h2>
                    )}
                    <PhotoTile photo={photo} url={fullUrls[photo.id] ?? thumbUrls[photo.id]} onOpen={onOpenPhoto} className="pc-print" frameStyle={{ height: row.height }}>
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

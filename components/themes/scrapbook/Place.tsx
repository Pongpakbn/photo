import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { GAP, layoutSheets, PRINT_EDGE, SHEET_GAP, SHEET_PAD, tiltOf } from './layout'

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const target = Math.round(Math.min(240, Math.max(150, (size?.viewportHeight ?? 0) * 0.23)))
  const groups = groupByDay(photos)
  const lines = size ? layoutSheets(groups, size.width, target) : []
  const rows = lines.flatMap((line) => line.flatMap((sheet) => sheet.rows))
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))
  const widths = new Map(rows.flatMap((row) => row.items.map(({ item, width }) => [item.id, width] as const)))

  useNearPhotos({
    element,
    rows: rows.map((row) => ({ key: row.key, ids: row.items.map(({ item }) => item.id) })),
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

      <div ref={setElement} className="sb-sheets">
        {lines.map((line) => (
          <div key={line[0].key} className="sb-line" style={{ gap: SHEET_GAP }}>
            {line.map((sheet) => (
              <section
                key={sheet.key}
                className="sb-kraft sb-sheet"
                style={{ width: sheet.width, padding: `12px ${SHEET_PAD}px 14px`, rotate: `${sheet.tilt}deg` }}
                aria-labelledby={sheet.label ? dayId(sheet.key) : undefined}
              >
                {sheet.label && (
                  <h2 id={dayId(sheet.key)} tabIndex={-1}>
                    {sheet.label}
                  </h2>
                )}
                {sheet.rows.map((row) => (
                  <div key={row.key} data-row={row.key} className="sb-row" style={{ gap: GAP }}>
                    {row.items.map(({ item: photo, width }) => (
                      <PhotoTile
                        key={photo.id}
                        photo={photo}
                        url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                        onOpen={onOpenPhoto}
                        className="sb-photo"
                        style={{ width: width + PRINT_EDGE, rotate: `${tiltOf(photo.id)}deg` }}
                        frameClassName="th-frame sb-mount"
                        frameStyle={{ height: row.height + PRINT_EDGE }}
                      >
                        <span className="sb-caption">{photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}</span>
                      </PhotoTile>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>
        ))}
      </div>
    </main>
  )
}

import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { clockTime, countLetters, MONTH_NAMES, shortDate } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { fillDayRows, groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { coverFirst, GAP, openingBox, splitSpreads } from './layout'
import { Folio } from './Paper'

const EDGE = 42 // ขอบกระดาษแต่ละข้าง ต้องตรงกับ .mz-paper

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const [cover, ...rest] = coverFirst(photos, place.coverPhotoId)
  const numberOf = new Map([cover, ...rest].filter(Boolean).map((photo, index) => [photo.id, index + 1]))
  const screen = size?.viewportHeight ?? 0
  const target = Math.round(Math.min(330, Math.max(170, screen * 0.3)))
  const opening = cover && size ? openingBox(cover, size.width, screen) : undefined
  // ภาพเปิดเรื่องแยกออกไปแล้ว จึงแบ่งวันเฉพาะรูปที่เหลือ
  const groups = groupByDay(rest)
  const { rows, widths } = fillDayRows(groups, size ? size.width - EDGE * 2 : 0, target, GAP, 0, 1.9)
  if (cover && opening) widths.set(cover.id, opening.width)

  useNearPhotos({
    element,
    rows: opening ? [{ key: 'cover', ids: [cover.id] }, ...rows] : [],
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, opening !== undefined, viewingPhotoId)

  const urlOf = (photo: ViewPhoto) => fullUrls[photo.id] ?? thumbUrls[photo.id]
  const timeOf = (photo: ViewPhoto) => (photo.takenAt ? `${clockTime(photo.takenAt)} น.` : '')
  const issue = `${MONTH_NAMES[place.month - 1]} ${place.year}`

  return (
    <main className="th-page">
      <ThemeHeader
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />
      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="mz-story">
        {/* หน้าเปิดเรื่อง: รูปปกพิมพ์ชนขอบกระดาษทั้งใบ ไม่ตัด ตัวหนังสืออยู่หน้าซ้าย */}
        <div className="mz-paper mz-feature" data-wide={opening?.isWide || undefined} data-row="cover" style={{ minHeight: opening && !opening.isWide ? opening.height : undefined }}>
          <div className="mz-feature-copy">
            <Folio left="Snapsake" right={issue} />
            <h1 style={{ '--letters': countLetters(place.name) } as CSSProperties}>{place.name}</h1>
            {place.story && <p className="mz-lead">{place.story}</p>}
            <p className="mz-credit">
              <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
              {photos.length} รูป
              {(cover?.caption || cover?.takenAt) && (
                <span>
                  <em>ภาพเปิด</em> {[cover.caption, cover.takenAt && shortDate(cover.takenAt), timeOf(cover)].filter(Boolean).join(' · ')}
                </span>
              )}
            </p>
          </div>
          {cover && opening && (
            <PhotoTile
              photo={cover}
              url={urlOf(cover)}
              onOpen={onOpenPhoto}
              className="mz-shot mz-bleed"
              style={{ width: opening.width }}
              frameStyle={{ width: opening.width, height: opening.height }}
              label={cover.caption || 'ภาพเปิดเรื่อง'}
            />
          )}
        </div>
        {splitSpreads(rows).map((spread, at) => (
          <div key={spread[0].key} className="mz-paper mz-inside">
            {spread.map((row) => (
              <div key={row.key} data-row={row.key} className="mz-row" style={{ gap: GAP }}>
                {row.segments.map((segment) => {
                  const hasDay = segment.isStart && segment.label
                  const [day, ...month] = segment.label?.split(' ') ?? []
                  return (
                    <div key={segment.key} className="mz-day" role={segment.label ? 'group' : undefined} aria-label={segment.label}>
                      {hasDay && (
                        <h2 id={dayId(segment.key)} tabIndex={-1}>
                          <b data-word={month.length === 0 || undefined}>{day}</b> {month.join(' ')}
                        </h2>
                      )}
                      <div className="mz-row" style={{ gap: GAP }}>
                        {segment.photos.map((photo) => {
                          const width = widths.get(photo.id)!
                          return (
                            <PhotoTile key={photo.id} photo={photo} url={urlOf(photo)} onOpen={onOpenPhoto} className="mz-shot" style={{ width }} frameStyle={{ width, height: row.height }}>
                              <span className="mz-caption">
                                <em className="mz-number">{String(numberOf.get(photo.id)).padStart(2, '0')}</em>
                                <span>
                                  {photo.caption} <small>{timeOf(photo)}</small>
                                </span>
                              </span>
                            </PhotoTile>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
            <p className="mz-foot">
              <span>
                {at * 2 + 4} · {place.name}
              </span>
              <span>{at * 2 + 5}</span>
            </p>
          </div>
        ))}
      </div>
    </main>
  )
}

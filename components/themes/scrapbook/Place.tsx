import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { countLetters, MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { fillDayRows, groupByDay, singleRows, THUMB_WIDTH } from '@/lib/wall'
import { attachOf, GAP, LEAF_LEFT, LEAF_RIGHT, PHONE_LEAF, PRINT_EDGE, splitLeaves, tiltOf } from './layout'
import { Clip, Flight, TORN } from './Paper'

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const target = Math.round(Math.min(290, Math.max(160, (size?.viewportHeight ?? 0) * 0.27)))
  const groups = groupByDay(photos)
  const isPhone = useIsPhone()
  const [left, right] = isPhone ? PHONE_LEAF : [LEAF_LEFT, LEAF_RIGHT]
  const inner = size ? size.width - left - right : 0
  const { rows, widths } = isPhone
    ? singleRows(groups, inner, PRINT_EDGE, (size?.viewportHeight ?? 0) * 0.68)
    : fillDayRows(groups, inner, target, GAP, PRINT_EDGE, 1.9)
  const leaves = splitLeaves(rows)
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))
  const days = groups.flatMap((group) => (group.key !== 'manual' && group.key !== 'undated' && group.label) || [])

  useNearPhotos({
    element,
    rows,
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, rows.length > 0, viewingPhotoId)

  const isLong = countLetters(place.story ?? '') > 90 // ยาวเกินที่ว่างข้างตั๋ว ลงบรรทัดเต็มหน้า
  // หน้าแรกของสมุด: ชื่อที่บนกระดาษกราฟฉีก เรื่องเล่าเขียนบนคราฟต์ และตั๋วของทริปนี้
  const head = (
    <div className="sb-head">
      <div className="sb-torn" style={TORN}>
        <div className="sb-graph">
          <h1 style={{ '--letters': countLetters(place.name) } as CSSProperties}>
            <i aria-hidden className="th-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </h1>
          <p>
            {MONTH_NAMES[place.month - 1]} {place.year} · {photos.length} รูป
          </p>
        </div>
        <span aria-hidden className="sb-tape" />
      </div>
      <div className="sb-story">{place.story && !isLong ? <p>{place.story}</p> : <Flight className="sb-doodle" />}</div>
      <div aria-hidden className="sb-ticket">
        <span className="sb-stub">{place.year}</span>
        <span className="sb-ticket-body">
          <small>ตั๋วเดินทาง</small>
          <b style={{ fontSize: `min(1em, ${(140 / countLetters(place.name)).toFixed(1)}cqw)` }}>{place.name}</b>
          <span>
            {days.length > 1 ? `${days[0]} - ${days.at(-1)}` : (days[0] ?? MONTH_NAMES[place.month - 1])}
            <i>No. {String(place.year)}{String(place.month).padStart(2, '0')}</i>
          </span>
        </span>
      </div>
      {isLong && <p className="sb-story-long">{place.story}</p>}
    </div>
  )

  return (
    <main className="th-page">
      <ThemeHeader
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />
      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="sb-sheets">
        {(leaves.length ? leaves : [[]]).map((leaf, at) => (
          <div key={leaf[0]?.key ?? 'empty'} className="sb-kraft sb-sheet" style={{ padding: `26px ${right}px 26px ${left}px` }}>
            <span aria-hidden className="sb-rings" />
            {at === 0 && head}
            {leaf.map((row) => (
              <div key={row.key} data-row={row.key} className={row.segments.some((segment) => segment.isStart && segment.label) ? 'sb-row sb-dated' : 'sb-row'} style={{ gap: GAP }}>
                {row.segments.map((segment) => (
                  <div key={segment.key} className="sb-day" style={{ gap: GAP }} role={segment.label ? 'group' : undefined} aria-label={segment.label}>
                    {segment.photos.map((photo, index) => {
                      const way = attachOf(photo.id)
                      return (
                        <div key={photo.id} className="sb-photo-slot" style={{ width: widths.get(photo.id)! + PRINT_EDGE }}>
                          {index === 0 && segment.isStart && segment.label && (
                            <h2 id={dayId(segment.key)} className="sb-label" tabIndex={-1}>
                              <b>{segment.label}</b>
                            </h2>
                          )}
                          <PhotoTile
                            photo={photo}
                            url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                            onOpen={onOpenPhoto}
                            className="sb-photo"
                            style={{ rotate: `${tiltOf(photo.id)}deg` }}
                            frameClassName={way === 'corner' ? 'th-frame sb-mount' : 'th-frame sb-mount sb-loose'}
                            frameStyle={{ height: row.height + PRINT_EDGE }}
                          >
                            {way === 'clip' ? <Clip /> : way !== 'corner' && <span aria-hidden className="sb-tape" data-way={way} data-ink={numberOf.get(photo.id)! % 3} />}
                            <span className="sb-caption">{photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}</span>
                          </PhotoTile>
                        </div>
                      )
                    })}
                  </div>
                ))}
                {row === rows.at(-1) && <Flight className="sb-doodle sb-doodle-end" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  )
}

import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { clockTime, MONTH_ABBRS, MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, justifyRows, THUMB_WIDTH } from '@/lib/wall'

const PRINT_EDGE = 18 // ขอบกระดาษซ้ายรวมขวา ต้องตรงกับ .tl-shot
const GAP = 20
const DATE_GAP = 28

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const target = Math.round(Math.min(240, Math.max(150, (size?.viewportHeight ?? 0) * 0.23)))
  const dateWidth = Math.round(Math.min(150, Math.max(104, (size?.width ?? 0) * 0.1)))
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))
  const groups = groupByDay(photos)
  const days = groups.map((group) => {
    // เคยลากเรียงเองไม่แบ่งวัน จึงไม่มีช่องวันที่ด้านซ้าย
    const room = (size?.width ?? 0) - (group.label ? dateWidth + DATE_GAP : 0)
    const rows = size ? justifyRows(group.photos, (photo) => photo.width / photo.height, room - PRINT_EDGE, target, GAP + PRINT_EDGE) : []
    return { ...group, rows: rows.map((row) => ({ ...row, key: row.items[0].item.id, ids: row.items.map(({ item }) => item.id) })) }
  })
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

      <div ref={setElement} className="tl-days">
        {days.map((day) => (
          <section key={day.key} className="tl-day" style={{ gap: DATE_GAP }} aria-labelledby={day.label ? dayId(day.key) : undefined}>
            {day.label && <DateLeaf day={day.key} label={day.label} width={dateWidth} />}
            <div className="tl-strips" style={{ gap: GAP }}>
              {day.rows.map((row) => (
                <div key={row.key} data-row={row.key} className="tl-strip" style={{ gap: GAP }}>
                  {row.items.map(({ item: photo, width }) => {
                    const time = photo.takenAt && clockTime(photo.takenAt)
                    return (
                      <PhotoTile
                        key={photo.id}
                        photo={photo}
                        url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                        onOpen={onOpenPhoto}
                        className="tl-shot"
                        style={{ width: width + PRINT_EDGE }}
                        frameStyle={{ height: row.height }}
                      >
                        <span className="tl-caption">
                          {time && <time>{time} น.</time>}{' '}
                          {photo.caption || <span className="sr-only">รูปที่ {numberOf.get(photo.id)}</span>}
                        </span>
                      </PhotoTile>
                    )
                  })}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

// ใบปฏิทินที่ฉีกมาแล้วของวันนั้น ไม่ทราบวันเป็นข้อความเฉยๆ ไม่ใช่ใบเปล่า
function DateLeaf({ day, label, width }: { day: string; label: string; width: number }) {
  const isDated = /^\d{4}-\d\d-\d\d$/.test(day)
  return (
    <h2 id={dayId(day)} tabIndex={-1} className={isDated ? 'tl-date' : 'tl-undated'} style={{ width }}>
      {isDated ? (
        <>
          <span className="sr-only">{label}</span>
          <span aria-hidden className="tl-torn">
            <span>{MONTH_ABBRS[Number(day.slice(5, 7)) - 1]}</span>
            <b>{Number(day.slice(8))}</b>
          </span>
        </>
      ) : (
        label
      )}
    </h2>
  )
}

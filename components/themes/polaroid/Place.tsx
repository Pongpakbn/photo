import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import Icon from '@/components/Icon'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { frameRatio, groupByDay, packDayRows } from '@/lib/wall'
import Wall from './Wall'
import { Hanger, Wire } from './Wire'

const PRINT_EDGE = 18 // ขอบกระดาษซ้ายรวมขวา
const MIN_GAP = 20
const JUMP = { nav: 'pl-jump', button: 'pl-button pl-chip', select: 'pl-chip', icon: 'pl-ic' }

export default function Place({ place, photos, thumbUrls, onNeedThumbs, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const isPhone = useIsPhone()
  const width = size?.width ?? 0
  // ทุกใบสูงเท่ากัน ตามความสูงจอ แท็บเล็ตไม่สูงจนแถวละใบเดียว มือถือตามความกว้าง รูปแนวนอน 3:2 จึงเกือบเต็มราวและแนวตั้งได้แถวละสองใบ
  const height = Math.round(isPhone ? (width * 0.96 - PRINT_EDGE) / 1.5 : Math.min(210, width / 4, Math.max(140, (size?.viewportHeight ?? 0) * 0.19)))
  // จอแคบ รูปกว้างมากเตี้ยลงแทนการล้นราว
  const heightOf = (photo: ViewPhoto) => Math.max(1, Math.min(height, Math.floor((width - PRINT_EDGE) / frameRatio(photo.width, photo.height))))
  const widthOf = (photo: ViewPhoto) => Math.round(heightOf(photo) * frameRatio(photo.width, photo.height)) + PRINT_EDGE
  const groups = groupByDay(photos)
  // ราวหนึ่งมีได้หลายวัน แต่ละช่วงคือรูปของวันเดียว key คือ id ของรูปแรกบนราว
  const rows = (size ? packDayRows(groups, widthOf, size.width, MIN_GAP) : []).map((segments) => {
    const rowPhotos = segments.flatMap((segment) => segment.photos)
    return { key: rowPhotos[0].id, segments, photos: rowPhotos, ids: rowPhotos.map((photo) => photo.id) }
  })
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

  useNearPhotos({ element, rows, onNeed: onNeedThumbs })
  useRevealPhoto(element, rows.length > 0, viewingPhotoId)

  return (
    <Wall
      plain
      back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
      actions={<PlaceActions placeId={place.id} onPlay={onPlay} className="pl-button" />}
      add={`/add?year=${place.year}&month=${place.month}`}
    >
      <div className="pl-intro">
        <div>
          <small>
            {MONTH_NAMES[place.month - 1]} {place.year} · {photos.length} รูป
          </small>
          <h1>
            <i aria-hidden className="pl-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </h1>
        </div>
        {place.story && <p>{place.story}</p>}
      </div>

      {groups.length > 1 && <DayJump groups={groups} classes={JUMP} icon={<Icon name="arrow" className="pl-ic" />} />}

      <div ref={setElement} className="pl-photos">
        {rows.map((row) => (
          <div key={row.key} data-row={row.key} className={row.segments.some((segment) => segment.isStart && segment.label) ? 'pl-row pl-tagged' : 'pl-row'}>
            <Wire>
              {row.segments.map((segment) => (
                // กล่องของวันไม่มีผลกับการวางบนราว มีไว้บอกโปรแกรมอ่านจอว่ารูปไหนเป็นของวันไหน
                <div key={segment.key} className="pl-segment" role={segment.label ? 'group' : undefined} aria-label={segment.label}>
                  {segment.photos.map((photo, index) => (
                    <Hanger key={photo.id} index={numberOf.get(photo.id)!} at={(row.photos.indexOf(photo) + 0.5) / row.photos.length} width={widthOf(photo)}>
                      {index === 0 && segment.isStart && segment.label && (
                        <h2 id={dayId(segment.key)} className="pl-day-tag" tabIndex={-1}>
                          {segment.label}
                        </h2>
                      )}
                      <PhotoTile
                        photo={photo}
                        url={thumbUrls[photo.id]}
                        onOpen={onOpenPhoto}
                        className="pl-print"
                        frameClassName="pl-frame"
                        frameStyle={{ height: heightOf(photo) }}
                      >
                        <span className="pl-caption">{photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}</span>
                      </PhotoTile>
                    </Hanger>
                  ))}
                </div>
              ))}
            </Wire>
          </div>
        ))}
      </div>
    </Wall>
  )
}

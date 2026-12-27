import { useState, type CSSProperties, type KeyboardEvent, type UIEvent } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import Icon from '@/components/Icon'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps, ViewPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { frameRatio, groupByDay, MAX_RATIO } from '@/lib/wall'
import { useWheelSideways } from '@/lib/wheel-sideways'

const SLIDER_FROM = 9 // เกิน 8 รูปจึงมีแถบเลื่อน
const PHONE_EDGE = 34 // ขอบฟิล์มที่มีรูหนามเตย ข้างละเท่านี้ ตรงกับ .fm-strip บนมือถือ

export default function Place({ place, photos, thumbUrls, fullUrls, onNeedThumbs, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element: strip, setElement, size } = useBoxSize()
  const [current, setCurrent] = useState(0)
  const isPhone = useIsPhone() // มือถือฟิล์มตั้งตรง เลื่อนลงไปกับหน้า
  const boxWidth = size?.width || Infinity // ยังไม่ได้วัดจอ ใช้ความสูงขั้นต่ำไปก่อน รูปจะได้ไม่กว้างศูนย์
  const viewportHeight = size?.viewportHeight ?? 0
  function sizeOf(photo: ViewPhoto) {
    const ratio = frameRatio(photo.width, photo.height)
    // จอแคบเตี้ยลงจนรูปแนวนอนเห็นครบทั้งใบ
    const height = isPhone
      ? Math.min((boxWidth - PHONE_EDGE * 2) / ratio, Math.max(320, viewportHeight * 0.72))
      : Math.min(460, (boxWidth * 0.88) / MAX_RATIO, Math.max(220, viewportHeight * 0.5))
    return { width: Math.round(height * ratio), height: Math.round(height) }
  }
  const groups = groupByDay(photos)
  const rows = size ? photos.map((photo) => ({ key: photo.id, ids: [photo.id] })) : []
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))

  // รูปย่อเผื่อสองข้างจอ รูปเต็มเฉพาะเฟรมที่เห็นกับข้างละ 2 ใบ
  useNearPhotos({ element: strip, rows, onNeed: onNeedThumbs, margin: isPhone ? '900px 0px' : '0px 900px', isScroller: !isPhone })
  useNearPhotos({ element: strip, rows, onNeed: onNeedFull, margin: '0px', isScroller: !isPhone, extraRows: 2 })
  useRevealPhoto(strip, rows.length > 0, viewingPhotoId)
  useWheelSideways(isPhone ? null : strip)

  const frameAt = (index: number) => strip?.querySelectorAll<HTMLElement>('[data-photo-id]')[index]

  function show(index: number) {
    const to = Math.min(photos.length - 1, Math.max(0, index))
    setCurrent(to)
    frameAt(to)?.scrollIntoView({ inline: 'center', block: isPhone ? 'center' : 'nearest' })
  }

  function onKeyDown(event: KeyboardEvent) {
    if (viewingPhotoId || event.altKey || event.ctrlKey || event.metaKey) return
    const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: photos.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    show(to)
    frameAt(Math.min(photos.length - 1, Math.max(0, to)))?.focus({ preventScroll: true })
  }

  // เลื่อนด้วยวิธีใดก็ตาม ตัวเลข "รูปที่" ตามเฟรมที่อยู่กลางจอ
  function onScroll(event: UIEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const middle = box.left + box.width / 2
    const frames = [...event.currentTarget.querySelectorAll('[data-row]')]
    const index = frames.findIndex((frame) => frame.getBoundingClientRect().right >= middle)
    if (index >= 0) setCurrent(index)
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
            <i aria-hidden className="th-dot fm-dot" style={{ '--c': place.color } as CSSProperties} />
            {place.name}
          </h1>
        </div>
        {place.story && <p>{place.story}</p>}
      </div>

      {groups.length > 1 && <DayJump groups={groups} scroll={isPhone ? undefined : { block: 'nearest', inline: 'start' }} />}

      <div ref={setElement} className="fm-strip" role="group" aria-label="ม้วนฟิล์ม" tabIndex={0} onKeyDown={onKeyDown} onScroll={onScroll}>
        {size &&
          groups.map((group) =>
            group.photos.map((photo, index) => (
              <div key={photo.id} data-row={photo.id} className="fm-cell">
                <div className="fm-edge">
                  {index === 0 && group.label && (
                    <h2 id={dayId(group.key)} tabIndex={-1}>
                      {group.label}
                    </h2>
                  )}
                </div>
                <PhotoTile
                  photo={photo}
                  url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                  onOpen={onOpenPhoto}
                  className="th-tile"
                  style={{ width: sizeOf(photo).width }}
                  frameStyle={{ height: sizeOf(photo).height }}
                >
                  <span className="th-caption">
                    <span className="fm-no">{numberOf.get(photo.id)}</span>
                    {photo.caption}
                  </span>
                  {/* ข้อความสำหรับโปรแกรมอ่านจออยู่ใน PhotoTile แล้ว */}
                  {photo.note && (
                    <span aria-hidden className="fm-note" title="มีโน้ตหลังรูป">
                      <Icon name="note" />
                    </span>
                  )}
                </PhotoTile>
              </div>
            )),
          )}
      </div>

      {photos.length >= SLIDER_FROM && !isPhone && (
        <div className="fm-slider">
          <input
            type="range"
            min={1}
            max={photos.length}
            value={current + 1}
            aria-label="เลื่อนฟิล์ม"
            aria-valuetext={`รูปที่ ${current + 1} จาก ${photos.length}`}
            onChange={(event) => show(Number(event.target.value) - 1)}
          />
          <span>
            รูปที่ {current + 1} จาก {photos.length}
          </span>
        </div>
      )}
    </main>
  )
}

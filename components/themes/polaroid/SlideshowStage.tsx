// ฉากฉายรูปของธีมโพลารอยด์: กล้องเคลื่อนเหนือโต๊ะ การ์ดตกลงมาทีละใบ ต้นแบบคือ docs/design/slideshow.html#pol
// ตำแหน่ง จังหวะ และกล้องคิดใน lib/slideshow-table.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import type { Slide } from '@/lib/slideshow'
import { segmentAt } from '@/lib/slideshow-timeline'
import { buildTableScene, cameraAt, cardPose, drawnTables, viewOf, type TableCard } from '@/lib/slideshow-table'
import type { StageProps } from '@/lib/themes'
import { clockTime, countLetters, longDate, shortDate } from '@/lib/thai-date'

const GRAIN = 300 // ขนาดลายพื้นโต๊ะหนึ่งแผ่น (px)

const units = (value: number) => `calc(var(--u) * ${value})`
const clamp = (x: number) => Math.min(1, Math.max(0, x))

function TitleFace({ slide }: { slide: Slide }) {
  // ชื่อยาวย่อตัวอักษรให้พอดีการ์ด
  const size = Math.min(17, 108 / countLetters(slide.placeName))
  return (
    <div className="pl-show-face pl-show-name" style={{ '--c': slide.color } as CSSProperties}>
      <b style={{ fontSize: units(size) }}>{slide.placeName}</b>
      <i>{slide.placeDates}</i>
      {slide.placeStory && <em>{slide.placeStory}</em>}
    </div>
  )
}

function PhotoFace({ slide, card, url }: { slide: Slide; card: TableCard; url?: string }) {
  const time = slide.takenAt && clockTime(slide.takenAt)
  return (
    <div className="pl-show-face">
      <div
        className="pl-show-pic"
        style={{ left: units((card.w - card.pic.w) / 2), width: units(card.pic.w), height: units(card.pic.h) }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
      </div>
      <div className="pl-show-cap">
        {slide.caption && <span className="pl-show-caption">{slide.caption}</span>}
        {time && <span className="pl-show-time">{time} น.</span>}
      </div>
      {card.isNewDay && <span className="pl-show-day">{shortDate(slide.takenAt!)}</span>}
    </div>
  )
}

function BackFace({ slide, card }: { slide: Slide; card: TableCard }) {
  const time = slide.takenAt && clockTime(slide.takenAt)
  const line = slide.note!.length > 90 ? 6.6 : 9 // โน้ตยาวใช้ตัวเล็กลง ยังเกินก็ตัดด้วยจุดไข่ปลา
  const top = Math.min(18, card.h * 0.22) // การ์ดเตี้ยของรูปพาโนรามาเว้นหัวน้อยลง
  return (
    <div className="pl-show-face pl-show-back" style={{ paddingTop: units(top), '--line': units(line) } as CSSProperties}>
      <p style={{ WebkitLineClamp: Math.max(1, Math.floor((card.h - top - 9) / line)) }}>{slide.note}</p>
      {slide.takenAt && (
        <small>
          {longDate(slide.takenAt)}
          {time && ` เวลา ${time} น.`}
        </small>
      )}
    </div>
  )
}

// GPU คอมไพล์ shader ตอนเจอของแบบใหม่ครั้งแรก ถ้าเกิดกลางการเคลื่อนไหวจะค้างราว 0.1 วินาที
// จึงวาดการ์ดทุกแบบแทบโปร่งใสไว้ตั้งแต่ฉากเปิดซึ่งภาพยังนิ่ง โครงเลเยอร์ (เอียง โปร่ง พลิก) ต้องเหมือนการ์ดจริง
// ใช้ข้อความหลอก ไม่มีข้อความของผู้ใช้
function Rehearsal({ url }: { url?: string }) {
  const card = { width: units(100), height: units(79), opacity: 0.9 }
  const tilt = { transform: 'rotate(3deg) scale(1.01)' }
  return (
    <>
      <div className="pl-show-card" style={card}>
        <div className="pl-show-shade" style={tilt} />
        <div className="pl-show-flip" style={tilt}>
          <div className="pl-show-face pl-show-name">
            <b style={{ fontSize: units(17) }}>ซ้อม</b>
            <i>ซ้อม</i>
            <em>ซ้อม</em>
          </div>
        </div>
      </div>
      <div className="pl-show-card" style={card}>
        <div className="pl-show-shade" style={tilt} />
        <div className="pl-show-flip" style={tilt}>
          <div className="pl-show-face">
            <div className="pl-show-pic" style={{ left: units(4), width: units(92), height: units(61) }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              {url && <img src={url} alt="" />}
            </div>
            <div className="pl-show-cap">
              <span className="pl-show-caption">ซ้อม</span>
              <span className="pl-show-time">00:00</span>
            </div>
            <span className="pl-show-day">ซ้อม</span>
          </div>
        </div>
      </div>
      <div className="pl-show-card" style={card}>
        <div className="pl-show-shade" style={tilt} />
        <div className="pl-show-flip" style={{ transform: 'rotate(3deg) scale(1.1) perspective(1600px) rotateY(150deg)' }}>
          <div className="pl-show-face" />
          <div className="pl-show-face pl-show-back" style={{ paddingTop: units(18), '--line': units(9) } as CSSProperties}>
            <p>ซ้อม</p>
            <small>ซ้อม</small>
          </div>
        </div>
      </div>
    </>
  )
}

export default function SlideshowStage({ slides, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildTableScene(slides), [slides])
  const [drawn, setDrawn] = useState<number[]>(() => (scene.tables.length > 1 ? [0, 1] : [0]))
  const cards = useRef(new Map<TableCard['segment'], HTMLDivElement>())
  const stage = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const rehearsal = useRef<HTMLDivElement>(null)
  const grain = useRef<HTMLDivElement>(null)
  const intro = useRef<HTMLDivElement>(null)

  // การ์ดที่ยังวางอยู่บนโต๊ะต้องมีรูปย่อ แม้จะผ่านใบนั้นไปไกลแล้ว
  // ถือของโต๊ะก่อนหน้าไว้อีกโต๊ะ กดย้อนข้ามโต๊ะจะได้ไม่เห็นการ์ดเปล่า
  useEffect(() => {
    const held = scene.tables.slice(Math.max(0, drawn[0] - 1), drawn[drawn.length - 1] + 1)
    onNeedThumbs(held.flatMap((table) => table.cards.flatMap((card) => (card.isTitle ? [] : slides[card.slide].photoId))))
  }, [drawn, scene, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      const wanted = drawnTables(scene, time)
      // ต้องมีการ์ดในเฟรมนี้เลย ไม่งั้นกดข้ามไปโต๊ะอื่นแล้วเห็นโต๊ะเปล่าหนึ่งเฟรม
      if (wanted.join() !== drawn.join()) flushSync(() => setDrawn(wanted))

      const view = viewOf(window.innerWidth, window.innerHeight)
      const { width, height, unit } = view
      const { x, y, zoom, rotate } = cameraAt(scene, time, view)
      stage.current!.style.setProperty('--u', `${unit}px`)
      const board = world.current!
      board.style.transform = `translate(${width / 2}px,${height / 2}px) scale(${zoom}) rotate(${rotate}deg) translate(${-x * unit}px,${-y * unit}px)`
      grain.current!.style.transform = `translate(${-(x * unit * zoom) % GRAIN}px,${-(y * unit * zoom) % GRAIN}px)`

      const { segments } = scene.timeline
      const opening = segmentAt(scene.timeline, time) === 0
      intro.current!.style.opacity = String(opening ? clamp(time / 0.5) * clamp((segments[0].duration - time) / 0.4) : 0)
      rehearsal.current!.style.display = opening ? '' : 'none'

      for (const at of wanted) {
        for (const card of scene.tables[at].cards) {
          const element = cards.current.get(card.segment)
          if (!element) continue
          // ไฟล์สำรองที่นำเข้าอาจมีโน้ตเป็นข้อความว่าง ต้องไม่พลิกไปหลังการ์ดที่ไม่มี
          const hasNote = !card.isTitle && Boolean(slides[card.slide].note)
          const { opacity, up, side, rotate: tilt, turn } = cardPose(card, segments[card.segment], time, hasNote)
          element.style.visibility = opacity === 0 ? 'hidden' : ''
          element.style.opacity = String(opacity)
          element.style.transform = `translate(${(card.x - card.w / 2) * unit}px,${(card.y - card.h / 2) * unit}px)`
          const [shade, flip] = element.children as unknown as HTMLElement[]
          shade.style.transform = `translate(${(up * 22 + 0.5) * unit}px,${(up * 30 + 0.9) * unit}px) rotate(${tilt}deg) scale(${1 + up * 0.3})`
          shade.style.opacity = String(0.42 - up * 0.3)
          const lift = Math.sin((turn * Math.PI) / 180)
          flip.style.transform =
            `translate(${-up * 8 * unit * side}px,${-up * 26 * unit}px) rotate(${tilt}deg) scale(${1 + up * 0.75 + lift * 0.1})` +
            (turn ? ` perspective(${160 * unit}px) rotateY(${turn}deg)` : '')
        }
      }
    },
  }))

  const places = new Set(slides.map((slide) => slide.placeId)).size

  return (
    <div ref={stage} className="pl-show">
      <div ref={grain} className="pl-show-grain" />
      <div className="pl-show-sun" />
      <div ref={world} className="pl-show-world">
        {drawn.flatMap((at) =>
          scene.tables[at].cards.map((card) => {
            const slide = slides[card.slide]
            return (
              <div
                key={card.segment}
                ref={(element) => {
                  cards.current.set(card.segment, element!)
                  return () => void cards.current.delete(card.segment)
                }}
                className="pl-show-card"
                style={{ width: units(card.w), height: units(card.h), visibility: 'hidden' }}
              >
                <div className="pl-show-shade" />
                <div className="pl-show-flip">
                  {card.isTitle ? <TitleFace slide={slide} /> : <PhotoFace slide={slide} card={card} url={urls[slide.photoId]} />}
                  {!card.isTitle && slide.note && <BackFace slide={slide} card={card} />}
                </div>
              </div>
            )
          }),
        )}
      </div>
      <div ref={rehearsal} aria-hidden className="pl-show-rehearsal">
        <Rehearsal url={urls[slides[0].photoId]} />
      </div>
      <div ref={intro} className="pl-show-year" style={{ opacity: 0 }}>
        <b>{slides[0].year}</b>
        <span>
          {places > 1 && `${places} สถานที่ `}
          {slides.length} รูป
        </span>
      </div>
    </div>
  )
}

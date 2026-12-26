// ฉากฉายรูปของธีมโพลารอยด์: กล้องเคลื่อนเหนือโต๊ะ การ์ดตกลงมาทีละใบ ต้นแบบคือ docs/design/slideshow.html#pol
// ตำแหน่ง จังหวะ และกล้องคิดใน lib/slideshow-table.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import type { Slide } from '@/lib/slideshow'
import { segmentAt } from '@/lib/slideshow-timeline'
import { endPiles, endPose, soft } from '@/lib/slideshow-piles'
import { buildTableScene, cameraAt, cardPose, drawnTables, lerp, viewOf, type TableCard } from '@/lib/slideshow-table'
import type { StageProps } from '@/lib/themes'
import { clockTime, countLetters, longDate, MONTH_ABBRS, shortDate } from '@/lib/thai-date'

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

function PhotoFace({ slide, card, url }: { slide: Slide; card: Pick<TableCard, 'w' | 'pic'> & { isNewDay?: boolean }; url?: string }) {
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
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  // ถึงโต๊ะสุดท้ายแล้วค่อยวาดกองของฉากจบรอไว้ ถึงเวลาจะได้ไม่ค้าง
  const lastTable = scene.tables.length - 1
  const isNearEnd = drawn.includes(lastTable)
  const end = useMemo(() => (isNearEnd ? endPiles(scene, slides, viewOf(size.width, size.height)) : undefined), [isNearEnd, scene, slides, size])
  const cards = useRef(new Map<TableCard['segment'], HTMLDivElement>())
  const stage = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const rehearsal = useRef<HTMLDivElement>(null)
  const grain = useRef<HTMLDivElement>(null)
  const intro = useRef<HTMLDivElement>(null)
  const heap = useRef<HTMLDivElement>(null)
  const tapes = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLParagraphElement>(null)

  // การ์ดที่ยังวางอยู่บนโต๊ะต้องมีรูปย่อ แม้จะผ่านใบนั้นไปไกลแล้ว
  // ถือของโต๊ะก่อนหน้าไว้อีกโต๊ะ กดย้อนข้ามโต๊ะจะได้ไม่เห็นการ์ดเปล่า
  useEffect(() => {
    const held = scene.tables.slice(Math.max(0, drawn[0] - 1), drawn[drawn.length - 1] + 1)
    const onTables = held.flatMap((table) => table.cards.flatMap((card) => (card.isTitle ? [] : slides[card.slide].photoId)))
    const inPiles = end?.piles.flatMap((pile) => pile.cards.map((card) => slides[card.slide].photoId)) ?? []
    onNeedThumbs([...onTables, ...inPiles])
  }, [drawn, scene, slides, end, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      const wanted = drawnTables(scene, time)
      // ต้องมีการ์ดในเฟรมนี้เลย ไม่งั้นกดข้ามไปโต๊ะอื่นแล้วเห็นโต๊ะเปล่าหนึ่งเฟรม
      const { innerWidth: width, innerHeight: height } = window
      if (wanted.join() !== drawn.join() || width !== size.width || height !== size.height) {
        flushSync(() => {
          setDrawn(wanted)
          setSize({ width, height })
        })
      }

      const view = viewOf(width, height)
      const { unit } = view
      const { segments } = scene.timeline
      const index = segmentAt(scene.timeline, time)
      const start = cameraAt(scene, time, view)
      const pose = end && segments[index].kind === 'end' ? endPose(scene, end, view, time - segments[index].at) : undefined
      const { x, y, zoom, rotate } = pose?.camera ?? start
      stage.current!.style.setProperty('--u', `${unit}px`)
      const board = world.current!
      board.style.transform = `translate(${width / 2}px,${height / 2}px) scale(${zoom}) rotate(${rotate}deg) translate(${-x * unit}px,${-y * unit}px)`
      // ฉากจบซูมออกไกล ลายโต๊ะเลื่อนตามจุดที่กล้องเริ่มลอย ไม่งั้นลายวิ่งเร็วจนลายตา
      const drift = pose?.centres[pose.centres.length - 1] ?? { x: width / 2, y: height / 2 }
      const grainX = drift.x - width / 2 - start.x * unit * start.zoom
      const grainY = drift.y - height / 2 - start.y * unit * start.zoom
      grain.current!.style.transform = `translate(${grainX % GRAIN}px,${grainY % GRAIN}px)`

      const opening = index === 0
      intro.current!.style.opacity = String(opening ? clamp(time / 0.5) * clamp((segments[0].duration - time) / 0.4) : 0)
      rehearsal.current!.style.display = opening ? '' : 'none'

      const [boxLeft, boxTop, boxRight, boxBottom] = scene.tables[lastTable].box
      const middle = { x: (boxLeft + boxRight) / 2, y: (boxTop + boxBottom) / 2 }
      const piled = new Map(end?.piles[end.piles.length - 1].cards.map((card) => [card.slide, card]))
      for (const at of wanted) {
        for (const card of scene.tables[at].cards) {
          const element = cards.current.get(card.segment)
          if (!element) continue
          // ไฟล์สำรองที่นำเข้าอาจมีโน้ตเป็นข้อความว่าง ต้องไม่พลิกไปหลังการ์ดที่ไม่มี
          const hasNote = !card.isTitle && Boolean(slides[card.slide].note)
          const { opacity, up, side, rotate: tilt, turn } = cardPose(card, segments[card.segment], time, hasNote)
          // ฉากจบ การ์ดของโต๊ะสุดท้ายเลื่อนมารวมเป็นกอง การ์ดชื่อสอดเข้าใต้กองแล้วจางหาย
          const gather = pose?.gather ?? 0
          const spot = end && pose && (piled.get(card.slide) ?? end.piles[end.piles.length - 1].cards[0])
          const left = spot ? lerp(card.x, middle.x + spot.x, gather) : card.x
          const top = spot ? lerp(card.y, middle.y + spot.y, gather) : card.y
          const lean = spot ? (spot.rot - card.rot) * gather : 0
          element.style.setProperty('--day', String(1 - gather)) // กองอื่นไม่มีป้ายวัน
          element.style.visibility = opacity === 0 ? 'hidden' : ''
          element.style.opacity = String(card.isTitle ? opacity * (1 - soft((gather - 0.82) / 0.18)) : opacity)
          element.style.transform = `translate(${(left - card.w / 2) * unit}px,${(top - card.h / 2) * unit}px) rotate(${lean}deg)`
          const [shade, flip] = element.children as unknown as HTMLElement[]
          shade.style.transform = `translate(${(up * 22 + 0.5) * unit}px,${(up * 30 + 0.9) * unit}px) rotate(${tilt}deg) scale(${1 + up * 0.3})`
          shade.style.opacity = String(0.42 - up * 0.3)
          const lift = Math.sin((turn * Math.PI) / 180)
          flip.style.transform =
            `translate(${-up * 8 * unit * side}px,${-up * 26 * unit}px) rotate(${tilt}deg) scale(${1 + up * 0.75 + lift * 0.1})` +
            (turn ? ` perspective(${160 * unit}px) rotateY(${turn}deg)` : '')
        }
      }

      ;[...(heap.current?.children ?? [])].forEach((element, at) => {
        const { style } = element as HTMLElement
        const centre = pose?.centres[at] ?? { x: width / 2, y: height / 2 }
        style.opacity = pose ? '1' : '0.004' // วาดรอไว้ก่อน 0 เบราว์เซอร์ไม่วาด
        style.transform = `translate(${centre.x}px,${centre.y}px) scale(${pose?.zoom ?? 1})`
      })
      ;[...(tapes.current?.children ?? [])].forEach((element, at) => {
        const pile = end?.piles[at]
        if (!pile) return // เฟรมที่ flushSync เพิ่งสร้างป้าย ค่า end ในฟังก์ชันนี้ยังเป็นของรอบก่อน เฟรมถัดไปจึงวาด
        const { style } = element as HTMLElement
        const stuck = pose?.tapes[at] ?? 0
        style.opacity = String(stuck)
        style.transform = `translate(${-100 * pile.tape.anchor}%,${(stuck - 1) * 10}px) rotate(${pile.tape.rot}deg) scale(${1.18 - 0.18 * stuck})`
      })
      summary.current!.style.opacity = String(pose?.summary ?? 0)
      summary.current!.style.visibility = pose ? '' : 'hidden' // โปรแกรมอ่านหน้าจอไม่อ่านสรุปก่อนจบ
    },
  }))

  const places = new Set(slides.map((slide) => slide.placeId)).size

  return (
    <div ref={stage} className="pl-show">
      <div ref={grain} className="pl-show-grain" />
      <div className="pl-show-sun" />
      {end && (
        // กองสุดท้ายคือการ์ดจริงบนโต๊ะสุดท้าย จึงไม่อยู่ในนี้
        <div ref={heap} aria-hidden style={{ '--u': `${end.unit}px` } as CSSProperties}>
          {end.piles.slice(0, -1).map((pile) => (
            <div key={pile.slide} className="pl-show-pile" style={{ opacity: 0.004 }}>
              {pile.cards.map((card) => (
                <div
                  key={card.slide}
                  className="pl-show-piled"
                  style={{
                    left: units(card.x - card.w / 2),
                    top: units(card.y - card.h / 2),
                    width: units(card.w),
                    height: units(card.h),
                    transform: `rotate(${card.rot}deg)`,
                  }}
                >
                  <PhotoFace slide={slides[card.slide]} card={card} url={urls[slides[card.slide].photoId]} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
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
      {end && (
        <div ref={tapes} aria-hidden style={{ fontSize: end.font }}>
          {end.piles.map(({ slide: at, tape }) => {
            const slide = slides[at]
            const day = slide.takenAt && shortDate(slide.takenAt)
            const isByTable = places === 1 && end.piles.length > 1 // ที่เดียวหลายโต๊ะ ป้ายบอกวันแทนชื่อที่ซ้ำกัน
            return (
              <div
                key={at}
                className="pl-show-tape"
                style={{ left: tape.x, top: tape.y, maxWidth: tape.width, opacity: 0, display: isByTable && !day ? 'none' : undefined }}
              >
                {isByTable ? day : slide.placeName}
                {!isByTable && <small>{MONTH_ABBRS[slide.month - 1]}</small>}
              </div>
            )
          })}
        </div>
      )}
      <p ref={summary} className="pl-show-summary" style={{ opacity: 0, visibility: 'hidden' }}>
        <b>{places > 1 ? slides[0].year : slides[0].placeName}</b>
        {places > 1 && `${places} สถานที่ `}
        {slides.length} รูป
      </p>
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

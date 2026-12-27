// ฉากฉายรูปของธีมโปสการ์ด ท่าและเส้นเวลาคิดใน lib/slideshow-postcard.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import type { Slide } from '@/lib/slideshow'
import { buildPostcards, cardSize, poseAt, shownCards, spreadSpot } from '@/lib/slideshow-postcard'
import type { PrintSize } from '@/lib/slideshow-spread'
import type { StageProps } from '@/lib/themes'
import { clockTime, countLetters, longDate } from '@/lib/thai-date'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

function GreetFace({ slide }: { slide: Slide }) {
  // ชื่อยาวย่อตัวอักษรให้พอดีการ์ด
  const size = Math.min(17, 110 / countLetters(slide.placeName))
  return (
    <div className="pc-show-face pc-show-greet" style={{ '--c': slide.color } as CSSProperties}>
      <span>สวัสดีจาก</span>
      <b style={{ fontSize: `${size}cqw` }}>{slide.placeName}</b>
      <i>{slide.placeDates}</i>
      {slide.placeStory && <em>{slide.placeStory}</em>}
    </div>
  )
}

function PhotoFace({ slide, size, url }: { slide: Slide; size: PrintSize; url?: string }) {
  const time = slide.takenAt && clockTime(slide.takenAt)
  const top = Math.max(size.pad, (size.h - size.band - size.pic.h) / 2)
  return (
    <div className="pc-show-face">
      <div className="pc-show-pic" style={{ left: (size.w - size.pic.w) / 2, top, width: size.pic.w, height: size.pic.h }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
      </div>
      <div className="pc-show-cap" style={{ height: size.band, right: size.pad, left: size.pad }}>
        <span>{slide.caption}</span>
        {slide.takenAt && (
          <small>
            {longDate(slide.takenAt)}
            {time && ` · ${time} น.`}
          </small>
        )}
      </div>
    </div>
  )
}

// หลังการ์ด: โน้ตลายมือ ขนาดตัวอักษรย่อตามความยาวให้พอดีกระดาษ
function BackFace({ slide, size }: { slide: Slide; size: PrintSize }) {
  const edge = Math.round(size.w * 0.05)
  const head = 52
  const room = { w: size.w - edge * 2, h: size.h - edge * 2 - head }
  const font = Math.min(26, Math.max(10, Math.sqrt((room.w * room.h) / (countLetters(slide.note!) * 1.4))))
  return (
    <div className="pc-show-face pc-show-back" style={{ padding: edge }}>
      <header style={{ height: head }}>
        <b>บันทึกจาก{slide.placeName}</b>
        {slide.takenAt && <small>{longDate(slide.takenAt)}</small>}
      </header>
      <p style={{ fontSize: font, WebkitLineClamp: Math.max(1, Math.floor(room.h / (font * 1.65))) }}>{slide.note}</p>
    </div>
  )
}

const viewNow = () => ({ width: window.innerWidth, height: window.innerHeight })

export default function SlideshowStage({ slides, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildPostcards(slides), [slides])
  const [view, setView] = useState(viewNow)
  const [shown, setShown] = useState(() => shownCards(scene, 0))
  const cards = useRef(new Map<number, HTMLDivElement>())
  const labels = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    onNeedThumbs(shown.flatMap((index) => (scene.cards[index]?.kind === 'photo' ? slides[scene.cards[index].slide].photoId : [])))
  }, [shown, scene, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      const wanted = shownCards(scene, time)
      const now = viewNow()
      // ต้องมีการ์ดในเฟรมนี้เลย ไม่งั้นกดข้ามแล้วเห็นจอว่างหนึ่งเฟรม
      if (wanted.join() !== shown.join() || now.width !== view.width || now.height !== view.height) {
        flushSync(() => {
          setShown(wanted)
          setView(now)
        })
      }
      for (const index of wanted) {
        const element = cards.current.get(index)
        if (!element) continue
        const { w, h } = cardSize(scene.cards[index], slides[scene.cards[index].slide], now)
        const { x, y, scale, rotate, opacity, turn } = poseAt(scene, slides, index, time, now)
        // ใบที่ยังไม่เข้าจอวาดแทบโปร่งใสรอไว้กลางจอ ถึงเวลาเลื่อนเข้าจะได้ไม่ค้าง
        element.style.opacity = String(Math.max(0.004, opacity))
        element.style.transform = `translate(${(opacity ? x : now.width / 2) - w / 2}px,${y - h / 2}px) rotate(${rotate}deg) scale(${scale})`
        element.ariaHidden = opacity ? null : 'true'
        const flip = element.firstElementChild as HTMLElement
        flip.style.transform = turn ? `perspective(1800px) rotateY(${turn}deg)` : ''
      }
      const since = time - scene.timeline.segments[scene.endSegment].at
      const told = clamp((since - 0.9) / 0.6)
      for (const element of [summary.current, labels.current]) {
        if (!element) continue
        element.style.opacity = String(told)
        element.style.visibility = since > 0 ? '' : 'hidden' // โปรแกรมอ่านหน้าจอไม่อ่านสรุปก่อนจบ
      }
    },
  }))

  const places = new Set(slides.map((slide) => slide.placeId)).size
  const isNearEnd = shown.includes(scene.spread.groups[0][0])

  return (
    <div className="pc-show">
      {shown.map((index) => {
        const card = scene.cards[index]
        if (!card) return null
        const slide = slides[card.slide]
        const size = cardSize(card, slide, view)
        return (
          <div
            key={index}
            ref={(element) => {
              cards.current.set(index, element!)
              return () => void cards.current.delete(index)
            }}
            className="pc-show-card"
            style={{ width: size.w, height: size.h, opacity: 0.004 }}
          >
            <div className={slide.note && card.kind === 'photo' ? 'pc-show-flip pc-show-turns' : 'pc-show-flip'}>
              {card.kind === 'greet' ? <GreetFace slide={slide} /> : <PhotoFace slide={slide} size={size} url={urls[slide.photoId]} />}
              {card.kind === 'photo' && slide.note && <BackFace slide={slide} size={size} />}
            </div>
          </div>
        )
      })}
      {scene.spread.isPiles && isNearEnd && (
        <div ref={labels} style={{ opacity: 0, visibility: 'hidden' }}>
          {scene.spread.groups.map((group, at) => {
            const spot = spreadSpot(scene, slides, at, view)
            const slide = slides[scene.cards[group[0]].slide]
            return (
              <span key={slide.placeId} className="pc-show-label" style={{ left: spot.x, top: spot.y + spot.h * 0.36, maxWidth: spot.w * 0.9 }}>
                {slide.placeName}
              </span>
            )
          })}
        </div>
      )}
      <p ref={summary} className="pc-show-summary" style={{ opacity: 0, visibility: 'hidden' }}>
        <b>{places > 1 ? slides[0].year : slides[0].placeName}</b>
        {places > 1 && `${places} สถานที่ `}
        {slides.length} รูป
      </p>
    </div>
  )
}

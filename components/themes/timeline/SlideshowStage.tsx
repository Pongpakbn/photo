// ฉากฉายรูปของธีมไทม์ไลน์ ท่าและเส้นเวลาคิดใน lib/slideshow-calendar.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import SlideEnd from '@/components/SlideEnd'
import SlidePrint from '@/components/SlidePrint'
import {
  buildCalendar, datesText, endBoxes, leafPose, leafSize, leafText, photoPose, photoSize, shownLeaves, shownPhotos, type LeafText,
} from '@/lib/slideshow-calendar'
import { ease, SPREAD_MOVE, STAGGER } from '@/lib/slideshow-spread'
import type { StageProps } from '@/lib/themes'
import { clockTime } from '@/lib/thai-date'
import { hideBack, showEnd, useStageFrame } from '@/lib/use-stage-frame'

function LeafWords({ top, big, bottom }: LeafText) {
  return (
    <>
      {top && <span>{top}</span>}
      <b className={/^[\d–]+$/.test(big) ? undefined : 'tl-show-month'}>{big}</b>
      <i>{bottom}</i>
    </>
  )
}

export default function SlideshowStage({ slides, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildCalendar(slides), [slides])
  const { view, shown, sync } = useStageFrame((time) => ({ photos: shownPhotos(scene, time), leaves: shownLeaves(scene, time) }))
  const boxes = useMemo(() => endBoxes(scene, slides, view), [scene, slides, view])
  const prints = useRef(new Map<number, HTMLDivElement>())
  const leaves = useRef(new Map<number, HTMLDivElement>())
  const dates = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    onNeedThumbs(shown.photos.flatMap((index) => slides[index]?.photoId ?? []))
  }, [shown, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      const { shown: wanted, view: now } = sync(time)
      const spots = endBoxes(scene, slides, now)
      for (const index of wanted.photos) {
        const element = prints.current.get(index)
        if (!element) continue
        const { w, h } = photoSize(slides[index], now)
        const { x, y, scale, rotate, opacity, turn } = photoPose(scene, slides, index, time, now, spots)
        // ใบที่ยังไม่เข้าจอวาดแทบโปร่งใสรอไว้กลางจอ ถึงเวลาเลื่อนเข้าจะได้ไม่ค้าง
        element.style.opacity = String(Math.max(0.004, opacity))
        element.style.transform = `translate(${(opacity ? x : now.width / 2) - w / 2}px,${y - h / 2}px) rotate(${rotate}deg) scale(${scale})`
        element.ariaHidden = opacity ? null : 'true'
        const flip = element.firstElementChild as HTMLElement
        flip.style.transform = turn ? `perspective(1800px) rotateY(${turn}deg)` : ''
        hideBack(flip, turn)
      }
      const { w, h } = leafSize(now)
      for (const index of wanted.leaves) {
        const element = leaves.current.get(index)
        if (!element) continue
        const { opacity, y, clipY, sheet, curl } = leafPose(scene, index, time, now)
        element.style.opacity = String(Math.max(0.004, opacity))
        element.style.transform = `translate(${now.width / 2 - w / 2}px,${(opacity ? y : now.height * 0.45) - h / 2}px)`
        element.ariaHidden = opacity ? null : 'true'
        const [clip, paper] = element.children as unknown as HTMLElement[]
        clip.style.transform = `translateY(${clipY}px)`
        paper.style.transform = `translate(${sheet.x}px,${sheet.y}px) perspective(1600px) rotateX(${sheet.tilt}deg) rotate(${sheet.rotate}deg)`
        ;(paper.lastElementChild as HTMLElement).style.opacity = String(curl)
      }
      const since = time - scene.timeline.segments[scene.endSegment].at
      if (dates.current) {
        // ใบบอกช่วงวันหย่อนลงมาหลังรูปใบสุดท้ายเข้าที่
        const box = spots[spots.length - 1]
        const drop = ease((since - STAGGER * (spots.length - 1)) / SPREAD_MOVE)
        dates.current.style.opacity = since > 0 ? '1' : '0.004'
        dates.current.style.transform = `translate(${box.x - box.w / 2}px,${box.y - box.h / 2 - (1 - drop) * now.height}px) rotate(${2.4 * drop}deg)`
        dates.current.ariaHidden = since > 0 ? null : 'true'
      }
      showEnd(end.current, since)
    },
  }))

  const isNearEnd = shown.photos.includes(scene.spread.groups[0][0]) && shown.photos.includes(slides.length - 1)
  const leaf = leafSize(view)
  const last = boxes[boxes.length - 1]

  return (
    <div className="th-show">
      {shown.photos.map((index) => {
        const slide = slides[index]
        if (!slide) return null
        const size = photoSize(slide, view)
        const time = slide.takenAt && clockTime(slide.takenAt)
        return (
          <SlidePrint
            key={index}
            ref={(element) => {
              prints.current.set(index, element!)
              return () => void prints.current.delete(index)
            }}
            slide={slide}
            size={size}
            url={urls[slide.photoId]}
            caption={
              <p className="tl-show-cap" style={{ height: size.band, padding: `0 ${size.pad}px` }}>
                {time && <time dateTime={slide.takenAt}>{time} น.</time>}
                <span>{slide.caption}</span>
              </p>
            }
          />
        )
      })}
      {shown.leaves.map((index) => {
        const item = scene.leaves[index]
        const slide = item && slides[item.slide]
        if (!slide) return null
        return (
          <div
            key={`leaf${index}`}
            ref={(element) => {
              leaves.current.set(index, element!)
              return () => void leaves.current.delete(index)
            }}
            className="th-show-item tl-show-leaf"
            style={{ width: leaf.w, height: leaf.h }}
          >
            <span className="tl-show-clip" />
            <div className="tl-show-sheet">
              <LeafWords {...leafText(slide)} />
              {item.isNewPlace && slide.placeStory && <em>{slide.placeStory}</em>}
              <span className="tl-show-curl" />
            </div>
          </div>
        )
      })}
      {isNearEnd && (
        <>
          <div ref={dates} className="th-show-item tl-show-leaf tl-show-dates" style={{ width: last.w, height: last.h }}>
            <div className="tl-show-sheet">
              <LeafWords {...datesText(slides)} />
            </div>
          </div>
          <SlideEnd ref={end} slides={slides} spread={scene.spread} boxes={boxes} />
        </>
      )}
    </div>
  )
}

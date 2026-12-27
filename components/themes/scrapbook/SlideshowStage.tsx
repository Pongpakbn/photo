// ฉากฉายรูปของธีมสแครปบุ๊ก ท่าและเส้นเวลาคิดใน lib/slideshow-scrapbook.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef, type CSSProperties, type Ref, type RefObject } from 'react'
import SlideEnd from '@/components/SlideEnd'
import SlideNote from '@/components/SlideNote'
import type { Slide } from '@/lib/slideshow'
import {
  buildScrapbook, endBoxes, mountPose, mountSize, namePose, paperHeight, sheetBox, sheetPose, shownPages, slotBoxes, type AlbumPage, type ScrapbookScene,
} from '@/lib/slideshow-scrapbook'
import { ratioOf, type Box, type View } from '@/lib/slideshow-spread'
import { countLetters } from '@/lib/thai-date'
import type { StageProps } from '@/lib/themes'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { hideBack, showEnd, useStageFrame } from '@/lib/use-stage-frame'
import { tiltOf } from './layout'
import { Flight, TORN } from './Paper'

const NAME_SCALE = 0.42 // ชื่อบนหัวแผ่นเทียบกับตอนเปิด

export default function SlideshowStage({ slides, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildScrapbook(slides), [slides])
  const { view, shown, sync } = useStageFrame((time) => shownPages(scene, time))
  const boxes = useMemo(() => endBoxes(scene, slides, view), [scene, slides, view])
  const sheets = useRef(new Map<number, HTMLDivElement>())
  const mounts = useRef(new Map<number, HTMLDivElement>())
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wanted = shown.flatMap((page) => scene.pages[page]?.slides ?? scene.spread.groups.flat())
    onNeedThumbs([...new Set(wanted)].flatMap((index) => slides[index]?.photoId ?? []))
  }, [shown, scene, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      const { shown: wanted, view: now } = sync(time)
      const { h } = sheetBox(now)
      const current = scene.pages.findIndex((page) => time < page.turnAt)
      for (const at of wanted) {
        const element = sheets.current.get(at)
        const page = scene.pages[at]
        if (!element) continue
        // โปรแกรมอ่านหน้าจออ่านเฉพาะแผ่นบนสุด
        element.ariaHidden = at === (current < 0 ? scene.pages.length : current) ? null : 'true'
        if (!page) continue // แผ่นจบอยู่นิ่ง
        const { opacity, x, angle, shade } = sheetPose(page, time, now)
        element.style.opacity = String(opacity)
        element.style.translate = `${x}px 0`
        element.firstElementChild!.setAttribute('style', angle ? `transform: perspective(2400px) rotateY(${angle}deg)` : '')
        const front = element.firstElementChild!.firstElementChild!
        const [title, cover] = [front.firstElementChild as HTMLElement, front.lastElementChild as HTMLElement]
        cover.style.opacity = String(shade)
        const [name, ...words] = title.children as unknown as HTMLElement[]
        const up = namePose(scene, page, time)
        // กลางตัวหนังสืออยู่ที่ไหนก็ย้ายไปกลางหัวแผ่น
        const from = name.offsetTop + name.offsetHeight / 2
        name.style.transform = `translateY(${(h * 0.068 - from) * up}px) scale(${1 - (1 - NAME_SCALE) * up})`
        for (const word of words) word.style.opacity = String(Math.max(0, 1 - up * 2.5))
        const slots = slotBoxes(page, slides, now)
        for (const index of page.slides) {
          const mount = mounts.current.get(index)
          if (!mount) continue
          const size = mountSize(slides[index], now)
          const pose = mountPose(scene, slides, index, time, now, slots)
          const paper = paperHeight(size)
          // รูปที่ยังไม่ลงวาดแทบโปร่งใสรอไว้ ถึงเวลาจะได้ไม่ค้าง
          mount.style.opacity = String(Math.max(0.004, pose.opacity))
          mount.style.transform = `translate(${pose.x - size.w / 2}px,${(pose.opacity ? pose.y : h / 2) - paper / 2}px) rotate(${pose.rotate}deg) scale(${pose.scale})`
          mount.ariaHidden = pose.opacity ? null : 'true'
          const [sheet, caption] = mount.children as unknown as HTMLElement[]
          caption.style.opacity = String(pose.caption)
          const flip = sheet.firstElementChild as HTMLElement
          flip.style.transform = pose.turn ? `perspective(1800px) rotateY(${pose.turn}deg)` : ''
          hideBack(flip, pose.turn)
          const corners = sheet.lastElementChild as HTMLElement
          corners.style.opacity = String(pose.corners * Math.max(0, 1 - pose.turn / 20)) // ถอดมุมก่อนพลิกดูโน้ต
        }
      }
      showEnd(end.current, time - scene.timeline.segments[scene.endSegment].at)
    },
  }))

  const sheet = sheetBox(view)
  return (
    <div className="th-show">
      {shown.map((at) => {
        const page = scene.pages[at]
        return (
          <div
            key={at}
            ref={(element) => {
              sheets.current.set(at, element!)
              return () => void sheets.current.delete(at)
            }}
            className="th-show-item"
            style={{ left: sheet.x, top: sheet.y, width: sheet.w, height: sheet.h, zIndex: scene.pages.length - at, opacity: 1 }}
          >
            {page ? (
              <Sheet page={page} slides={slides} urls={urls} view={view} mounts={mounts} />
            ) : (
              <EndSheet scene={scene} slides={slides} urls={urls} boxes={boxes} ref={end} />
            )}
          </div>
        )
      })}
      {/* ห่วงลวดอยู่กับที่ แผ่นพลิกรอบห่วง */}
      <span aria-hidden className="sb-rings sb-show-rings" style={{ left: sheet.x - 16, top: sheet.y + 10, height: sheet.h - 20, zIndex: scene.pages.length + 1 }} />
    </div>
  )
}

type SheetProps = { page: AlbumPage; slides: Slide[]; urls: PhotoUrls; view: View; mounts: RefObject<Map<number, HTMLDivElement>> }

function Sheet({ page, slides, urls, view, mounts }: SheetProps) {
  const first = slides[page.slides[0]]
  if (!first) return null
  const { w } = sheetBox(view)
  return (
    <div className="sb-show-turn">
      <div className="sb-kraft sb-show-front">
        <div className="sb-show-title">
          {/* ชื่อยาวย่อตัวอักษรให้พอดีกระดาษกราฟ */}
          <b style={{ fontSize: Math.min(view.height * 0.12, (w * 0.58) / countLetters(first.placeName)) }}>{first.placeName}</b>
          {page.isIntro && (
            <span aria-hidden className="sb-show-card sb-torn" style={TORN}>
              <span className="sb-graph" />
              <span className="sb-tape" />
            </span>
          )}
          {page.isIntro && <i>{first.placeDates}</i>}
          {page.isIntro && first.placeStory && <em>{first.placeStory}</em>}
          {page.isIntro && (
            <span aria-hidden className="sb-show-ticket">
              <span className="sb-ticket">
                <span className="sb-stub">{first.year}</span>
                <span className="sb-ticket-body">
                  <small>ตั๋วเดินทาง</small>
                  <b style={{ fontSize: `min(1em, ${(140 / countLetters(first.placeName)).toFixed(1)}cqw)` }}>{first.placeName}</b>
                  <span>
                    {first.placeDates}
                    <i>No. {String(first.year)}{String(page.slides[0] + 1).padStart(2, '0')}</i>
                  </span>
                </span>
              </span>
            </span>
          )}
          {page.isIntro && <Flight className="sb-show-flight" />}
        </div>
        {page.slides.map((index) => {
          const slide = slides[index]
          if (!slide) return null
          const size = mountSize(slide, view)
          const paper = paperHeight(size)
          const edge = Math.round(size.w * 0.05)
          const url = urls[slide.photoId]
          return (
            <div
              key={index}
              ref={(element) => {
                mounts.current.set(index, element!)
                return () => void mounts.current.delete(index)
              }}
              className="th-show-item"
              style={{ width: size.w, height: size.h, transformOrigin: `50% ${paper / 2}px` }}
            >
              <div className="sb-show-paper" style={{ height: paper }}>
                <div className="th-show-flip">
                  <div className="th-show-face">
                    <div className="th-show-pic" style={{ left: (size.w - size.pic.w) / 2, top: (paper - size.pic.h) / 2, width: size.pic.w, height: size.pic.h }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                      {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
                    </div>
                  </div>
                  {slide.note && (
                    <div className="th-show-face th-show-back" style={{ padding: edge }}>
                      <SlideNote slide={slide} w={size.w - edge * 2} h={paper - edge * 2} />
                    </div>
                  )}
                </div>
                <span aria-hidden className="sb-mount sb-show-corners" />
              </div>
              <p className="sb-show-caption" style={{ height: size.band - size.pad }}>
                {slide.caption}
              </p>
            </div>
          )
        })}
        <span className="sb-show-shade" />
      </div>
      <div className="sb-kraft sb-show-back" />
    </div>
  )
}

type EndSheetProps = { scene: ScrapbookScene; slides: Slide[]; urls: PhotoUrls; boxes: Box[]; ref: Ref<HTMLDivElement> }

// แผ่นสุดท้าย: ทุกรูปเสียบมุมไว้แล้ว เผยออกมาตอนพลิกแผ่นก่อนหน้า
function EndSheet({ scene, slides, urls, boxes, ref }: EndSheetProps) {
  const { groups, isPiles } = scene.spread
  return (
    <div className="sb-kraft sb-show-front">
      {groups.map((group, at) => {
        const box = boxes[at]
        return group.map((index, depth) => {
          const slide = slides[index]
          if (!slide || !box) return null
          const ratio = ratioOf(slide)
          const w = isPiles ? Math.min(box.w, box.h * ratio) * 0.88 : box.w
          const url = urls[slide.photoId]
          const h = isPiles ? w / ratio : box.h
          const tilt = isPiles ? (depth - (group.length - 1) / 2) * 6 : tiltOf(slide.photoId) / 2
          const corner = Math.min(18, Math.min(w, h) * 0.17) // รูปเล็กมุมเล็กตาม
          return (
            <span
              key={index}
              className="sb-mount sb-show-shot"
              style={{ left: box.x, top: box.y, width: w, height: h, rotate: `${tilt}deg`, '--corner': `${corner}px` } as CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
              {url && <img src={url} alt="" className="th-cover" draggable={false} />}
            </span>
          )
        })
      })}
      <SlideEnd ref={ref} slides={slides} spread={scene.spread} boxes={boxes} />
    </div>
  )
}

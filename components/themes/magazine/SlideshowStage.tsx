// ฉากฉายรูปของธีมนิตยสาร ท่าและเส้นเวลาคิดใน lib/slideshow-magazine.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useEffect, useImperativeHandle, useMemo, useRef, type CSSProperties } from 'react'
import SlideEnd from '@/components/SlideEnd'
import SlideNote from '@/components/SlideNote'
import type { Slide } from '@/lib/slideshow'
import { bookBox, buildMagazine, endBoxes, leafPose, photoBox, shownPages, type MagazinePage, type MagazineScene } from '@/lib/slideshow-magazine'
import { ratioOf, type Box } from '@/lib/slideshow-spread'
import { countLetters } from '@/lib/thai-date'
import type { StageProps } from '@/lib/themes'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { showEnd, useStageFrame } from '@/lib/use-stage-frame'
import { Barcode, Folio } from './Paper'

const SIDES = ['left', 'right'] as const
type Side = (typeof SIDES)[number]

const placed = ({ x, y, w, h }: Box): CSSProperties => ({ left: x - w / 2, top: y - h / 2, width: w, height: h })

export default function SlideshowStage({ slides, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildMagazine(slides), [slides])
  const { view, shown, sync } = useStageFrame((time) => shownPages(scene, time))
  const book = useMemo(() => bookBox(view), [view])
  const boxes = useMemo(() => endBoxes(scene, slides, book), [scene, slides, book])
  const halves = useRef(new Map<string, HTMLDivElement>())
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wanted = shown.flatMap((at) => {
      const page = scene.pages[at]
      return page?.kind === 'end' ? scene.spread.groups.map(([index]) => index) : (page?.slide ?? [])
    })
    onNeedThumbs([...new Set(wanted)].flatMap((index) => slides[index]?.photoId ?? []))
  }, [shown, scene, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      for (const at of sync(time).shown) {
        for (const side of SIDES) {
          const half = halves.current.get(`${at}-${side}`)
          if (!half) continue
          const { angle, isSeen, shade } = leafPose(scene, at, side, time)
          // ด้านที่ยังไม่เห็นวาดแทบโปร่งใสรอไว้ ถึงเวลาจะได้ไม่ค้าง
          half.style.opacity = isSeen ? '1' : '0.004'
          half.style.transform = isSeen && Math.abs(angle) > 0.01 ? `perspective(${book.w * 2}px) rotateY(${angle}deg)` : ''
          half.ariaHidden = isSeen && time >= scene.timeline.segments[at].at ? null : 'true'
          ;(half.lastElementChild as HTMLElement).style.opacity = String(shade)
        }
      }
      showEnd(end.current, time - scene.timeline.segments.at(-1)!.at)
    },
  }))

  return (
    <div className="th-show">
      <div className="mz-show-book" style={{ left: book.x, top: book.y, width: book.w, height: book.h }}>
        {shown.flatMap((at) =>
          SIDES.map((side) => (
            <div
              key={`${at}-${side}`}
              ref={(element) => {
                halves.current.set(`${at}-${side}`, element!)
                return () => void halves.current.delete(`${at}-${side}`)
              }}
              className={`mz-show-half mz-show-${side}`}
              // หน้าซ้ายใหม่ทับเก่า หน้าขวาเก่าทับใหม่ เหมือนกระดาษที่เย็บเล่ม
              style={{ zIndex: side === 'left' ? at + 1 : scene.pages.length - at }}
            >
              <Half scene={scene} page={scene.pages[at]} side={side} slides={slides} urls={urls} book={book} boxes={boxes} />
              <span aria-hidden className="mz-show-shade" />
            </div>
          )),
        )}
        {shown.includes(scene.pages.length - 1) && (
          <div className="mz-show-end" style={{ zIndex: scene.pages.length + 1 }}>
            <SlideEnd ref={end} slides={slides} spread={scene.spread} boxes={boxes} />
          </div>
        )}
      </div>
    </div>
  )
}

type HalfProps = { scene: MagazineScene; page?: MagazinePage; side: Side; slides: Slide[]; urls: PhotoUrls; book: { w: number; h: number }; boxes: Box[] }

function Half({ scene, page, side, slides, urls, book, boxes }: HalfProps) {
  const first = page && slides[page.first]
  if (!first) return null
  const { kind, isWide } = page
  const slide = page.slide === undefined ? undefined : slides[page.slide]

  if (kind === 'end') return <Contacts scene={scene} side={side} slides={slides} urls={urls} book={book} boxes={boxes} />
  // รูปที่กินสองหน้าวาดในทั้งสองครึ่ง แต่ละครึ่งเห็นส่วนของตัวเอง
  const photo = slide && (isWide || side === 'right') && (
    <div className="mz-show-spread" style={{ width: book.w }}>
      <Photo slide={slide} url={urls[slide.photoId]} box={photoBox(slide, page, book)} isRepeat={isWide && side === 'right'} />
    </div>
  )
  if (side === 'left') {
    if (kind === 'cover') return <Issue slides={slides} url={urls[slides[0].photoId]} />
    if (isWide)
      return (
        <>
          {photo}
          <div className="mz-show-margin" style={{ width: book.w - photoBox(slide!, page, book).w }}>
            <Number value={page.slide!} />
            {slide!.caption && <p>{slide!.caption}</p>}
          </div>
        </>
      )
    return (
      <div className="mz-show-text">
        <Folio left="Snapsake" right={first.placeDates} />
        {kind === 'chapter' ? <Chapter slide={first} place={page.place} /> : slide && <Aside slide={slide} index={page.slide!} />}
        {kind === 'chapter' && slide?.caption && <p className="mz-show-story">{slide.caption}</p>}
        {slide?.note && <SlideNote slide={slide} w={book.w * 0.39} h={book.h * (kind === 'chapter' ? 0.42 : 0.62)} />}
      </div>
    )
  }
  if (slide) return photo
  return (
    <div className="mz-show-text">
      <Folio left={`ฉบับปี ${first.year}`} right={first.placeDates} />
      {kind === 'cover' && <Chapter slide={first} place={page.place} isOnly={slides.every((other) => other.placeId === first.placeId)} />}
      {first.placeStory && <p className={kind === 'cover' ? 'mz-show-story' : 'mz-show-story mz-show-lead'}>{first.placeStory}</p>}
    </div>
  )
}

const Number = ({ value }: { value: number }) => <em className="mz-number">{String(value + 1).padStart(2, '0')}</em>

// ชื่อยาวย่อตัวอักษรให้พอดีหน้า
const fitted = (text: string) => ({ fontSize: `min(15cqh, ${98 / countLetters(text)}cqh)` })

// ปกของฉบับ: รูปแรกเต็มหน้า เลขปีเป็นหัวหนังสือ เหมือนปกบนชั้นหน้าแรก
function Issue({ slides, url }: { slides: Slide[]; url?: string }) {
  const names = [...new Set(slides.map((slide) => slide.placeName))]
  return (
    <div className="mz-show-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
      {url && <img src={url} alt="" className="th-cover" draggable={false} />}
      <span>
        <span>สมุดรูปท่องเที่ยว</span>
        <span>{slides.length} รูป</span>
      </span>
      <b>{slides[0].year}</b>
      <span>
        <span>
          {names.slice(0, 3).map((name) => (
            <span key={name}>{name}</span>
          ))}
        </span>
        <Barcode year={slides[0].year} />
      </span>
    </div>
  )
}

function Chapter({ slide, place, isOnly }: { slide: Slide; place: number; isOnly?: boolean }) {
  return (
    <>
      {!isOnly && <Number value={place} />}
      <b className="mz-show-name" style={fitted(slide.placeName)}>
        {slide.placeName}
      </b>
    </>
  )
}

// หน้าซ้ายข้างรูปแนวตั้ง มีโน้ตแล้วหัวของโน้ตบอกชื่อที่กับวันอยู่แล้ว
function Aside({ slide, index }: { slide: Slide; index: number }) {
  return (
    <>
      <Number value={index} />
      {!slide.note && (
        <b className="mz-show-name" style={fitted(slide.placeName)}>
          {slide.placeName}
        </b>
      )}
      {slide.caption && <p className="mz-show-story">{slide.caption}</p>}
    </>
  )
}

function Photo({ slide, url, box, isRepeat }: { slide: Slide; url?: string; box: Box; isRepeat?: boolean }) {
  return (
    <span className="mz-show-photo" style={placed(box)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
      {url && <img src={url} alt={isRepeat ? '' : (slide.caption ?? '')} draggable={false} />}
    </span>
  )
}

// ภาพท้ายเล่ม: ตารางตรง มีเลขภาพ หลายที่เป็นรูปเดียวต่อที่ ชื่อที่ขึ้นทีหลังจาก SlideEnd
function Contacts({ scene, side, slides, urls, book, boxes }: Omit<HalfProps, 'page'>) {
  const { groups, isPiles } = scene.spread
  return (
    <div className="mz-show-spread" style={{ width: book.w }}>
      {groups.map(([index], at) => {
        const slide = slides[index]
        const box = boxes[at]
        if (!slide || !box || (box.x < book.w / 2 ? 'left' : 'right') !== side) return null
        return (
          <div key={index}>
            <Photo slide={slide} url={urls[slide.photoId]} box={{ ...box, w: Math.min(box.w, box.h * ratioOf(slide)) }} />
            {!isPiles && (
              <span className="mz-show-number" style={{ left: box.x - box.w / 2, top: box.y + box.h / 2 }}>
                <Number value={index} />
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

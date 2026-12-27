// ฉากฉายรูปของธีมนิตยสาร ท่าและเส้นเวลาคิดใน lib/slideshow-magazine.ts ที่นี่วาดตามเวลาอย่างเดียว
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type CSSProperties } from 'react'
import SlideEnd from '@/components/SlideEnd'
import SlideNote from '@/components/SlideNote'
import type { Slide } from '@/lib/slideshow'
import { bookBox, buildMagazine, endBoxes, leafPose, photoBoxes, photoSeen, shownPages, stackBoxes, type MagazinePage, type MagazineScene } from '@/lib/slideshow-magazine'
import { ratioOf, type Box } from '@/lib/slideshow-spread'
import { clockTime, countLetters, shortDate } from '@/lib/thai-date'
import type { StageProps } from '@/lib/themes'
import type { PhotoUrls } from '@/lib/use-photo-urls'
import { showEnd, useStageFrame } from '@/lib/use-stage-frame'
import { Barcode, Folio } from './Paper'

const SIDES = ['left', 'right'] as const
const SINGLE = ['right'] as const // จอตั้งเปิดทีละหน้า สันอยู่ซ้าย
const LONG_NOTE = 120 // ตัวอักษร เกินนี้บนจอตั้งโน้ตได้ครึ่งหน้า
type Side = (typeof SIDES)[number]

const placed = ({ x, y, w, h }: Box): CSSProperties => ({ left: x - w / 2, top: y - h / 2, width: w, height: h })

export default function SlideshowStage({ slides, isTall, urls, onNeedThumbs, ref }: StageProps) {
  const scene = useMemo(() => buildMagazine(slides, isTall), [slides, isTall])
  const sides = isTall ? SINGLE : SIDES
  const { view, shown, sync } = useStageFrame((time) => shownPages(scene, time))
  const book = useMemo(() => bookBox(view, isTall), [view, isTall])
  const boxes = useMemo(() => endBoxes(scene, slides, book, isTall), [scene, slides, book, isTall])
  const onLeft = boxes.filter((box) => isTall || box.x < book.w / 2)
  const titleLeft = onLeft.length > 0 ? Math.min(...onLeft.map((box) => box.x - box.w / 2)) : book.w * 0.07 // หัวเรื่องตรงกับขอบรูป
  const halves = useRef(new Map<string, HTMLDivElement>())
  const photos = useRef(new Map<number, HTMLElement>())
  const keepPhoto = useCallback((index: number, element: HTMLElement) => {
    photos.current.set(index, element)
    return () => void photos.current.delete(index)
  }, [])
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wanted = shown.flatMap((at) => {
      const page = scene.pages[at]
      return page?.kind === 'end' ? scene.spread.groups.map(([index]) => index) : (page?.slides ?? [])
    })
    onNeedThumbs([...new Set(wanted)].flatMap((index) => slides[index]?.photoId ?? []))
  }, [shown, scene, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    draw(time) {
      for (const at of sync(time).shown) {
        for (const side of sides) {
          const half = halves.current.get(`${at}-${side}`)
          if (!half) continue
          const { angle, isSeen, shade } = leafPose(scene, at, side, time)
          // ด้านที่ยังไม่เห็นวาดแทบโปร่งใสรอไว้ ถึงเวลาจะได้ไม่ค้าง
          half.style.opacity = isSeen ? '1' : '0.004'
          half.style.transform = isSeen && Math.abs(angle) > 0.01 ? `perspective(${book.w * 2}px) rotateY(${angle}deg)` : ''
          half.ariaHidden = isSeen && time >= scene.pages[at].at ? null : 'true'
          ;(half.lastElementChild as HTMLElement).style.opacity = String(shade)
        }
        scene.pages[at].slides.forEach((slide, order) => {
          const photo = photos.current.get(slide)
          if (photo) photo.style.opacity = String(Math.max(0.004, photoSeen(scene, slide, order, time)))
        })
      }
      showEnd(end.current, time - scene.timeline.segments.at(-1)!.at)
    },
  }))

  return (
    <div className="th-show" data-tall={isTall || undefined}>
      <div className="mz-show-book" style={{ left: book.x, top: book.y, width: book.w, height: book.h }}>
        {shown.flatMap((at) =>
          sides.map((side) => (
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
              <Half scene={scene} page={scene.pages[at]} side={side} slides={slides} urls={urls} book={book} boxes={boxes} isTall={isTall} keepPhoto={keepPhoto} />
              <span aria-hidden className="mz-show-shade" />
            </div>
          )),
        )}
        {shown.includes(scene.pages.length - 1) && (
          <div className="mz-show-end" style={{ zIndex: scene.pages.length + 1, '--left': `${titleLeft}px` } as CSSProperties}>
            <SlideEnd ref={end} slides={slides} spread={scene.spread} boxes={boxes} />
          </div>
        )}
      </div>
    </div>
  )
}

type HalfProps = {
  scene: MagazineScene
  page?: MagazinePage
  side: Side
  slides: Slide[]
  urls: PhotoUrls
  book: { w: number; h: number }
  boxes: Box[]
  isTall: boolean
  keepPhoto: (index: number, element: HTMLElement) => () => void
}

function Half({ scene, page, side, slides, urls, book, boxes, isTall, keepPhoto }: HalfProps) {
  const first = page && slides[page.first]
  if (!first) return null
  const { kind } = page
  if (kind === 'end') return <Contacts scene={scene} side={side} slides={slides} urls={urls} book={book} boxes={boxes} isTall={isTall} />
  const isOnly = slides.every((other) => other.placeId === first.placeId)
  if (kind === 'cover') {
    if (side === 'left' || isTall) return <Issue slides={slides} url={urls[slides[0].photoId]} />
    return (
      <div className="mz-show-text">
        <Folio left={`ฉบับปี ${first.year}`} right={first.placeDates} />
        <Chapter slide={first} place={page.place} isOnly={isOnly} />
        {first.placeStory && <p className="mz-show-story">{first.placeStory}</p>}
      </div>
    )
  }

  const figures = (places: Box[]) => (
    <div className="mz-show-spread" style={{ width: book.w }}>
      {page.slides.map((index, order) => {
        const slide = slides[index]
        const box = places[order]
        if (!isTall && (box.x < book.w / 2 ? 'left' : 'right') !== side) return null
        return (
          <div
            key={index}
            ref={(element) => keepPhoto(index, element!)}
            className="mz-show-figure"
          >
            <Photo slide={slide} url={urls[slide.photoId]} box={box} />
            {/* รูปแคบให้คำบรรยายกว้างกว่ารูปได้ แต่ไม่ออกนอกขอบหน้า */}
            <p style={{ left: box.x - box.w / 2, top: box.y + box.h / 2, width: Math.max(box.w, book.w * (isTall ? 0.44 : 0.215) + box.w / 2) }}>
              <Number value={index} />
              <span>
                {slide.caption} {slide.takenAt && <small>{`${shortDate(slide.takenAt)} · ${clockTime(slide.takenAt)} น.`}</small>}
              </span>
            </p>
          </div>
        )
      })}
    </div>
  )

  if (isTall) {
    const { note } = slides[page.slides[0]]
    const isChapter = kind === 'chapter'
    // ชื่อที่อยู่บน รูปอยู่กลาง โน้ตอยู่ล่าง ตัวเลขคือสัดส่วนความสูงของหน้า
    const top = isChapter ? (note ? 0.2 : 0.39) : 0.04
    const bottom = !note ? 0.96 : countLetters(note) > LONG_NOTE ? 0.5 : 0.62
    return (
      <>
        {isChapter && (
          <div className={`mz-show-text ${note ? 'mz-show-brief' : ''}`} style={{ height: `${top * 100}%` }}>
            <Folio left={`ฉบับปี ${first.year}`} right={first.placeDates} />
            <Chapter slide={first} place={page.place} isOnly={isOnly} />
            {first.placeStory && !note && <p className="mz-show-story">{first.placeStory}</p>}
          </div>
        )}
        {figures(stackBoxes(page.slides.map((index) => slides[index]), book, top, bottom))}
        {note && (
          <div className="mz-show-text mz-show-under" style={{ height: `${(0.98 - bottom) * 100}%` }}>
            <SlideNote slide={slides[page.slides[0]]} w={book.w * 0.86} h={book.h * (0.94 - bottom)} />
          </div>
        )}
      </>
    )
  }

  const isAlone = page.slides.length === 1
  if (side === 'left' && isAlone) {
    const slide = slides[page.slides[0]]
    return (
      <div className="mz-show-text">
        <Folio left="Snapsake" right={first.placeDates} />
        {/* มีโน้ตแล้วหัวของโน้ตบอกชื่อที่กับวันอยู่แล้ว */}
        {kind === 'chapter' ? <Chapter slide={first} place={page.place} /> : !slide.note && <Name>{slide.placeName}</Name>}
        {kind === 'chapter' && first.placeStory && <p className="mz-show-story">{first.placeStory}</p>}
        {slide.note && <SlideNote slide={slide} w={book.w * 0.39} h={book.h * (kind === 'chapter' ? 0.4 : 0.62)} />}
      </div>
    )
  }
  return figures(photoBoxes(page.slides.map((index) => slides[index]), book))
}

const Number = ({ value }: { value: number }) => <em className="mz-number">{String(value + 1).padStart(2, '0')}</em>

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

// ชื่อยาวย่อตัวอักษรให้พอดีหน้า
function Name({ children }: { children: string }) {
  return (
    <b className="mz-show-name" style={{ '--letters': countLetters(children) } as CSSProperties}>
      {children}
    </b>
  )
}

function Chapter({ slide, place, isOnly }: { slide: Slide; place: number; isOnly?: boolean }) {
  return (
    <>
      {!isOnly && <Number value={place} />}
      <Name>{slide.placeName}</Name>
    </>
  )
}

function Photo({ slide, url, box }: { slide: Slide; url?: string; box: Box }) {
  return (
    <span className="mz-show-photo" style={placed(box)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
      {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
    </span>
  )
}

// ภาพท้ายเล่ม: ตารางตรง มีเลขภาพ หลายที่เป็นรูปเดียวต่อที่ ชื่อที่ขึ้นทีหลังจาก SlideEnd
function Contacts({ scene, side, slides, urls, book, boxes, isTall }: Omit<HalfProps, 'page' | 'keepPhoto'>) {
  const { groups, isPiles } = scene.spread
  return (
    <div className="mz-show-spread" style={{ width: book.w }}>
      {groups.map(([index], at) => {
        const slide = slides[index]
        const box = boxes[at]
        if (!slide || !box || (!isTall && (box.x < book.w / 2 ? 'left' : 'right') !== side)) return null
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

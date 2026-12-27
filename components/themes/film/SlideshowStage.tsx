// ฉากฉายรูปของธีมม้วนฟิล์ม: ฟิล์ม 35 มม. เส้นเดียวไหลบนพื้นครีม ต้นแบบคือ docs/design/slideshow.html#film
// การไหลและเส้นเวลาคิดใน lib/slideshow-film.ts ที่นี่วาดตามเวลาอย่างเดียว
// มีในหน้าเฉพาะเฟรมที่อยู่ในจอกับข้างละ 2 เฟรม แต่ละเฟรมเป็นเลเยอร์ของตัวเอง เฟรมเข้าออกจึงไม่ต้องวาดใบอื่นใหม่
import { Fragment, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { Slide } from '@/lib/slideshow'
import { buildFilm, endSheet, filmPosition, GAP, LEADER, MARGIN, pullBack, soft, type FilmKnot } from '@/lib/slideshow-film'
import { segmentAt } from '@/lib/slideshow-timeline'
import type { StageProps } from '@/lib/themes'
import { clockTime, countLetters, MONTH_ABBRS, shortDate } from '@/lib/thai-date'

const PERFORATIONS = 8 // รูหนามเตยต่อหนึ่งเฟรมมาตรฐาน
const RAIL = 64 // รูต่อหนึ่งแผ่นของเส้นในฉากจบ เบราว์เซอร์ปัดขนาดแผ่นเป็นพิกเซลเต็ม แผ่นสั้นๆ ต่อกันยาวแล้วรูเหลื่อม
const BELT_REACH = 3 // ใกล้จบต่อฟิล์มออกข้างละกี่เท่าของจอ กล้องถอยไกลสุดก่อนเส้นใหญ่จางหมดเห็นราวนี้
const SPARE = 2 // เฟรมที่วาดเผื่อข้างละเท่านี้
const FOOT = 150 // มือถือแนวตั้ง ฉากจบเว้นล่างจอให้สรุปกับปุ่ม (px)

// width กับ height วัดตามแนวฟิล์มและขวางฟิล์ม มือถือแนวตั้งจึงสลับกับของจอ
type View = { width: number; height: number; from: number; to: number; shot: number } // shot คือช่วงในเส้นเวลา

function screenOf(isTall: boolean) {
  const { innerWidth, innerHeight } = window
  return isTall ? { width: innerHeight, height: innerWidth } : { width: innerWidth, height: innerHeight }
}

// ขนาดของฟิล์มตามจอ ความสูงรูปเลือกให้รูป 16:9 กว้างไม่เกิน 88% ของจอ ฟิล์มแนวตั้งกว้างเกือบเต็มจอ
function sizesOf(width: number, height: number, isTall: boolean) {
  const unit = isTall ? (height * 0.74) / 0.8 : Math.min(height * 0.8, (width * 0.88) / 1.778 / 0.8)
  const frame = unit * 0.8 // ความสูงรูป
  const margin = frame * MARGIN
  return {
    unit,
    frame,
    margin,
    top: (height * (isTall ? 1 : 0.91) - frame) / 2 - margin,
    band: frame + margin * 2,
    pitch: (frame * (1.5 + GAP)) / PERFORATIONS,
  }
}
type Sizes = ReturnType<typeof sizesOf>

// ลายเม็ดฟิล์มนิ่ง สุ่มจากเลขตั้งต้นคงที่ ไม่มีพิกเซลของรูปผู้ใช้
function grainImage(): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const context = canvas.getContext('2d')
  if (!context) return 'none'
  const noise = context.createImageData(192, 192)
  let seed = 135
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    noise.data.fill(seed < 0 ? 0 : 255, i, i + 3)
    noise.data[i + 3] = (seed >>> 24) % 15
  }
  context.putImageData(noise, 0, 0)
  return `url(${canvas.toDataURL()})`
}

// รูหนามเตยแบบ KS หมุนให้เลื่อนแนวนอน ช่องเจาะโปร่งจึงเห็นพื้นข้างหลัง
function railImage(count: number): string {
  const cuts = Array.from({ length: count }, (_, i) => `<rect x="${i * 100 + 29}" y="19" width="42" height="59" rx="10" fill="black"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${100 * count} 100" preserveAspectRatio="none"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#88644a"/><stop offset=".04" stop-color="#332014"/><stop offset=".14" stop-color="#1d110c"/><stop offset=".8" stop-color="#21140e"/><stop offset="1" stop-color="#19110d"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="white"/>${cuts}</mask></defs><rect width="100%" height="100%" fill="url(#g)" mask="url(#m)" opacity=".98"/><g stroke="#8b5b38" stroke-width="2" fill-opacity="0" stroke-opacity=".57">${cuts}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

// เฟรมในช่วง [left, right] ของจอ (หน่วยความสูงรูป) บวกข้างละ SPARE
function framesBetween(knots: FilmKnot[], left: number, right: number): [from: number, to: number] {
  let first = knots.findIndex((knot) => knot.c + knot.ratio / 2 > left)
  if (first < 0) first = knots.length - 1
  const last = knots.findLastIndex((knot) => knot.c - knot.ratio / 2 < right)
  const to = Math.min(knots.length - 1, Math.max(first, last) + SPARE)
  if (to < knots.length - 1) return [Math.max(0, first - SPARE), to]
  // ใกล้จบต้องมีเฟรมทางซ้ายเผื่อไว้มากขึ้น กล้องถอยแล้วเห็นไกลราวสองจอครึ่งก่อนฟิล์มเส้นนี้จางหาย ไม่มีเฟรมตรงนั้นจะเห็นฟิล์มเปล่า
  const reach = knots.findIndex((knot) => knot.c > knots[to].c - (right - left) * 2.5)
  return [Math.max(0, Math.min(first - SPARE, reach)), to]
}

// มือถือแนวตั้ง ทั้งม้วนถูกสลับแกน (.fm-show-turn) ของในเฟรมสลับกลับอีกครั้งจึงตั้งตรง กว้างเท่าด้านขวางฟิล์ม
function Upright({ isTall, across, along, children }: { isTall: boolean; across: number; along: number; children: ReactNode }) {
  if (!isTall) return children
  return (
    <div className="fm-show-upright" style={{ width: across, height: along }}>
      {children}
    </div>
  )
}

function LeadFace({ slide, unit, isTall }: { slide: Slide; unit: number; isTall: boolean }) {
  // ชื่อยาวย่อตัวอักษรให้พอดีเฟรม
  const size = isTall ? Math.min(0.17, 1 / countLetters(slide.placeName)) : Math.min(0.2, 1.5 / countLetters(slide.placeName))
  return (
    <div className="fm-show-frame fm-show-lead" style={{ '--c': slide.color } as CSSProperties}>
      <b style={{ fontSize: unit * size }}>{slide.placeName}</b>
      <i>{slide.placeDates}</i>
      {slide.placeStory && <em>{slide.placeStory}</em>}
    </div>
  )
}

function Edges({ slide, number, sizes, isTall }: { slide: Slide; number?: number; sizes: Sizes; isTall: boolean }) {
  const no = number === undefined ? '00' : String(number).padStart(2, '0')
  const time = slide.takenAt && clockTime(slide.takenAt)
  const date =
    number === undefined ? String(slide.year) : slide.takenAt ? shortDate(slide.takenAt) : `${MONTH_ABBRS[slide.month - 1]} ${slide.year}`
  const height = sizes.margin - sizes.band * 0.061
  const inset = sizes.frame * GAP
  return (
    <>
      <div aria-hidden className="fm-show-edge" style={{ top: sizes.band * 0.061, right: inset, left: inset, height }}>
        {(!isTall || number === undefined) && <span>VELA 400</span>}
        <i />
        <span>
          {date}
          {number !== undefined && time && ` ${time}`}
        </span>
      </div>
      <div aria-hidden className="fm-show-edge" style={{ top: sizes.margin + sizes.frame, right: inset, left: inset, height }}>
        <span>▶ {no}</span>
        <i />
        {!isTall && <span>135–36</span>}
        <span>{no}A</span>
      </div>
    </>
  )
}

// GPU คอมไพล์ shader ตอนเจอของแบบใหม่ครั้งแรก ถ้าเกิดกลางการเคลื่อนไหวจะค้างราว 0.1 วินาที
// จึงวาดของทุกแบบแทบโปร่งใสทับฉากนับถอยหลังซึ่งภาพยังนิ่ง โครงเลเยอร์ต้องเหมือนของจริง
// ใช้ข้อความหลอก ไม่มีข้อความของผู้ใช้
function Rehearsal({ url, sizes, holes, isTall }: { url?: string; sizes: Sizes; holes: string; isTall: boolean }) {
  const slide = { placeName: 'ซ้อม', placeDates: 'ซ้อม', placeStory: 'ซ้อม', color: '#8a5a24', year: 2000 } as Slide
  const width = sizes.frame * 1.5
  const frame = { top: sizes.margin, height: sizes.frame, opacity: 0.9 }
  return (
    <>
      <div className="fm-show-band" style={{ top: 0, height: sizes.band }}>
        <div className="fm-show-belt" style={{ width: width * 2 }}>
          <div className="fm-show-base" style={{ backgroundSize: `${sizes.pitch * 2}px ${sizes.pitch * 2}px` }} />
          <div className="fm-show-holes" style={{ backgroundImage: holes }} />
          <div className="fm-show-holes" style={{ backgroundImage: holes }} />
        </div>
        {[0, 1].map((at) => (
          <div key={at} className="fm-show-cell" style={{ width, height: sizes.band, transform: `translate3d(${at * width}px,0,0)` }}>
            <div style={frame}>
              <Upright isTall={isTall} across={sizes.frame} along={width}>
                {at ? (
                  <div className="fm-show-frame">
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                    {url && <img src={url} alt="" />}
                  </div>
                ) : (
                  <LeadFace slide={slide} unit={sizes.unit} isTall={isTall} />
                )}
              </Upright>
            </div>
            <Edges slide={slide} number={at || undefined} sizes={sizes} isTall={isTall} />
          </div>
        ))}
      </div>
      <div className="fm-show-sheet" style={{ opacity: 0.9, transform: 'scale(1.03)' }}>
        <div className="fm-show-strip" style={{ top: 0, height: 132, transform: 'translate3d(1px,0,0)' }}>
          <div className="fm-show-mini" style={{ width: 150, height: 100 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            {url && <img src={url} alt="" />}
          </div>
        </div>
      </div>
    </>
  )
}

export default function SlideshowStage({ slides, isTall, urls, onNeedThumbs, ref }: StageProps) {
  const film = useMemo(() => buildFilm(slides, isTall), [slides, isTall])
  const [view, setView] = useState<View>(() => ({
    ...screenOf(isTall),
    from: 0,
    to: Math.min(film.knots.length - 1, SPARE * 2),
    shot: 0,
  }))
  const [grain] = useState(grainImage)
  const cells = useRef(new Map<number, HTMLDivElement>())
  const band = useRef<HTMLDivElement>(null)
  const belt = useRef<HTMLDivElement>(null)
  const sub = useRef<HTMLDivElement>(null)
  const table = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLParagraphElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLDivElement>(null)
  const number = useRef<SVGTextElement>(null)
  const sweep = useRef<SVGPathElement>(null)
  const rehearsal = useRef<HTMLDivElement>(null)

  const sizes = sizesOf(view.width, view.height, isTall)
  const perforations = Math.ceil(view.width / sizes.pitch) + PERFORATIONS * 2 + 2 // ยาวตามจอ ไม่ยาวตามจำนวนรูป
  const holes = useMemo(() => railImage(perforations), [perforations])
  const rail = useMemo(() => railImage(RAIL), [])

  // ใกล้จบแล้วค่อยวาดฉากจบกับขอรูปของมัน
  const isNearEnd = view.to >= film.knots.length - 1
  const beltWidth = sizes.pitch * perforations
  const reach = isNearEnd ? BELT_REACH : 0
  const holesStyle = { backgroundImage: holes, backgroundSize: `${beltWidth}px 100%` }
  const sheet = useMemo(() => (isNearEnd ? endSheet(film, view.width - (isTall ? FOOT : 0), view.height, isTall) : undefined), [isNearEnd, film, view.width, view.height, isTall])
  useEffect(() => {
    const near = film.knots.slice(Math.max(0, view.from - SPARE), view.to + SPARE + 1)
    const ids = near.flatMap((knot) => (knot.kind === 'photo' ? slides[knot.slide].photoId : []))
    for (const row of sheet?.rows ?? []) ids.push(...row.frames.map((frame) => slides[film.knots[frame.knot].slide].photoId))
    onNeedThumbs(ids)
  }, [view.from, view.to, sheet, film, slides, onNeedThumbs])

  useImperativeHandle(ref, () => ({
    positionAt(time) {
      if (time < LEADER) return undefined
      const { width, height } = screenOf(isTall)
      return filmPosition(film, time) * sizesOf(width, height, isTall).frame
    },
    draw(time, slip) {
      const { width, height } = screenOf(isTall)
      const size = sizesOf(width, height, isTall)
      const x = filmPosition(film, time) * size.frame + slip
      const half = width / 2 / size.frame
      const [from, to] = framesBetween(film.knots, x / size.frame - half, x / size.frame + half)
      const shot = segmentAt(film.timeline, time)
      // ต้องมีเฟรมในจอในเฟรมภาพนี้เลย ไม่งั้นกดข้ามแล้วเห็นฟิล์มเปล่าหนึ่งเฟรม
      if (width !== view.width || height !== view.height || from !== view.from || to !== view.to || shot !== view.shot) {
        flushSync(() => setView({ width, height, from, to, shot }))
      }

      const { kind, at: start, duration } = film.timeline.segments[shot]
      const since = time - start
      const isEnd = kind === 'end' && sheet !== undefined && sheet.rows.length > 0 // หน้าต่างที่ย่อจนสูง 0 ไม่มีแถว
      const back = isEnd
        ? pullBack(film, sheet, since, x / size.frame, size.frame, { x: width / 2, y: size.top + size.band / 2 })
        : undefined

      const light = back ? 1 - soft(back.k / 0.1) : 1 // ทุกเฟรมต้องสว่างเท่ากันก่อนปลายฟิล์มเส้นนี้เข้ามาในจอ ไม่งั้นเห็นรอยต่อ

      const tile = size.pitch * PERFORATIONS * 2
      const offset = (((x - width / 2) % tile) + tile) % tile
      belt.current!.style.transform = `translate3d(${-offset}px,0,0)`
      for (let at = from; at <= to; at += 1) {
        const cell = cells.current.get(at)
        if (!cell) continue
        const knot = film.knots[at]
        const wide = knot.ratio * size.frame
        const middle = knot.c * size.frame
        cell.style.transform = `translate3d(${width / 2 + middle - wide / 2 - x}px,0,0)`
        const dim = soft((Math.abs(middle - x) - wide * 0.2) / (wide * 0.35 + width * 0.18))
        ;(cell.firstElementChild as HTMLElement).style.opacity = String(1 - 0.7 * dim * light)
      }

      sub.current!.style.opacity = String(kind === 'photo' ? soft((since - 0.35) / 0.5) * soft((duration - since - 0.1) / 0.45) : 0)

      const isIntro = kind === 'intro'
      count.current!.style.display = isIntro ? '' : 'none'
      rehearsal.current!.style.display = isIntro ? '' : 'none'
      if (isIntro) {
        number.current!.textContent = String(3 - Math.min(2, Math.floor(since)))
        const turn = since % 1
        const angle = turn * Math.PI * 2 - Math.PI / 2
        sweep.current!.setAttribute('d', `M0 0V-300A300 300 0 ${turn > 0.5 ? 1 : 0} 1 ${300 * Math.cos(angle)} ${300 * Math.sin(angle)}Z`)
      }

      // ฟิล์มเส้นใหญ่ย่อลงไปทับเส้นล่างสุดของฉากจบ แล้วจางหายเมื่อเล็กพอที่สองเส้นดูเหมือนกัน
      const strip = band.current!
      strip.style.transform = ''
      const fade = back ? 1 - soft((back.k - 0.35) / 0.4) : 1
      strip.style.opacity = String(fade)
      strip.style.visibility = fade === 0 ? 'hidden' : '' // โปรแกรมอ่านหน้าจอไม่อ่านเฟรมที่จางหายแล้ว
      if (table.current) table.current.style.opacity = back ? '1' : '0.004' // วาดรอไว้ก่อน ถึงเวลาจะได้ไม่ค้าง
      const settled = String(back ? soft((since - 2) / 0.8) : 0) // ตัวหนังสือขึ้นตอนกล้องเกือบหยุด
      summary.current!.style.opacity = settled
      if (foot.current) foot.current.style.opacity = settled
      table.current?.style.setProperty('--names', settled)
      summary.current!.style.visibility = back ? '' : 'hidden' // โปรแกรมอ่านหน้าจอไม่อ่านสรุปก่อนจบ
      if (!back || !sheet || !table.current) return
      const { zoom, x: px, y: py, slide } = back
      const last = sheet.rows.length - 1
      const scale = (zoom * sheet.height) / size.frame
      const targetX = px + zoom * (sheet.rows[last].origin + (x / size.frame) * sheet.height + slide - px)
      const targetY = py + zoom * (sheet.rows[last].y - py)
      strip.style.transform = `translate(${targetX - (scale * width) / 2}px,${targetY - size.top - (scale * size.band) / 2}px) scale(${scale})`
      table.current.style.transform = `translate(${px * (1 - zoom)}px,${py * (1 - zoom)}px) scale(${zoom})`
      ;[...table.current.children].forEach((row, at) => {
        const enter = (at % 2 ? 1 : -1) * width * 0.45 * (1 - soft(since / (2.9 + (last - at) * 0.12)))
        ;(row as HTMLElement).style.transform = `translate3d(${at === last ? slide : enter}px,0,0)`
      })
    },
  }))

  const knot = film.knots[view.shot - 1]
  const current = knot?.kind === 'photo' ? slides[knot.slide] : undefined
  const places = new Set(slides.map((slide) => slide.placeId)).size

  return (
    <div className="fm-show" data-tall={isTall || undefined} style={{ '--grain': grain, '--rail': rail, '--h': `${sizes.unit}px` } as CSSProperties}>
      <div className="fm-show-turn" style={isTall ? { width: view.width, height: view.height } : undefined}>
        {sheet && (
          <div ref={table} aria-hidden className="fm-show-sheet" style={{ opacity: 0.004 }}>
            {sheet.rows.map((row) => {
              const margin = sheet.height * MARGIN
              const tile = ((sheet.height * (1.5 + GAP)) / PERFORATIONS) * RAIL
              const tail = row.frames[row.frames.length - 1]
              const style = {
                top: row.y - sheet.height / 2 - margin,
                height: sheet.height + margin * 2,
                '--tile': `${tile}px`,
                '--origin': `${row.origin + Math.round((tail.x - row.origin) / tile) * tile}px`, // เริ่มนับรูใกล้รูปท้ายแถว ให้ตรงกับเส้นใหญ่ที่ย่อลงมาทับ
              }
              return (
                <div key={row.frames[0].knot} className="fm-show-strip" style={style as CSSProperties}>
                  {row.frames.map(({ knot: at, x, w, name }) => {
                    const slide = slides[film.knots[at].slide]
                    const url = urls[slide.photoId]
                    const box = { left: `calc(var(--bleed) + ${x}px)`, top: margin, width: w, height: sheet.height }
                    if (film.knots[at].kind === 'title') {
                      const size = sheet.height * Math.min(isTall ? 0.2 : 0.25, (isTall ? 1.1 : 1.9) / countLetters(slide.placeName))
                      return (
                        <div key={at} className="fm-show-mini" style={box}>
                          <Upright isTall={isTall} across={sheet.height} along={w}>
                            <div className="fm-show-tag" style={{ '--c': slide.color } as CSSProperties}>
                              <b style={{ fontSize: size }}>{slide.placeName}</b>
                              <i>{slide.placeDates}</i>
                            </div>
                          </Upright>
                        </div>
                      )
                    }
                    return (
                      <Fragment key={at}>
                        <div className="fm-show-mini" style={box}>
                          <Upright isTall={isTall} across={sheet.height} along={w}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                            {url && <img src={url} alt="" draggable={false} />}
                          </Upright>
                        </div>
                        {name !== undefined && (
                          <span className="fm-show-name" style={{ left: box.left, maxWidth: name, '--gap': `${sheet.gap}px` } as CSSProperties}>
                            {slide.placeName}
                          </span>
                        )}
                      </Fragment>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}

        <div ref={band} className="fm-show-band" style={{ top: sizes.top, height: sizes.band }}>
          <div ref={belt} className="fm-show-belt" style={{ left: -reach * beltWidth, width: (reach * 2 + 1) * beltWidth }}>
            <div className="fm-show-base" style={{ backgroundSize: `${sizes.pitch * 2}px ${sizes.pitch * 2}px` }} />
            <div className="fm-show-holes" style={holesStyle} />
            <div className="fm-show-holes" style={holesStyle} />
          </div>
          {film.knots.slice(view.from, view.to + 1).map((each, offset) => {
            const at = view.from + offset
            const slide = slides[each.slide]
            const width = each.ratio * sizes.frame
            const url = urls[slide.photoId]
            return (
              <div
                key={at}
                ref={(element) => {
                  cells.current.set(at, element!)
                  return () => void cells.current.delete(at)
                }}
                className="fm-show-cell"
                style={{ width, height: sizes.band }}
              >
                {/* ตัวแรกของช่องคือเฟรมรูป draw ปรับความจางที่นี่ */}
                <div style={{ top: sizes.margin, height: sizes.frame }}>
                  <Upright isTall={isTall} across={sizes.frame} along={width}>
                    {each.kind === 'title' ? (
                      <LeadFace slide={slide} unit={sizes.unit} isTall={isTall} />
                    ) : (
                      <div className="fm-show-frame">
                        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                        {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
                      </div>
                    )}
                  </Upright>
                </div>
                <Edges slide={slide} number={each.kind === 'title' ? undefined : each.slide + 1} sizes={sizes} isTall={isTall} />
              </div>
            )
          })}
        </div>
      </div>

      <div ref={sub} className="fm-show-sub" style={{ opacity: 0 }}>
        {current?.caption && <p>{current.caption}</p>}
        {current?.note && <small>{current.note}</small>}
      </div>

      {/* ฟิล์มแนวตั้งยาวเลยล่างจอ พื้นจางรองสรุปกับปุ่ม */}
      {isTall && <div ref={foot} aria-hidden className="fm-show-foot" style={{ opacity: 0 }} />}
      <p ref={summary} className="fm-show-summary" style={{ opacity: 0, visibility: 'hidden' }}>
        <b>{places > 1 ? slides[0].year : slides[0].placeName}</b>
        {places > 1 ? `${places} สถานที่ ${slides.length} รูป` : slides[0].placeDates}
      </p>

      <div ref={count} className="fm-show-count" style={{ display: 'none' }} aria-hidden>
        <svg viewBox="-100 -100 200 200">
          <path ref={sweep} fill="#00000026" />
          <path d="M-300 0H300M0-300V300" stroke="#1a1512" strokeWidth="0.8" />
          <circle r="78" fill="none" stroke="#1a1512" strokeWidth="1.6" />
          <circle r="70" fill="none" stroke="#1a1512" strokeWidth="1.6" />
          <text ref={number} textAnchor="middle" y="32" fontSize="92" fontWeight="600">
            3
          </text>
        </svg>
      </div>

      <div ref={rehearsal} aria-hidden className="fm-show-rehearsal" style={{ display: 'none' }}>
        <div className="fm-show-turn" style={isTall ? { width: view.width, height: view.height } : undefined}>
          <Rehearsal url={urls[slides[0].photoId]} sizes={sizes} holes={holes} isTall={isTall} />
        </div>
        <div className="fm-show-sub">
          <p>ซ้อม</p>
          <small>ซ้อม</small>
        </div>
      </div>
    </div>
  )
}

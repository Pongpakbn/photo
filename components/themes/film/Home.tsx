import Link from 'next/link'
import type { CSSProperties, PointerEvent } from 'react'
import EmptyBook from '@/components/EmptyBook'
import HomeSpace from '@/components/HomeSpace'
import Icon from '@/components/Icon'
import TimePair from '@/components/TimePair'
import YearArrows from '@/components/YearArrows'
import YearColorButton from '@/components/YearColorButton'
import { rollPhotos } from '@/lib/film-roll'
import { memoryName, pairGapText, pairSides, photoDate, photoHref } from '@/lib/memory-text'
import type { HomeProps, MemoryPhoto, PairPhoto } from '@/lib/themes'
import { useIsPhone } from '@/lib/use-media'
import { useYearWindow } from '@/lib/use-year-window'
import Can from './Can'

const YEARS_PER_PAGE = 5
const PHONE_YEARS = 6 // มือถือแถวละสองม้วน

export default function Home({ years, isEmpty, thumbUrls, memory, pair, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  const { containerRef, onKeyDown, ...list } = useYearWindow(years, useIsPhone() ? PHONE_YEARS : YEARS_PER_PAGE)

  return (
    <main className="th-page fm-page">
      <HomeSpace />
      <div className="fm-table">
        {memory && <Today {...memory} pair={pair} />}
        <section aria-labelledby="fm-years" className="fm-shelf">
          {isEmpty && <EmptyBook />}
          <div className="th-section">
            <h2 id="fm-years">เลือกปี</h2>
            <small>{isEmpty ? 'ยังว่างอยู่' : `${years.length} ปี`}</small>
            <YearArrows window={list} />
          </div>
          <div ref={containerRef} onKeyDown={onKeyDown} className="fm-rolls">
            {list.shown.map(({ year, places }) => {
              const color = yearColors[year]
              const urls = rollPhotos(places).flatMap((photo) => thumbUrls[photo.id] ?? [])
              return (
                <div key={year}>
                  <Link
                    href={`/${year}`}
                    data-year-link={year}
                    className="fm-roll"
                    aria-label={`เปิดม้วนปี ${year} มี ${places.length} สถานที่`}
                    onPointerMove={windFilm}
                    onPointerLeave={rewindFilm}
                  >
                    <Can year={year} color={color} />
                    <span className="fm-out">
                      <span className="fm-reel">
                        {urls.length === 0 && <span className="fm-frame" />}
                        {urls.map((url) => (
                          <span key={url} className="fm-frame">
                            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                            <img src={url} alt="" className="th-cover" />
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="fm-tongue" />
                  </Link>
                  {color && <YearColorButton year={year} color={color} onPick={(next) => onPickYearColor(year, next)} />}
                </div>
              )
            })}
          </div>
        </section>
      </div>
      <div className="th-backup">{backupPanel}</div>
    </main>
  )
}

const reelIn = (link: HTMLElement) => link.querySelector<HTMLElement>('.fm-reel')!

// เลื่อนเมาส์ตามแนวฟิล์ม ฟิล์มไหลออกจากกลักให้เห็นรูปอื่นของปีนั้น
function windFilm(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return
  const reel = reelIn(event.currentTarget)
  const box = reel.parentElement!.getBoundingClientRect()
  const part = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  reel.style.transform = `translateX(${-part * Math.max(0, reel.offsetWidth - box.width)}px)`
}

function rewindFilm(event: PointerEvent<HTMLElement>) {
  reelIn(event.currentTarget).style.transform = ''
}

// ฟิล์มท่อนใหญ่ตัดมาพอดีสองเฟรม: การ์ดชื่อที่ ต่อด้วยรูปของวันนี้หรือคู่เวลา
// ไม่มีเฟรมอื่นโผล่ที่ขอบจอ เพราะจะดูเหมือนเลื่อนดูต่อได้
function Today({ pair, ...memory }: MemoryPhoto & { pair?: PairPhoto }) {
  const { place, photo, label, url } = memory
  const sides = pair && pairSides(memory, pair)

  return (
    <section aria-labelledby="fm-today" className="fm-reel fm-today">
      <div className="fm-frame fm-lead" style={{ '--c': place.color } as CSSProperties}>
        <p className="fm-print">
          <span>วันนี้ในสมุด</span>
          <Code>VELA 400</Code>
        </p>
        <article>
          <p>{label}</p>
          <h1 id="fm-today">{place.name}</h1>
          {sides ? (
            <>
              <p className="fm-gap">{pairGapText(pair.minutes)}</p>
              {sides.map((side) => (
                <Link key={side.photo.id} href={side.href} className="th-button fm-side">
                  <i aria-hidden className="th-dot" style={{ '--c': side.place.color } as CSSProperties} />
                  <span>
                    {side.place.name}
                    <small>
                      {side.time} · {side.date}
                    </small>
                  </span>
                </Link>
              ))}
            </>
          ) : (
            <>
              <small>{photoDate(photo, place)}</small>
              <Link href={photoHref(place, photo.id)} className="th-button">
                เปิดดูรูป
                <Icon name="arrow" />
              </Link>
            </>
          )}
        </article>
        <Edge number="26" />
      </div>
      <div className={`fm-frame ${sides ? 'fm-pair' : ''}`}>
        {sides ? (
          <TimePair left={sides[0]} right={sides[1]} />
        ) : (
          <Link href={photoHref(place, photo.id)} aria-label={memoryName(memory)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            <img src={url} alt="" className="th-cover" />
          </Link>
        )}
        <Edge number="27" />
      </div>
    </section>
  )
}

const Code = ({ children }: { children: string }) => <code aria-hidden>{children}</code>

// ตัวพิมพ์ใต้เฟรมตามขอบฟิล์มจริง เป็นของตกแต่ง
const Edge = ({ number }: { number: string }) => (
  <span aria-hidden className="fm-print">
    <code>▶ {number}</code>
    <s />
  </span>
)

import type { CSSProperties, Ref } from 'react'
import type { Slide } from '@/lib/slideshow'
import type { Box, Spread } from '@/lib/slideshow-spread'
import { countLetters } from '@/lib/thai-date'

type Props = { slides: Slide[]; spread: Spread; boxes: Box[]; ref: Ref<HTMLDivElement> }

// ข้อความตอนจบของฉากฉาย: ชื่อที่หรือปีอยู่บนสุด ชื่อที่ใต้กองรูป ฉากเป็นคนเปิดให้เห็นผ่าน ref (ดู showEnd)
export default function SlideEnd({ slides, spread, boxes, ref }: Props) {
  const places = new Set(slides.map((slide) => slide.placeId)).size
  const title = places > 1 ? String(slides[0].year) : slides[0].placeName
  return (
    <div ref={ref} style={{ opacity: 0, visibility: 'hidden' }}>
      <p className="th-show-summary">
        {/* ชื่อยาวย่อตัวอักษรให้อยู่บรรทัดเดียว ไม่ทับรูปแถวบน */}
        <b style={{ '--fit': `${110 / countLetters(title)}vw` } as CSSProperties}>{title}</b>
        {places > 1 && `${places} สถานที่ `}
        {slides.length} รูป
      </p>
      {spread.isPiles &&
        spread.groups.map(([first], at) => (
          <span key={first} className="th-show-label" style={{ left: boxes[at].x, top: boxes[at].y + boxes[at].h / 2 + 4, maxWidth: boxes[at].w }}>
            {slides[first].placeName}
          </span>
        ))}
    </div>
  )
}

import type { ReactNode, Ref } from 'react'
import type { Slide } from '@/lib/slideshow'
import type { PrintSize } from '@/lib/slideshow-spread'
import SlideNote from './SlideNote'

type Props = { slide: Slide; size: PrintSize; url?: string; caption: ReactNode; ref: Ref<HTMLDivElement> }

// รูปขอบขาวตอนฉาย มีโน้ตคือมีด้านหลังให้พลิก ฉากเป็นคนตั้ง transform ของกรอบนอก กับองศาพลิกที่ลูกตัวแรก
export default function SlidePrint({ slide, size, url, caption, ref }: Props) {
  const { w, h, pic, pad, band } = size
  const edge = Math.round(w * 0.05)
  return (
    <div ref={ref} className="th-show-item" style={{ width: w, height: h }}>
      <div className="th-show-flip">
        <div className="th-show-face">
          <div className="th-show-pic" style={{ left: (w - pic.w) / 2, top: Math.max(pad, (h - band - pic.h) / 2), width: pic.w, height: pic.h }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
            {url && <img src={url} alt={slide.caption ?? ''} draggable={false} />}
          </div>
          {caption}
        </div>
        {slide.note && (
          <div className="th-show-face th-show-back" style={{ padding: edge }}>
            <SlideNote slide={slide} w={w - edge * 2} h={h - edge * 2} />
          </div>
        )}
      </div>
    </div>
  )
}

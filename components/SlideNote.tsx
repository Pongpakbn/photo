import type { Slide } from '@/lib/slideshow'
import { countLetters, longDate } from '@/lib/thai-date'

const HEAD = 52

// หลังรูปตอนฉาย: โน้ตลายมือ ย่อตัวอักษรตามความยาวให้พอดีกระดาษ w กับ h คือพื้นที่ในขอบกระดาษ
export default function SlideNote({ slide, w, h }: { slide: Slide; w: number; h: number }) {
  const room = h - HEAD
  const font = Math.min(30, Math.max(10, Math.sqrt((w * room) / (countLetters(slide.note!) * 1.4))))
  return (
    <div className="th-note">
      <header style={{ height: HEAD }}>
        <b>บันทึกจาก{slide.placeName}</b>
        {slide.takenAt && <small>{longDate(slide.takenAt)}</small>}
      </header>
      <p style={{ fontSize: font, WebkitLineClamp: Math.max(1, Math.floor(room / (font * 1.65))) }}>{slide.note}</p>
    </div>
  )
}

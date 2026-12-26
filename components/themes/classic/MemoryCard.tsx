import Link from 'next/link'
import { longDate, MONTH_ABBRS } from '@/lib/thai-date'
import type { MemoryPhoto } from '@/lib/themes'

// "วันนี้ในสมุด" การ์ดเล็กใต้หัวเรื่อง เตี้ยพอให้เห็นปกปีในจอแรกด้วย
export default function MemoryCard({ place, photo, label, url }: MemoryPhoto) {
  const date = photo.takenAt ? longDate(photo.takenAt) : `${MONTH_ABBRS[place.month - 1]} ${place.year}`
  return (
    <Link
      href={`/${place.year}/${place.id}?photo=${photo.id}`}
      className="photo-print photo-print-hover flex max-w-full items-center gap-4 self-center rounded-[6px] p-2 pr-5 focus-visible:outline-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
      <img
        src={url}
        alt=""
        width={photo.width}
        height={photo.height}
        className="h-24 w-auto max-w-28 flex-none object-contain md:max-w-60"
      />
      <span className="flex min-w-0 flex-col text-on-print">
        <span className="text-[13px] font-medium tracking-[0.2em] opacity-70">วันนี้ในสมุด</span>
        <span className="font-display text-[20px] leading-[1.5] break-words">
          {label} · {place.name}
        </span>
        <span className="text-[15px] opacity-80">{date}</span>
      </span>
    </Link>
  )
}

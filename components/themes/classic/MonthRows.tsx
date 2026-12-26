import { motion } from 'motion/react'
import Link from 'next/link'
import { useContext } from 'react'
import { flightProps, PlaceCover, STACK_LIMIT, ThumbUrlsContext } from '@/components/themes/classic/PlaceCover'
import { asTextColor } from '@/lib/color'
import type { PlaceWithPhotos } from '@/lib/store'
import { coverDate, MONTH_NAMES } from '@/lib/thai-date'

export const PREVIEW_COUNT = 4
// เวลาโดยประมาณที่หนังสือเล่มแรกบินถึงแถว
const ARRIVE_SECONDS = 0.3
export const CLOSE_FADE_SECONDS = 0.15

type MonthRowsProps = {
  year: number
  month: number
  places: PlaceWithPhotos[]
  hasFlight: boolean // false เมื่อเปิด URL ของเดือนตรงๆ ไม่มีกองให้บินออกมา
  isClosing: boolean
  onHoverColor?: (color: string | null) => void
}

export default function MonthRows({ year, month, places, hasFlight, isClosing, onHoverColor }: MonthRowsProps) {
  if (places.length === 0) {
    const code = String(month).padStart(2, '0')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
        <span aria-hidden className="font-display text-[64px] leading-none text-ink/14">
          {code}
        </span>
        <p className="text-[18px] text-muted">เดือน{MONTH_NAMES[month - 1]}ยังรอเรื่องแรกอยู่</p>
        <Link
          href={`/add?year=${year}&month=${month}`}
          className="mt-2 inline-flex min-h-12 items-center rounded-button bg-primary px-6 text-[16px] font-medium text-on-primary shadow-[0_10px_20px_-10px_rgba(30,24,16,.6)] transition-transform hover:-translate-y-0.5 focus-visible:outline-ink motion-reduce:transition-none"
        >
          เพิ่มสถานที่ในเดือน{MONTH_NAMES[month - 1]}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col divide-y divide-line/80">
      {places.map((place, index) => (
        <PlaceRow
          key={place.id}
          place={place}
          index={index}
          hasFlight={hasFlight}
          isClosing={isClosing}
          onHoverColor={onHoverColor}
        />
      ))}
    </div>
  )
}

function PlaceRow({
  place,
  index,
  hasFlight,
  isClosing,
  onHoverColor,
}: {
  place: PlaceWithPhotos
  index: number
  hasFlight: boolean
  isClosing: boolean
  onHoverColor?: (color: string | null) => void
}) {
  const urls = useContext(ThumbUrlsContext)
  const href = `/${place.year}/${place.id}`
  const remaining = place.photos.length - PREVIEW_COUNT
  const isHiddenInStack = index >= STACK_LIMIT
  const arriveDelay = ARRIVE_SECONDS + Math.min(index, STACK_LIMIT) * 0.06
  const dateRange = coverDate(place.photos.map((photo) => photo.takenAt), place.year, place.month)
  const accent = asTextColor(place.color)

  // รูปและหัวเรื่องเลื่อนออกจากหลังปกเมื่อหนังสือถึงที่ และจางหายก่อนตอนปิด
  const slideIn = (order: number) => ({
    initial: hasFlight ? { opacity: 0, x: -36 } : false,
    animate: isClosing ? { opacity: 0, x: 0 } : { opacity: 1, x: 0 },
    transition: isClosing ? { duration: CLOSE_FADE_SECONDS } : { duration: 0.25, delay: arriveDelay + order * 0.05 },
  })

  return (
    <section
      aria-label={place.name}
      onMouseEnter={() => onHoverColor?.(place.color)}
      onMouseLeave={() => onHoverColor?.(null)}
      className="flex flex-col items-start gap-5 py-7 sm:flex-row sm:items-center md:gap-10 md:py-9"
    >
      <motion.div
        {...flightProps(place, index)}
        className="relative z-10 ml-1 w-[124px] flex-none rounded-r-[6px] shadow-[0_18px_28px_-12px_rgba(30,22,12,.48),0_3px_7px_rgba(30,22,12,.22)] sm:ml-2 md:ml-4 md:w-[172px]"
        style={{ rotate: index % 2 === 0 ? -4 : 3 }}
        initial={isHiddenInStack && hasFlight ? { opacity: 0 } : false}
        animate={{ opacity: isHiddenInStack && isClosing ? 0 : 1 }}
      >
        <Link href={href} aria-label={`เปิดอ่าน${place.name}`} className="block">
          <span className="lift block">
            <PlaceCover place={place} />
          </span>
        </Link>
      </motion.div>

      <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
        {/* แถบหัวเรื่อง + ช่วงวัน + โปรยเรื่อง 1 บรรทัด */}
        <motion.div {...slideIn(0)} className="flex flex-col gap-1 px-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span aria-hidden className="inline-block h-2.5 w-2.5 self-center rounded-full ring-1 ring-black/10" style={{ backgroundColor: place.color }} />
              <Link href={href} className="font-display text-[22px] leading-[1.3] underline-offset-4 hover:underline md:text-[26px]" style={{ color: accent }}>
                {place.name}
              </Link>
              <span className="text-[14px] text-muted">
                {dateRange} · {place.photos.length} ภาพ
              </span>
            </div>
            <Link href={href} className="hidden text-[15px] font-medium text-ink/80 underline-offset-4 hover:text-ink hover:underline sm:inline-flex">
              เปิดอ่านเล่ม <span aria-hidden className="ml-1">›</span>
            </Link>
          </div>
          {place.story && <p className="line-clamp-1 max-w-[62ch] text-[15px] text-muted/90">{place.story}</p>}
        </motion.div>

        {/* แถบ Contact Sheet 4 รูป พร้อมเลขเฟรม + Focus-Dim Hover + การ์ด +N */}
        <div className="photo-strip flex min-w-0 gap-3 overflow-x-auto px-1 pt-1.5 pb-3 md:gap-4">
          {place.photos.slice(0, PREVIEW_COUNT).map((photo, order) => (
            <motion.div
              key={photo.id}
              {...slideIn(order)}
              className="photo-frame flex w-[144px] flex-none flex-col gap-1.5 md:min-w-[140px] md:flex-[1_1_0]"
            >
              <Link
                href={href}
                aria-label={`เปิดอ่าน${place.name} รูปที่ ${order + 1}`}
                className={`photo-print photo-print-hover block h-36 p-1.5 md:h-[188px] md:p-2 ${order % 2 === 0 ? '-rotate-1' : 'rotate-1'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL */}
                <img src={urls[photo.id]} alt="" className="h-full w-full object-cover" />
              </Link>
              <span aria-hidden className="text-center text-[11px] tracking-[0.18em] text-muted/65 tabular-nums">
                {String(order + 1).padStart(2, '0')}
              </span>
            </motion.div>
          ))}
          {remaining > 0 && (
            <motion.div {...slideIn(PREVIEW_COUNT)} className="photo-frame flex w-[108px] flex-none flex-col gap-1.5 md:w-[122px]">
              <Link
                href={href}
                className="paper photo-print-hover flex h-36 rotate-1 flex-col items-center justify-center gap-1 rounded-[4px] border border-dashed border-ink/25 px-2 text-center shadow-[0_6px_14px_-8px_rgba(30,22,12,.22)] transition-colors hover:border-ink/50 md:h-[188px]"
              >
                <span className="font-display text-[26px] leading-none" style={{ color: accent }}>
                  +{remaining}
                </span>
                <span className="text-[13px] font-medium text-muted">เปิดดูทั้งหมด ›</span>
              </Link>
              <span aria-hidden className="text-center text-[11px] tracking-[0.16em] text-muted/65">
                ทั้งหมด
              </span>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

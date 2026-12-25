import { motion } from 'motion/react'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { flightProps, PlaceCover, STACK_LIMIT } from '@/components/themes/classic/PlaceCover'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'

const LIST_LIMIT = 4
const FADE = { duration: 0.15 }
// ความกว้างปก กองมีที่เผื่อด้านบนและขวาให้เล่มที่เหลื่อมออกไป
const BOOK_WIDTH = 'w-[108px] md:w-[126px] lg:w-[164px]'

function monthCode(month: number): string {
  return String(month).padStart(2, '0')
}

type MonthStackProps = {
  year: number
  month: number
  places: PlaceWithPhotos[]
  openMonth: number | null
  canFly: boolean // false ระหว่างพลิกหน้า เพราะเดือนเดียวกันถูกวาดบนแผ่นพลิกด้วย layoutId ต้องไม่ซ้ำ
}

export default function MonthStack({ year, month, places, openMonth, canFly }: MonthStackProps) {
  const isOpen = openMonth === month
  const isFadedOut = openMonth !== null && !isOpen
  const monthName = MONTH_NAMES[month - 1]
  const code = monthCode(month)
  const hiddenCount = places.length - LIST_LIMIT
  const hasPlaces = places.length > 0

  return (
    // กองที่ถูกเปิดต้องไม่จาง ไม่อย่างนั้นหนังสือที่บินกลับจะจางตาม
    <motion.div
      className="flex w-full max-w-[440px] flex-col items-center gap-3 lg:flex-row lg:items-center lg:gap-7"
      initial={false}
      animate={{ opacity: isFadedOut ? 0 : 1 }}
      transition={FADE}
    >
      {hasPlaces ? (
        <Link href={`/${year}?m=${month}`} scroll={false} aria-label={`เปิดเดือน${monthName}`} className="stack block flex-none pt-6 pr-[36px]">
          <span className={`relative block aspect-[3/4] ${BOOK_WIDTH}`}>
            {/* เปิดเดือนนี้อยู่: ถอดเล่มออกจากกอง เพื่อให้ layoutId ย้ายไปอยู่ในแถว */}
            {!isOpen &&
              places.slice(0, STACK_LIMIT).map((place, index) => (
                <motion.span
                  // สลับ key ตอนจบการพลิก ให้ element ใหม่รับ layoutId ตั้งแต่ mount
                  key={`${place.id}-${canFly}`}
                  {...(canFly ? flightProps(place, index) : {})}
                  className="absolute block w-full rounded-r-[6px] shadow-[0_12px_20px_-8px_rgba(30,22,12,.45),0_2px_5px_rgba(30,22,12,.22)]"
                  style={{ left: index * 13, top: index * -8, rotate: index * 7 - 3, zIndex: STACK_LIMIT - index }}
                >
                  <span className="fan block" style={{ '--i': index } as CSSProperties}>
                    <PlaceCover place={place} />
                  </span>
                </motion.span>
              ))}
          </span>
        </Link>
      ) : (
        <div className="flex-none pt-6 pr-[36px]">
          {/* เดือนว่าง: กรอบเส้นประแบบหน้าสมุดบันทึกรอการเขียน มีเลขเดือนปั๊มจางๆ */}
          <Link
            href={`/add?year=${year}&month=${month}`}
            aria-label={`เพิ่มเรื่องแรกในเดือน${monthName}`}
            className={`group relative flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-l-[3px] rounded-r-[7px] border border-dashed border-ink/22 bg-paper/55 px-3 text-center transition-colors hover:border-ink/45 hover:bg-desk/65 ${BOOK_WIDTH}`}
          >
            <span aria-hidden className="font-display text-[36px] leading-none text-ink/16 transition-colors group-hover:text-ink/28 lg:text-[44px]">
              {code}
            </span>
            <span className="text-[13px] font-medium text-muted/80 transition-colors group-hover:text-ink">
              + เพิ่มเรื่องแรก
            </span>
          </Link>
        </div>
      )}

      {/* สารบัญข้างกองหนังสือแบบ Editorial Index */}
      <motion.div
        className="min-w-0 flex-1 text-center lg:text-left"
        initial={false}
        animate={{ opacity: openMonth === null ? 1 : 0 }}
        transition={FADE}
      >
        <p className="text-[11px] font-medium tracking-[0.2em] text-muted/75 tabular-nums">
          {hasPlaces ? `${code} · ${places.length} สถานที่` : `${code} · ว่าง`}
        </p>
        <h2 className="mt-0.5 font-display text-[24px] leading-[1.3] lg:text-[30px]">
          {hasPlaces ? (
            <Link href={`/${year}?m=${month}`} scroll={false} className="underline-offset-4 hover:underline">
              {monthName}
            </Link>
          ) : (
            <span className="text-ink/75">{monthName}</span>
          )}
        </h2>
        <ul className="mt-2 flex flex-col gap-1 text-[15px] leading-[1.5] text-muted">
          {!hasPlaces && <li className="text-[14px] text-muted/70">รอการบันทึก</li>}
          {places.slice(0, LIST_LIMIT).map((place) => (
            <li key={place.id} className="flex items-center justify-center gap-2 lg:justify-between">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: place.color }} />
                <span className="truncate font-medium text-ink/85">{place.name}</span>
              </span>
              <span className="hidden shrink-0 text-[13px] text-muted/75 tabular-nums lg:inline">
                {place.photos.length} ภาพ
              </span>
            </li>
          ))}
          {hiddenCount > 0 && <li className="text-[14px] text-muted/80">อีก {hiddenCount} สถานที่</li>}
        </ul>
      </motion.div>
    </motion.div>
  )
}

import { motion } from 'motion/react'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { flightProps, PlaceCover, STACK_LIMIT } from '@/components/PlaceCover'
import type { PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'

const LIST_LIMIT = 4
const FADE = { duration: 0.15 }
// ความกว้างปก กองมีที่เผื่อด้านบนและขวาให้เล่มที่เหลื่อมออกไป
const BOOK_WIDTH = 'w-[112px] md:w-[132px] lg:w-[172px]'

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
  const hiddenCount = places.length - LIST_LIMIT

  return (
    // กองที่ถูกเปิดต้องไม่จาง ไม่อย่างนั้นหนังสือที่บินกลับจะจางตาม
    <motion.div
      className="flex flex-col items-center gap-3 lg:flex-row lg:gap-6"
      initial={false}
      animate={{ opacity: isFadedOut ? 0 : 1 }}
      transition={FADE}
    >
      {places.length > 0 ? (
        <Link href={`/${year}?m=${month}`} scroll={false} aria-label={`เปิดเดือน${monthName}`} className="stack block flex-none pt-6 pr-[39px]">
          <span className={`relative block aspect-[3/4] ${BOOK_WIDTH}`}>
            {/* เปิดเดือนนี้อยู่: ถอดเล่มออกจากกอง เพื่อให้ layoutId ย้ายไปอยู่ในแถว */}
            {!isOpen &&
              places.slice(0, STACK_LIMIT).map((place, index) => (
                <motion.span
                  // สลับ key ตอนจบการพลิก ให้ element ใหม่รับ layoutId ตั้งแต่ mount
                  key={`${place.id}-${canFly}`}
                  {...(canFly ? flightProps(place, index) : {})}
                  className="absolute block w-full rounded-r-[5px] shadow-[0_10px_18px_-6px_rgba(50,35,10,.5),0_2px_4px_rgba(50,35,10,.25)]"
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
        <div className="flex-none pt-6 pr-[39px]">
          <Link
            href={`/add?year=${year}&month=${month}`}
            className={`flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-r-[5px] bg-[rgba(0,0,0,.05)] text-center text-[15px] text-muted shadow-[inset_0_2px_6px_rgba(0,0,0,.16)] transition-colors hover:bg-[rgba(0,0,0,.1)] ${BOOK_WIDTH}`}
          >
            <span aria-hidden className="text-[28px] leading-none">+</span>
            เพิ่มที่แรก
          </Link>
        </div>
      )}

      <motion.div className="text-center lg:text-left" initial={false} animate={{ opacity: openMonth === null ? 1 : 0 }} transition={FADE}>
        <h2 className="font-display text-[24px] leading-[1.4] lg:text-[30px]">{monthName}</h2>
        <ul className="text-[15px] leading-[1.6] text-muted lg:text-[16px]">
          {places.length === 0 && <li>ยังไม่มีเรื่อง</li>}
          {places.slice(0, LIST_LIMIT).map((place) => (
            <li key={place.id}>{place.name}</li>
          ))}
          {hiddenCount > 0 && <li>อีก {hiddenCount} ที่</li>}
        </ul>
      </motion.div>
    </motion.div>
  )
}

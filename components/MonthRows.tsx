import { motion } from 'motion/react'
import Link from 'next/link'
import { useContext } from 'react'
import { flightProps, PlaceCover, STACK_LIMIT, ThumbUrlsContext } from '@/components/PlaceCover'
import type { PlaceWithPhotos } from '@/lib/store'

export const PREVIEW_COUNT = 3
// เวลาโดยประมาณที่หนังสือเล่มแรกบินถึงแถว
const ARRIVE_SECONDS = 0.3
export const CLOSE_FADE_SECONDS = 0.15

type MonthRowsProps = {
  places: PlaceWithPhotos[]
  hasFlight: boolean // false เมื่อเปิด URL ของเดือนตรงๆ ไม่มีกองให้บินออกมา
  isClosing: boolean
}

export default function MonthRows({ places, hasFlight, isClosing }: MonthRowsProps) {
  return (
    <div className="flex flex-1 flex-col justify-center divide-y divide-line">
      {places.length === 0 && <p className="text-center text-[17px] text-muted">เดือนนี้ยังไม่มีเรื่อง</p>}
      {places.map((place, index) => (
        <PlaceRow key={place.id} place={place} index={index} hasFlight={hasFlight} isClosing={isClosing} />
      ))}
    </div>
  )
}

function PlaceRow({ place, index, hasFlight, isClosing }: { place: PlaceWithPhotos; index: number; hasFlight: boolean; isClosing: boolean }) {
  const urls = useContext(ThumbUrlsContext)
  const href = `/${place.year}/${place.id}`
  const remaining = place.photos.length - PREVIEW_COUNT
  const isHiddenInStack = index >= STACK_LIMIT
  const arriveDelay = ARRIVE_SECONDS + Math.min(index, STACK_LIMIT) * 0.06

  // รูปเลื่อนออกจากหลังปกเมื่อหนังสือถึงที่ และจางหายก่อนตอนปิด
  const slideIn = (order: number) => ({
    initial: hasFlight ? { opacity: 0, x: -40 } : false,
    animate: isClosing ? { opacity: 0, x: 0 } : { opacity: 1, x: 0 },
    transition: isClosing ? { duration: CLOSE_FADE_SECONDS } : { duration: 0.25, delay: arriveDelay + order * 0.05 },
  })

  return (
    <section aria-label={place.name} className="flex items-center gap-5 py-6 md:gap-11 md:py-8">
      <motion.div
        {...flightProps(place, index)}
        className="relative z-10 ml-2 w-[120px] flex-none rounded-r-[5px] shadow-[0_16px_24px_-10px_rgba(50,35,10,.5),0_3px_6px_rgba(50,35,10,.22)] md:ml-5 md:w-[180px]"
        style={{ rotate: index % 2 === 0 ? -5 : 4 }}
        initial={isHiddenInStack && hasFlight ? { opacity: 0 } : false}
        animate={{ opacity: isHiddenInStack && isClosing ? 0 : 1 }}
      >
        <Link href={href} aria-label={`เปิดอ่าน${place.name}`} className="block">
          <span className="lift block">
            <PlaceCover place={place} />
          </span>
        </Link>
      </motion.div>

      <div className="flex min-w-0 flex-1 gap-3 overflow-x-auto px-1 py-3 md:gap-5">
        {place.photos.slice(0, PREVIEW_COUNT).map((photo, order) => (
          <motion.div key={photo.id} {...slideIn(order)} className="h-40 flex-[1_0_150px] md:h-[216px] md:min-w-[150px] md:flex-[1_1_0]">
            <Link
              href={href}
              aria-label={`เปิดอ่าน${place.name} รูปที่ ${order + 1}`}
              className={`block h-full bg-white p-2 pb-2 shadow-[0_8px_16px_-8px_rgba(50,35,10,.45),0_1px_3px_rgba(50,35,10,.2)] transition-transform hover:-translate-y-1.5 hover:rotate-0 motion-reduce:transition-none ${order % 2 === 0 ? '-rotate-1' : 'rotate-1'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL */}
              <img src={urls[photo.id]} alt="" className="h-full w-full object-cover" />
            </Link>
          </motion.div>
        ))}
        {remaining > 0 && (
          <motion.div {...slideIn(PREVIEW_COUNT)} className="h-40 w-[104px] flex-none md:h-[216px]">
            <Link href={href} className="flex h-full items-center justify-center text-center text-[17px] font-medium underline-offset-4 hover:underline">
              อีก {remaining} รูป
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  )
}

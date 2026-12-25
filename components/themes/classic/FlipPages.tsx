import { motion, useReducedMotion } from 'motion/react'
import { useState, type ReactNode } from 'react'

const TURN = { duration: 0.75, ease: [0.42, 0, 0.18, 1] as const }

type FlipPagesProps = {
  view: number // หน้าคู่ (หรือหน้า บนมือถือ) ที่ต้องการแสดง
  perView: 1 | 2
  renderPage: (pageIndex: number, isTurning: boolean) => ReactNode
  className?: string
}

// พลิกทั้งแผ่นรอบสัน แผ่นที่พลิกมีสองด้าน: หน้าเดิมกับหน้าถัดไป ขยับแค่ transform และ opacity
export default function FlipPages({ view, perView, renderPage, className = '' }: FlipPagesProps) {
  const reduceMotion = useReducedMotion()
  const [shown, setShown] = useState(view)
  if (reduceMotion && shown !== view) setShown(view)

  const isTurning = shown !== view
  const isForward = view > shown
  const page = (atView: number, side: number) => renderPage(atView * perView + side, isTurning)

  // แผ่นที่อยู่นิ่งข้างใต้: ฝั่งที่แผ่นพลิกจะไปทับยังเป็นหน้าเดิม ฝั่งที่เพิ่งเปิดออกเป็นหน้าใหม่
  // ใช้ pageIndex เป็น key เพื่อให้หน้าที่ไม่เปลี่ยนไม่ถูก remount และรูปไม่กะพริบ
  const stillIndices =
    perView === 2
      ? [(isForward ? shown : view) * perView, (isForward ? view : shown) * perView + 1]
      : [(isForward ? view : shown) * perView]

  return (
    <div className={`relative grid [perspective:2200px] ${perView === 2 ? 'grid-cols-2' : 'grid-cols-1'} ${className}`}>
      {stillIndices.map((pageIndex, side) => (
        <div key={`${side}-${pageIndex}`} className="relative min-h-0 min-w-0 overflow-hidden">
          {renderPage(pageIndex, isTurning)}
        </div>
      ))}
      {isTurning && (
        <>
          {/* เงาตกกระทบบนหน้าข้างใต้ขณะที่แผ่นกระดาษกำลังโค้งข้ามสัน */}
          {perView === 2 && (
            <motion.div
              key={`cast-${shown}-${view}`}
              aria-hidden
              className={`pointer-events-none absolute inset-y-0 z-10 w-1/2 ${isForward ? 'left-0' : 'right-0'}`}
              style={{
                background: isForward
                  ? 'linear-gradient(270deg, rgb(28 22 14 / 0.24), rgb(28 22 14 / 0.06) 38%, transparent 78%)'
                  : 'linear-gradient(90deg, rgb(28 22 14 / 0.24), rgb(28 22 14 / 0.06) 38%, transparent 78%)',
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.9, 0] }}
              transition={TURN}
            />
          )}
          <Leaf
            key={`${shown}-${view}`}
            perView={perView}
            isForward={isForward}
            front={perView === 2 ? page(shown, isForward ? 1 : 0) : page(isForward ? shown : view, 0)}
            back={perView === 2 ? page(view, isForward ? 0 : 1) : null}
            onDone={() => setShown(view)}
          />
        </>
      )}
    </div>
  )
}

type LeafProps = {
  perView: 1 | 2
  isForward: boolean
  front: ReactNode
  back: ReactNode
  onDone: () => void
}

function Leaf({ perView, isForward, front, back, onDone }: LeafProps) {
  const isLeftHalf = perView === 2 && !isForward
  const position = perView === 1 ? 'inset-0 origin-left' : isForward ? 'inset-y-0 right-0 w-1/2 origin-left' : 'inset-y-0 left-0 w-1/2 origin-right'
  // มือถือไม่มีหน้าซ้าย ถอยหลังคือแผ่นพลิกกลับเข้ามาจากนอกจอ
  const isReturning = perView === 1 && !isForward
  const from = isReturning ? -180 : 0
  const to = isReturning ? 0 : isForward ? -180 : 180
  const frontGutter = isLeftHalf ? 'gutter-left' : 'gutter-right'
  const backGutter = isLeftHalf ? 'gutter-right' : 'gutter-left'

  return (
    <motion.div
      aria-hidden
      inert
      className={`absolute z-20 [transform-style:preserve-3d] ${position}`}
      initial={{ rotateY: from, opacity: isReturning ? 0 : 1 }}
      // มือถือ: แผ่นจางหายช่วงท้าย เพราะพลิกออกไปนอกเล่ม
      animate={{ rotateY: to, opacity: perView === 2 ? 1 : isReturning ? [0, 1, 1] : [1, 1, 0] }}
      transition={TURN}
      onAnimationComplete={onDone}
    >
      <Face gutter={frontGutter} shade={[0, 0.28]} sheen={[0, 0.22, 0]}>{front}</Face>
      <Face gutter={backGutter} shade={[0.28, 0]} sheen={[0, 0.18, 0]} isBack>{back}</Face>
    </motion.div>
  )
}

function Face({
  children,
  gutter,
  shade,
  sheen,
  isBack = false,
}: {
  children: ReactNode
  gutter: string
  shade: number[]
  sheen: number[]
  isBack?: boolean
}) {
  return (
    // ใช้ inset box-shadow แทน border-l/border-r เพื่อไม่ให้ขนาดด้านในต่างจากหน้าจริง 1px ตอนเริ่ม/จบการพลิก
    <div
      className={`paper absolute inset-0 overflow-hidden backface-hidden ${
        isBack
          ? 'shadow-[inset_1px_0_0_rgba(30,24,16,0.1)] [transform:rotateY(180deg)]'
          : 'shadow-[inset_-1px_0_0_rgba(30,24,16,0.1)]'
      }`}
    >
      <div className={`${gutter} absolute inset-0`} />
      <div className="relative h-full">{children}</div>
      {/* แสงเหลือบพาดผ่านกระดาษหนาตอนโค้งรับแสง */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(105deg, transparent 22%, rgb(255 253 247 / 0.7) 50%, transparent 78%)',
        }}
        initial={{ opacity: sheen[0] }}
        animate={{ opacity: sheen }}
        transition={TURN}
      />
      <motion.div
        className="pointer-events-none absolute inset-0 bg-[#1e1b17]"
        initial={{ opacity: shade[0] }}
        animate={{ opacity: shade[1] }}
        transition={TURN}
      />
    </div>
  )
}

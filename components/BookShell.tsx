import { motion } from 'motion/react'
import type { ReactNode } from 'react'

type BookShellProps = {
  color: string
  isHidden?: boolean // จางเฉพาะตัวเล่ม ของในหน้าจัดการเอง
  canPrev?: boolean
  canNext?: boolean
  onPrev?: () => void
  onNext?: () => void
  className?: string
  children: ReactNode
}

// เล่มปกผ้าลินินที่กางอยู่: แผ่นปก ปึกกระดาษงาช้าง ริบบิ้นคั่นหน้า และมุมกระดาษแง้มชวนพลิก
export default function BookShell({
  color,
  isHidden = false,
  canPrev = false,
  canNext = false,
  onPrev,
  onNext,
  className = '',
  children,
}: BookShellProps) {
  return (
    <div className={`relative flex p-2.5 pb-5 md:p-4 md:pb-7 ${className}`}>
      <motion.div aria-hidden className="absolute inset-0" initial={false} animate={{ opacity: isHidden ? 0 : 1 }} transition={{ duration: 0.15 }}>
        {/* แผ่นปกแข็งผ้าลินิน */}
        <div className="cloth-board absolute inset-0 rounded-[18px]" style={{ backgroundColor: color }} />

        {/* ริบบิ้นคั่นหนังสือผ้าซาตินห้อยใต้ร่องสัน */}
        <div
          className="ribbon-bookmark absolute -bottom-7 left-1/2 hidden h-10 w-5 -translate-x-1/2 shadow-[0_6px_10px_rgba(28,22,14,0.28)] md:block"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 78%, #1e1b17)` }}
        />

        {/* ปึกกระดาษและหน้ากระดาษคู่ */}
        <div className="page-edges absolute inset-2.5 bottom-5 grid grid-cols-1 overflow-hidden rounded-[4px] md:inset-4 md:bottom-7 md:grid-cols-2">
          <div className="paper relative">
            <div className="md:gutter-left absolute inset-0" />
          </div>
          <div className="paper relative hidden md:block">
            <div className="gutter-right absolute inset-0" />
          </div>
          {/* เส้นร่องสันหนังสือตรงกลาง */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-black/14 md:block" />
        </div>
      </motion.div>

      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>

      {/* มุมกระดาษแง้มชวนพลิก (เดสก์ท็อป) ชี้แล้วมุมยกขึ้น กดเพื่อพลิกหน้าได้เลย */}
      {!isHidden && canPrev && onPrev && (
        <button
          type="button"
          onClick={onPrev}
          aria-label="พลิกกลับหน้าก่อนหน้า"
          className="corner-hit absolute bottom-7 left-4 z-30 hidden h-16 w-16 cursor-pointer overflow-hidden rounded-bl-[4px] focus-visible:outline-ink md:block"
        >
          <span
            aria-hidden
            className="corner-curl pointer-events-none absolute bottom-0 left-0 block h-12 w-12 origin-bottom-left"
            style={{
              background:
                'linear-gradient(45deg, #d7cfc2 0%, #eae3d6 45%, #fffdf8 50%, rgb(30 24 16 / 0.14) 51%, transparent 62%)',
            }}
          />
        </button>
      )}
      {!isHidden && canNext && onNext && (
        <button
          type="button"
          onClick={onNext}
          aria-label="พลิกไปหน้าถัดไป"
          className="corner-hit absolute right-4 bottom-7 z-30 hidden h-16 w-16 cursor-pointer overflow-hidden rounded-br-[4px] focus-visible:outline-ink md:block"
        >
          <span
            aria-hidden
            className="corner-curl pointer-events-none absolute right-0 bottom-0 block h-12 w-12 origin-bottom-right"
            style={{
              background:
                'linear-gradient(315deg, #d7cfc2 0%, #eae3d6 45%, #fffdf8 50%, rgb(30 24 16 / 0.14) 51%, transparent 62%)',
            }}
          />
        </button>
      )}
    </div>
  )
}

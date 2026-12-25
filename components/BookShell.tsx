import { motion } from 'motion/react'
import type { ReactNode } from 'react'

type BookShellProps = {
  color: string
  isHidden?: boolean // จางเฉพาะตัวเล่ม ของในหน้าจัดการเอง
  className?: string
  children: ReactNode
}

// เล่มที่กางอยู่: แผ่นปกสี ปึกกระดาษ และหน้ากระดาษ วางเป็นฉากหลังของ children
export default function BookShell({ color, isHidden = false, className = '', children }: BookShellProps) {
  return (
    <div className={`relative flex p-2.5 pb-5 md:p-4 md:pb-6 ${className}`}>
      <motion.div aria-hidden className="absolute inset-0" initial={false} animate={{ opacity: isHidden ? 0 : 1 }} transition={{ duration: 0.15 }}>
        <div className="absolute inset-0 rounded-[18px] shadow-[0_20px_36px_-18px_rgba(0,0,0,.45),0_3px_10px_rgba(0,0,0,.12)]" style={{ backgroundColor: color }} />
        <div className="page-edges absolute inset-2.5 bottom-5 grid grid-cols-1 md:inset-4 md:bottom-6 md:grid-cols-2">
          <div className="paper relative">
            <div className="md:gutter-left absolute inset-0" />
          </div>
          <div className="paper relative hidden md:block">
            <div className="gutter-right absolute inset-0" />
          </div>
        </div>
      </motion.div>
      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}

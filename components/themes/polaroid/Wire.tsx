import type { CSSProperties, ReactNode } from 'react'

const TILTS = [-3, 2, -1.5, 3, -2, 2]

// เชือกหย่อนหนึ่งเส้น ของที่แขวนเป็น <Hanger>
export function Wire({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`pl-wire ${className}`}>
      <svg aria-hidden className="pl-rope" preserveAspectRatio="none" viewBox="0 0 1000 40">
        <path d="M0 0Q500 76 1000 0" stroke="#765539" fill="none" strokeWidth="3" />
        <path d="M0 0Q500 76 1000 0" stroke="#d5b989" fill="none" strokeDasharray="3 2" />
      </svg>
      {children}
    </div>
  )
}

type HangerProps = {
  index: number
  at: number // ตำแหน่งตามแนวเชือก 0 ถึง 1 ใช้คำนวณว่าต้องหย่อนลงเท่าไร
  width?: number
  children: ReactNode
} & Record<`data-${string}`, string | number>

export function Hanger({ index, at, width, children, ...data }: HangerProps) {
  const style = {
    '--r': `${TILTS[index % TILTS.length]}deg`,
    '--clip': `${index % 2 ? -7 : 6}deg`,
    marginTop: `${15.2 * at * (1 - at) - 2}vh`,
    width,
  } as CSSProperties
  return (
    <div className="pl-hanger" style={style} {...data}>
      {children}
    </div>
  )
}

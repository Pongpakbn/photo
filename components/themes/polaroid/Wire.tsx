import type { CSSProperties, ReactNode } from 'react'

const TILTS = [-2.6, 1.9, -1.2, 2.2, -1.8, 2]
const SIDE = 0.06 // ระยะขอบซ้ายขวาของราว ตรงกับ padding ของ .pl-wire

// เชือกหย่อนเป็นโค้งเดียว: กล่องสูง 4vh ที่ t (0 ถึง 1 ตามความกว้าง) เชือกอยู่ต่ำจากขอบบน 15.2 * t * (1 - t) vh
const CORD = 'M0 0Q500 76 1000 0'
const { twists: TWISTS, fuzz: FUZZ } = cordTexture()

// เกลียวกับขุยของเชือกปอ คำนวณครั้งเดียวใช้ทุกเส้น
function cordTexture() {
  let twists = ''
  let fuzz = ''
  for (let x = 2; x < 1000; x += 3.6) {
    const y = 152 * (x / 1000) * (1 - x / 1000)
    twists += `M${x.toFixed(1)} ${(y - 1.9).toFixed(1)}q2 1.1 2.3 3.8`
    const stray = Math.sin(x * 17)
    if (Math.abs(stray) > 0.78) fuzz += `M${x.toFixed(1)} ${y.toFixed(1)}q1.6 ${(stray * 4.4).toFixed(1)} ${(4 + 2.4 * Math.cos(x)).toFixed(1)} ${(stray * 4).toFixed(1)}`
  }
  return { twists, fuzz }
}

// เชือกปอหนึ่งเส้น ของที่แขวนเป็น <Hanger>
export function Wire({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`pl-wire ${className}`}>
      <svg aria-hidden className="pl-rope" preserveAspectRatio="none" viewBox="0 0 1000 40" fill="none" strokeLinecap="round">
        <path d={FUZZ} stroke="#b6905e" strokeWidth="0.6" opacity="0.8" />
        <path d={CORD} stroke="#745037" strokeWidth="5" />
        <path d={CORD} stroke="#c49866" strokeWidth="3.9" transform="translate(0 -0.4)" />
        <path d={CORD} stroke="#ffe4ad" strokeWidth="1.3" transform="translate(0 -1.1)" />
        <path d={TWISTS} stroke="#6e482c" strokeWidth="1.1" opacity="0.8" />
        <path d={TWISTS} stroke="#ffdfa4" strokeWidth="0.7" transform="translate(1 0)" />
      </svg>
      {children}
    </div>
  )
}

type HangerProps = {
  index: number
  at: number // ตำแหน่งบนราว 0 ถึง 1 ไม่นับขอบสองข้าง ใช้คำนวณว่าต้องหย่อนลงเท่าไร
  narrowAt?: number // ตำแหน่งบนราวเมื่อจอแคบจัดช่องใหม่ CSS ใช้ --nudge เลื่อนตามเชือก
  width?: number
  children: ReactNode
} & Record<`data-${string}`, string | number>

// ระยะจากขอบบนของราวถึงจุดหนีบ (vh)
function sag(at: number) {
  const t = SIDE + at * (1 - 2 * SIDE)
  return 15.2 * t * (1 - t) - 2
}

export function Hanger({ index, at, narrowAt, width, children, ...data }: HangerProps) {
  const style = {
    '--r': `${TILTS[index % TILTS.length]}deg`,
    '--clip': `${index % 2 ? -4 : 3}deg`,
    marginTop: `${sag(at).toFixed(2)}vh`,
    '--nudge': narrowAt === undefined ? undefined : `${(sag(narrowAt) - sag(at)).toFixed(2)}vh`,
    width,
  } as CSSProperties
  return (
    <div className="pl-hanger" style={style} {...data}>
      {children}
    </div>
  )
}

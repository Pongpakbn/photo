// ชิ้นกระดาษที่ใช้หลายหน้าในธีมสแครปบุ๊ก เป็นของประดับ โปรแกรมอ่านจอข้ามไป
import type { CSSProperties } from 'react'

export function Clip() {
  const wire = 'M6 20V48a6 6 0 0 0 12 0V12a5 5 0 0 0-10 0V42a2 2 0 0 0 5 0V20'
  return (
    <svg aria-hidden className="sb-clip" viewBox="0 0 24 62" fill="none" strokeLinecap="round">
      <path d={wire} stroke="#0004" strokeWidth="2.6" transform="translate(1.4 1.6)" />
      <path d={wire} stroke="#8b8a86" strokeWidth="2.6" />
      <path d={wire} stroke="#f3f2ee" strokeWidth="0.9" transform="translate(-0.5 -0.4)" />
    </svg>
  )
}

// รอยดินสอขาวรูปจรวดกระดาษ
export function Flight({ className = 'sb-flight' }: { className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 380 130" fill="none" stroke="#fffaf0" strokeLinecap="round">
      <path d="M8 96C52 112 96 96 104 66C110 42 80 32 74 54C66 84 142 92 196 58C232 36 262 26 296 30" strokeWidth="2.4" strokeDasharray="7 8" />
      <path d="M4 88 14 104M15 88 3 103" strokeWidth="3" />
      <path d="M306 30 352 12 330 52 322 36ZM322 36 352 12" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  )
}

// ขอบกระดาษที่ฉีกด้วยมือ คำนวณครั้งเดียว ชั้นล่างเป็นเนื้อกระดาษขาว ชั้นบนเป็นหน้าที่พิมพ์เส้น
const tear = (seed: number, depth: number) => {
  const wave = (at: number) => (Math.sin(at * 0.9 + seed) * 0.4 + Math.sin(at * 2.7 + seed * 3) * 0.35 + Math.sin(at * 7.1 + seed) * 0.25 + 1) * depth
  const points: string[] = ['0% 0%', '100% 0%']
  for (let at = 0; at <= 48; at++) points.push(`calc(100% - ${wave(at).toFixed(2)}px) ${((at / 48) * 100).toFixed(1)}%`)
  for (let at = 0; at <= 60; at++) points.push(`${(100 - (at / 60) * 100).toFixed(1)}% calc(100% - ${wave(at + 60).toFixed(2)}px)`)
  return `polygon(${points.join(',')})`
}
export const TORN = { '--under': tear(2, 3), '--over': tear(2.35, 6) } as CSSProperties

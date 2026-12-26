import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import ThemeHeader from '@/components/ThemeHeader'
import { useLight } from './light'

const HEADER = { header: 'pl-header', brand: 'pl-brand', nav: 'pl-nav', button: 'pl-button', solid: 'pl-solid', icon: 'pl-ic' }

const BRAND = (
  <>
    <svg aria-hidden viewBox="0 0 40 40">
      <g transform="rotate(-12 20 20)">
        <rect x="3" y="6" width="25" height="29" rx="2" fill="currentColor" />
      </g>
      <g transform="rotate(9 20 20)">
        <rect x="10" y="4" width="26" height="31" rx="2" fill="var(--color-paper)" stroke="currentColor" strokeWidth="2" />
        <path fill="currentColor" d="M13 26V16l6-5 7 9 4-4 3 4v6Z" />
        <circle cx="29" cy="10" r="3" fill="#bf482d" />
      </g>
    </svg>
    สมุดรายปี
  </>
)

type WallProps = {
  back?: { href: string; label: string }
  actions?: ReactNode // ปุ่มในแถบหัว ต่อจากปุ่มค้นหา
  add?: string // ลิงก์ปุ่ม "เพิ่มสถานที่"
  plain?: boolean // ผนังเรียบ ให้รูปเด่น ใช้กับหน้าสถานที่
  children: ReactNode
}

// ผนังห้องกับแถบหัวที่ทุกหน้าของธีมใช้
export default function Wall({ back, actions, add, plain = false, children }: WallProps) {
  const { isEvening, toggle } = useLight()

  return (
    <main className={`pl-wall ${plain ? 'pl-plain' : ''}`}>
      {!plain && <div aria-hidden className="pl-light" />}
      <ThemeHeader
        classes={HEADER}
        brand={BRAND}
        back={back}
        leading={
          <button type="button" className="pl-button pl-square" onClick={toggle} aria-label="แสงค่ำ" aria-pressed={isEvening} title="เปลี่ยนแสงบนผนัง">
            <Icon name={isEvening ? 'moon' : 'sun'} className="pl-ic" />
          </button>
        }
        actions={actions}
        add={add}
      />
      {children}
    </main>
  )
}

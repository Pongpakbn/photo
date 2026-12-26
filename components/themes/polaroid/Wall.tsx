import Link from 'next/link'
import { useEffect, type ReactNode } from 'react'
import SearchButton from '@/components/SearchButton'
import { useLight } from './light'

const ICONS = {
  moon: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  plus: 'M12 4v16M4 12h16',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden className="pl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
      <path d={ICONS[name]} />
    </svg>
  )
}

function Brand() {
  return (
    <Link href="/" className="pl-brand">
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
    </Link>
  )
}

type WallProps = {
  back?: { href: string; label: string }
  actions?: ReactNode // ปุ่มในแถบหัว ต่อจากปุ่มแสง
  plain?: boolean // ผนังเรียบ ให้รูปเด่น ใช้กับหน้าสถานที่
  children: ReactNode
}

// ผนังห้องกับแถบหัวที่ทุกหน้าของธีมใช้
export default function Wall({ back, actions, plain = false, children }: WallProps) {
  const { isEvening, toggle } = useLight()

  // ฟอนต์โหลดเมื่อมีตัวหนังสือใช้ สั่งโหลดให้ครบทั้งไทยและละตินตั้งแต่เปิดหน้า จะได้อยู่ในแคชไว้ใช้ออฟไลน์
  useEffect(() => {
    for (const font of ['400 16px Anuphan', '600 16px Anuphan', '400 16px Chonburi']) {
      document.fonts?.load(font, 'กA1').catch(() => {})
    }
  }, [])

  return (
    <main className={`pl-wall ${plain ? 'pl-plain' : ''}`}>
      {!plain && <div aria-hidden className="pl-light" />}
      <header className="pl-header">
        <Brand />
        {back && (
          <Link href={back.href} className="pl-button">
            <Icon name="left" />
            {back.label}
          </Link>
        )}
        <div className="pl-nav">
          <button type="button" className="pl-button pl-square" onClick={toggle} aria-label="แสงค่ำ" aria-pressed={isEvening} title="เปลี่ยนแสงบนผนัง">
            <Icon name={isEvening ? 'moon' : 'sun'} />
          </button>
          <SearchButton className="pl-button" />
          {actions}
        </div>
      </header>
      {children}
    </main>
  )
}

export function AddLink({ href, label = 'เพิ่มสถานที่' }: { href: string; label?: string }) {
  return (
    <Link href={href} className="pl-solid">
      <Icon name="plus" />
      {label}
    </Link>
  )
}

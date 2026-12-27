import type { ReactNode } from 'react'
import HomeSpace from '@/components/HomeSpace'
import ThemeHeader from '@/components/ThemeHeader'

const HEADER = { header: 'pl-header', brand: 'pl-brand', nav: 'pl-nav', button: 'pl-button', solid: 'pl-solid', icon: 'pl-ic' }

type WallProps = {
  back?: { href: string; label: string }
  actions?: ReactNode // ปุ่มในแถบหัว ต่อจากปุ่มค้นหา
  add?: string // ลิงก์ปุ่ม "เพิ่มสถานที่"
  plain?: boolean // เงาใต้รูปเบาลง ใช้กับหน้าสถานที่ที่รูปเยอะ
  home?: boolean // หน้าแรกใช้แถบหัวของส่วนกลาง ตรงนี้แค่เว้นที่ให้
  children: ReactNode
}

// พื้นหลังกับแถบหัวที่ทุกหน้าของธีมใช้
export default function Wall({ back, actions, add, plain = false, home = false, children }: WallProps) {
  return (
    <main className={`pl-wall ${plain ? 'pl-plain' : ''}`}>
      {home ? <HomeSpace /> : <ThemeHeader classes={HEADER} back={back} actions={actions} add={add} />}
      {children}
    </main>
  )
}

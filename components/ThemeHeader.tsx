import Link from 'next/link'
import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import SearchButton from '@/components/SearchButton'

// โครงแถบหัวที่ทุกธีมใช้: ตราสมุด ปุ่มกลับ ค้นหา ปุ่มของหน้า และเพิ่มสถานที่ ธีมแต่งผ่าน CSS
type HeaderClasses = { header: string; brand: string; nav: string; button: string; solid: string; icon: string }

const BASE: HeaderClasses = { header: 'th-header', brand: 'th-brand', nav: 'th-nav', button: 'th-button', solid: 'th-solid', icon: 'th-ic' }

type ThemeHeaderProps = {
  classes?: HeaderClasses
  brand?: ReactNode // ตราของธีม ไม่ส่งมาใช้ชื่อสมุดอย่างเดียว
  back?: { href: string; label: string }
  leading?: ReactNode // ปุ่มที่อยู่ก่อนค้นหา
  actions?: ReactNode // ปุ่มของหน้า ต่อจากค้นหา
  add?: string // ลิงก์ปุ่ม "เพิ่มสถานที่"
}

export default function ThemeHeader({ classes = BASE, brand = 'สมุดรายปี', back, leading, actions, add }: ThemeHeaderProps) {
  return (
    <header className={classes.header}>
      <Link href="/" className={classes.brand}>
        {brand}
      </Link>
      {back && (
        <Link href={back.href} className={classes.button}>
          <Icon name="left" className={classes.icon} />
          {back.label}
        </Link>
      )}
      <div className={classes.nav}>
        {leading}
        <SearchButton className={classes.button} />
        {actions}
        {add && (
          <Link href={add} className={classes.solid}>
            <Icon name="plus" className={classes.icon} />
            เพิ่มสถานที่
          </Link>
        )}
      </div>
    </header>
  )
}

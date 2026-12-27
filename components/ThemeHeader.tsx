import Link from 'next/link'
import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import SearchButton from '@/components/SearchButton'

// โครงแถบหัวที่ทุกธีมใช้: โลโก้ ปุ่มกลับ ค้นหา ปุ่มของหน้า และเพิ่มสถานที่ ธีมแต่งผ่าน CSS
type HeaderClasses = { header: string; brand: string; nav: string; button: string; solid: string; icon: string }

const BASE: HeaderClasses = { header: 'th-header', brand: 'th-brand', nav: 'th-nav', button: 'th-button', solid: 'th-solid', icon: 'th-ic' }

type ThemeHeaderProps = {
  classes?: HeaderClasses
  back?: { href: string; label: string }
  leading?: ReactNode // ปุ่มที่อยู่ก่อนค้นหา
  actions?: ReactNode // ปุ่มของหน้า ต่อจากค้นหา
  add?: string // ลิงก์ปุ่ม "เพิ่มสถานที่"
}

export default function ThemeHeader({ classes = BASE, back, leading, actions, add }: ThemeHeaderProps) {
  return (
    <header className={`app-head ${classes.header}`}>
      <Link href="/" className={classes.brand}>
        <Logo isShort={back !== undefined} />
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
          <Link href={add} className={`max-md:min-w-11 max-md:justify-center max-md:px-3! ${classes.solid}`}>
            <Icon name="plus" className={classes.icon} />
            <span className="max-md:sr-only">เพิ่มสถานที่</span>
          </Link>
        )}
      </div>
    </header>
  )
}

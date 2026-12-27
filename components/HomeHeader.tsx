'use client'

import Link from 'next/link'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import SearchButton from '@/components/SearchButton'
import ThemeSwitcher from '@/components/ThemeSwitcher'

// ขนาดและฟอนต์กำหนดตายตัว ไม่ตามธีม สลับหน้าตาแล้วทุกอย่างอยู่ที่เดิม เปลี่ยนแค่สี
const BUTTON = 'inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-xl px-4 font-medium focus-visible:outline-3 focus-visible:outline-ink'

// แถบหัวของหน้าแรก ส่วนกลางวางไว้นอกธีม ธีมเว้นที่ให้ด้วย HomeSpace
export default function HomeHeader() {
  return (
    <header className="home-head z-40 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-[5%] py-3 text-[16px] leading-normal text-ink lg:absolute lg:inset-x-0 lg:top-0 lg:h-[92px] lg:flex-nowrap lg:py-0">
      <Link href="/" className="inline-flex min-h-11 flex-none items-center">
        <Logo />
      </Link>
      <ThemeSwitcher />
      <div className="flex flex-none items-center gap-3">
        <SearchButton className={`${BUTTON} border border-line bg-paper`} />
        <Link href="/add" className={`${BUTTON} bg-primary text-on-primary`}>
          <Icon name="plus" className="h-5 w-5 flex-none" />
          เพิ่มสถานที่
        </Link>
      </div>
      {/* เส้นคั่นอยู่ที่เดิมทุกธีม */}
      <span aria-hidden className="absolute inset-x-[5%] bottom-0 hidden border-b border-line lg:block" />
    </header>
  )
}

'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import HomeHeader from '@/components/HomeHeader'
import HomeSpace from '@/components/HomeSpace'
import { useThemeState } from '@/components/ThemeProvider'
import { BOOK_HREF } from '@/lib/routes'
import { NARROW_THEME_IDS, storeTheme, type ThemeId } from '@/lib/theme-choice'
import { THEMES } from '@/lib/themes'

// หน้าแรก: เห็นหน้าตาทุกแบบเป็นตาราง เพิ่มกี่แบบก็เรียงต่อไปได้ กดโลโก้จากที่ไหนก็กลับมาที่นี่
export default function Gallery({ backupPanel }: { backupPanel: ReactNode }) {
  const { chosenId, isWide, select } = useThemeState()
  const themes = THEMES.filter((theme) => isWide || NARROW_THEME_IDS.includes(theme.id))

  // select จดค่าหลังโหลดธีมเสร็จ แท็บใหม่อาจเปิดก่อนนั้น จึงจดให้ทันที
  function pick(id: ThemeId, isNewTab: boolean) {
    if (isNewTab) storeTheme(id)
    select(id)
  }

  return (
    <>
      <HomeHeader />
      <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col gap-8 px-[5%] pb-10">
        <HomeSpace />
        <section aria-labelledby="gallery-title" className="flex flex-col gap-5">
          <div className="text-center">
            <h1 id="gallery-title" className="font-display text-[28px]">
              เลือกหน้าตาที่จะเปิดดู
            </h1>
            <p className="text-muted">รูปชุดเดียวกันทุกแบบ เพิ่มครั้งเดียวดูได้หมด</p>
          </div>
          <ul className="flex flex-wrap justify-center gap-6">
            {themes.map((theme) => (
              <li key={theme.id} className="w-full max-w-[480px] md:w-[calc((100%-24px)/2)] lg:w-[calc((100%-48px)/3)] lg:max-w-none">
                {/* หน้าสมุดรอจนธีมที่กดโหลดเสร็จ โหลดไม่สำเร็จก็ใช้ตัวเดิมและบอกผู้ใช้ */}
                <Link
                  href={BOOK_HREF}
                  onClick={(event) => pick(theme.id, event.ctrlKey || event.metaKey || event.shiftKey)}
                  // คลิกกลางเปิดแท็บใหม่ไม่เรียก onClick ต้องจำที่เลือกไว้ให้แท็บนั้นด้วย
                  onAuxClick={(event) => event.button === 1 && pick(theme.id, true)}
                  className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3 text-center font-medium shadow-button transition-transform hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- ภาพตัวอย่างคงที่ ไม่ต้องย่อ */}
                  <img src={theme.preview} alt="" width={640} height={400} className="h-auto w-full rounded-lg border border-line" />
                  <span className="text-[18px]">
                    {theme.name}
                    {theme.id === chosenId && <span className="ml-2 text-[14px] font-normal text-muted">ใช้ล่าสุด</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div className="mt-auto">{backupPanel}</div>
      </main>
    </>
  )
}

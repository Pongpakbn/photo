'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import Logo from '@/components/Logo'
import { useThemeState } from '@/components/ThemeProvider'
import { THEMES } from '@/lib/themes'

// หน้าแรกของสมุดว่างบนจอกว้าง: เห็นหน้าตาทุกแบบแล้วเลือกก่อนเริ่ม มีรูปแล้วไม่ผ่านหน้านี้อีก
export default function Welcome({ backupPanel }: { backupPanel: ReactNode }) {
  const { chosenId, select } = useThemeState()

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col gap-8 px-12 py-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1 className="[&>.logo]:h-14">
          <Logo />
        </h1>
        <p className="text-[18px] text-muted">สมุดภาพท่องเที่ยว แยกตามปีและเดือน เก็บไว้ในเครื่องของคุณ</p>
      </header>

      <section aria-labelledby="welcome-themes" className="flex flex-col gap-4">
        <h2 id="welcome-themes" className="text-center font-display text-[26px]">
          เลือกหน้าตาแล้วเพิ่มที่แรก
        </h2>
        <ul className="grid grid-cols-2 gap-6 xl:grid-cols-4">
          {THEMES.map((theme) => (
            <li key={theme.id}>
              {/* เลือกแล้วไปหน้าเพิ่มรูปเลย ธีมโหลดต่อเบื้องหลัง โหลดไม่สำเร็จก็ยังใช้ตัวเดิมและเพิ่มรูปได้ */}
              <Link
                href="/add"
                onClick={() => select(theme.id)}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3 text-center font-medium shadow-button transition-transform hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ภาพตัวอย่างคงที่ ไม่ต้องย่อ */}
                <img src={theme.preview} alt="" width={640} height={400} className="h-auto w-full rounded-lg border border-line" />
                <span className="text-[18px]">
                  {theme.name}
                  {theme.id === chosenId && <span className="sr-only"> (ใช้อยู่)</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-center text-[15px] text-muted">เปลี่ยนภายหลังได้ที่ปุ่ม &quot;หน้าตา&quot;</p>
      </section>

      <div className="mt-auto">{backupPanel}</div>
    </main>
  )
}

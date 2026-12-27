'use client'

import { useThemeState } from '@/components/ThemeProvider'
import { THEMES } from '@/lib/themes'

// แถบสลับหน้าตาบนหน้าแรก เห็นครบทุกแบบโดยไม่ต้องกดเปิด มีธีมเดียวหรือจอเล็กไม่แสดง
export default function ThemeSwitcher() {
  const { chosenId, isWide, pendingId, select } = useThemeState()

  if (THEMES.length < 2 || !isWide) return null

  return (
    <div role="group" aria-label="หน้าตา" className="flex min-w-0 gap-1 overflow-x-auto p-1">
      {THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          aria-pressed={theme.id === chosenId}
          onClick={() => select(theme.id)}
          className="flex w-[84px] flex-none cursor-pointer flex-col items-center gap-1 rounded-lg py-1 text-[13px] leading-4 font-medium text-muted hover:text-ink focus-visible:outline-3 focus-visible:outline-ink aria-pressed:bg-paper aria-pressed:text-ink aria-pressed:shadow-button"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ภาพตัวอย่างคงที่ ไม่ต้องย่อ */}
          <img src={theme.preview} alt="" width={64} height={40} className="h-10 w-16 rounded border border-line" />
          {pendingId === theme.id ? 'กำลังโหลด' : theme.name}
        </button>
      ))}
    </div>
  )
}

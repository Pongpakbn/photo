'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useThemeState } from '@/components/ThemeProvider'
import type { ThemeId } from '@/lib/theme-choice'
import { THEMES } from '@/lib/themes'
import { usePopoverClose } from '@/lib/use-popover-close'

// ปุ่ม "หน้าตา" ที่หน้าแรก ธีมเป็นคนวางตำแหน่ง มีธีมเดียวหรือจอเล็กไม่แสดง
export default function ThemePicker() {
  const { chosenId, shownId, isWide, pendingId, select, refocusPickerRef, pickerButtonRef } = useThemeState()
  const [isOpen, setIsOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!refocusPickerRef.current) return
    refocusPickerRef.current = false
    pickerButtonRef.current?.focus()
  }, [refocusPickerRef, pickerButtonRef])

  const close = useCallback(() => setIsOpen(false), [])
  const leaveHandlers = usePopoverClose({ isOpen, close, container, button: pickerButtonRef })

  if (THEMES.length < 2 || !isWide) return null

  // เลือกธีมใหม่ให้รายการค้างไว้บอกว่ากำลังโหลด เลือกตัวที่ใช้อยู่ไม่มีอะไรต้องรอ ปิดเลย
  function choose(id: ThemeId) {
    select(id)
    if (id !== shownId) return
    setIsOpen(false)
    pickerButtonRef.current?.focus()
  }

  return (
    <div ref={container} className="relative" {...leaveHandlers}>
      <button ref={pickerButtonRef} type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="turn-button min-h-12">
        หน้าตา
      </button>
      {isOpen && (
        <ul aria-label="เลือกหน้าตา" className="paper absolute top-full right-0 z-40 mt-2 grid max-h-[calc(100dvh-7rem)] w-max grid-cols-3 gap-2 overflow-y-auto rounded-2xl border border-line p-3 text-ink">
          {THEMES.map((theme) => (
            <li key={theme.id}>
              <button
                type="button"
                aria-pressed={theme.id === chosenId}
                onClick={() => choose(theme.id)}
                className="flex w-[180px] flex-col items-center gap-2 rounded-lg p-2 font-medium outline-line aria-pressed:outline-3 aria-pressed:outline-ink"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ภาพตัวอย่างเล็ก ไม่ต้องย่อ */}
                <img src={theme.preview} alt="" width={160} height={100} className="rounded border border-line" />
                {pendingId === theme.id ? 'กำลังโหลด' : theme.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

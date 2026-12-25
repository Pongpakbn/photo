'use client'

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useThemeState } from '@/components/ThemeProvider'
import type { ThemeId } from '@/lib/theme-choice'
import { THEMES } from '@/lib/themes'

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

  // ฟังทั้งหน้า Esc และการคลิกข้างนอกต้องปิดได้แม้โฟกัสไม่ได้อยู่ในรายการ
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      pickerButtonRef.current?.focus()
    }
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setIsOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [isOpen, pickerButtonRef])

  if (THEMES.length < 2 || !isWide) return null

  // ปิดเมื่อโฟกัสย้ายไปที่อื่น ไม่มีปลายทางไม่นับ เช่น Safari ไม่โฟกัสปุ่มที่คลิก ถ้าปิดตอนนั้นคลิกจะหาย
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
  }

  // Tab ออกจากหน้าไปที่แถบของเบราว์เซอร์ก็ไม่มีปลายทางเหมือนกัน จึงดูหลังโฟกัสย้ายแล้วอีกชั้น
  function onTab(event: ReactKeyboardEvent) {
    if (event.key !== 'Tab') return
    setTimeout(() => {
      if (!container.current?.contains(document.activeElement)) setIsOpen(false)
    })
  }

  // เลือกธีมใหม่ให้รายการค้างไว้บอกว่ากำลังโหลด เลือกตัวที่ใช้อยู่ไม่มีอะไรต้องรอ ปิดเลย
  function choose(id: ThemeId) {
    select(id)
    if (id !== shownId) return
    setIsOpen(false)
    pickerButtonRef.current?.focus()
  }

  return (
    <div ref={container} className="relative" onBlur={onBlur} onKeyDown={onTab}>
      <button ref={pickerButtonRef} type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="turn-button min-h-12">
        หน้าตา
      </button>
      {isOpen && (
        <ul aria-label="เลือกหน้าตา" className="paper absolute top-full right-0 z-40 mt-2 flex w-max gap-3 rounded-2xl border border-line p-3">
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

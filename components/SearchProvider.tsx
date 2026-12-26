'use client'

import { usePathname } from 'next/navigation'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import SearchDialog from '@/components/SearchDialog'
import { noteSaver } from '@/lib/use-note-draft'

// ผลที่เพิ่งเลือก หน้าสถานที่ที่เปิดอยู่แล้วไม่ mount ใหม่ จึงต้องรับจากตรงนี้
export type Picked = { placeId: string; photoId?: string }

type SearchState = { open: () => void; picked?: Picked }

const SearchContext = createContext<SearchState | null>(null)

export function useSearch(): SearchState {
  const state = useContext(SearchContext)
  if (!state) throw new Error('ต้องอยู่ใต้ SearchProvider')
  return state
}

// กำลังฉายรูป กำลังเขียนโน้ตหลังรูป หรือโน้ตของรูปที่เปิดอยู่ยังบันทึกไม่สำเร็จ ห้ามเปิดทับหรือพาออกไป
function isBusy(): boolean {
  if (document.querySelector('.slideshow, .viewer-card[data-flipped]')) return true
  return document.querySelector('.viewer-backdrop') !== null && noteSaver.hasUnsaved()
}

// ช่องค้นหาของทั้งแอป เปิดจากปุ่ม "ค้นหา" หรือ Ctrl+K / Cmd+K ทุกหน้ายกเว้นหน้าเพิ่มและแก้ไข
export default function SearchProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const canSearch = pathname !== '/add'
  const [openedOn, setOpenedOn] = useState<string>()
  const [picked, setPicked] = useState<Picked>()

  // เปลี่ยนหน้าด้วยปุ่ม Back ขณะเปิดช่องค้นหาอยู่ ให้ปิด
  if (openedOn !== undefined && openedOn !== pathname) setOpenedOn(undefined)

  useEffect(() => {
    if (!canSearch) return
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
      // ดู code ด้วย เพราะแป้นภาษาไทย event.key ของปุ่ม K เป็น "า" ได้
      if (event.code !== 'KeyK' && event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      if (!isBusy()) setOpenedOn(pathname)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canSearch, pathname])

  return (
    <SearchContext.Provider value={{ open: () => setOpenedOn(pathname), picked }}>
      {children}
      {openedOn !== undefined && <SearchDialog onClose={() => setOpenedOn(undefined)} onPick={setPicked} />}
    </SearchContext.Provider>
  )
}

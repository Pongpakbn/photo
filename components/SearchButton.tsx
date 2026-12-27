'use client'

import { useSearch } from '@/components/SearchProvider'

// ปุ่ม "ค้นหา" ธีมเป็นคนวางตำแหน่งและให้คลาสตามหน้าตาของตัวเอง
export default function SearchButton({ className }: { className: string }) {
  const { open } = useSearch()
  // ธีมแสดงหลังโหลดในเครื่องแล้วเท่านั้น จึงอ่าน navigator ตอน render ได้
  const isMac = typeof navigator !== 'undefined' && /Mac|iPad|iPhone/.test(navigator.platform)

  return (
    <button type="button" className={`max-md:min-w-11 max-md:justify-center ${className}`} onClick={open} aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}>
      <svg aria-hidden className="h-5 w-5 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8">
        <path d="M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6" />
      </svg>
      <span className="max-md:sr-only">ค้นหา</span>
      <kbd aria-hidden className="hidden rounded border border-current/35 px-1.5 font-sans text-[13px] leading-5 font-normal lg:block">
        {isMac ? '⌘ K' : 'Ctrl K'}
      </kbd>
    </button>
  )
}

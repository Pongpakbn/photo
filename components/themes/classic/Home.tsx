import Link from 'next/link'
import Logo from '@/components/Logo'
import SearchButton from '@/components/SearchButton'
import MemoryCard from '@/components/themes/classic/MemoryCard'
import YearBook from '@/components/themes/classic/YearBook'
import type { HomeProps } from '@/lib/themes'

export default function Home({ years, isEmpty, memory, yearColors, onPickYearColor, backupPanel, themePicker }: HomeProps) {
  // มีการ์ด "วันนี้ในสมุด" แล้วบีบระยะ ปุ่มสีปกใต้เล่มจะได้อยู่ในจอแรกที่ 1280x800
  return (
    <main className={`desk flex min-h-dvh flex-col px-4 pb-12 md:px-14 ${memory ? 'gap-3 pt-6' : 'gap-10 pt-10'}`}>
      <header className={`flex flex-wrap items-end justify-between gap-4 border-b border-line/80 ${memory ? 'pb-4' : 'pb-6'}`}>
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium tracking-[0.2em] text-muted">คอลเลกชันภาพถ่าย</p>
          <h1 className="[&>.logo]:h-14"><Logo /></h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchButton className="turn-button min-h-12" />
          {themePicker}
          <Link href="/add" className="inline-flex min-h-12 items-center rounded-button bg-primary px-6 text-[17px] font-medium text-on-primary shadow-[0_10px_20px_-10px_rgba(30,24,16,.65)] transition-transform hover:-translate-y-0.5 focus-visible:outline-ink motion-reduce:transition-none">
            {isEmpty ? 'เพิ่มที่แรก' : 'เพิ่มสถานที่'}
          </Link>
        </div>
      </header>

      {memory && <MemoryCard {...memory} />}

      <div className={`flex flex-1 flex-wrap content-center items-start justify-center gap-14 ${memory ? 'py-2' : 'py-6'}`}>
        {years.map((summary, index) => (
          <YearBook
            key={summary.year}
            {...summary}
            color={yearColors[summary.year]}
            onPickColor={(color) => onPickYearColor(summary.year, color)}
            isLatest={index === years.length - 1}
          />
        ))}
      </div>

      {!isEmpty && <p className="text-center text-[15px] text-muted">ช่องสีบนปกคือเดือนที่มีเรื่องแล้ว · ชี้ปกเพื่อแง้มดูเล่ม</p>}
      {backupPanel}
    </main>
  )
}

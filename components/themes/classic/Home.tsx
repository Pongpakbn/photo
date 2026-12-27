import HomeSpace from '@/components/HomeSpace'
import MemoryCard from '@/components/themes/classic/MemoryCard'
import YearBook from '@/components/themes/classic/YearBook'
import type { HomeProps } from '@/lib/themes'

export default function Home({ years, isEmpty, memory, yearColors, onPickYearColor, backupPanel }: HomeProps) {
  // มีการ์ด "วันนี้ในสมุด" แล้วบีบระยะ ปุ่มสีปกใต้เล่มจะได้อยู่ในจอแรกที่ 1280x800
  return (
    <main className={`desk flex min-h-dvh flex-col px-4 pb-12 md:px-14 ${memory ? 'gap-3 pt-6 lg:pt-0' : 'gap-10 pt-10 lg:pt-0'}`}>
      <HomeSpace />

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

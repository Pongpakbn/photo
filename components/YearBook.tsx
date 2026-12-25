import { useLiveQuery } from 'dexie-react-hooks'
import Link from 'next/link'
import { useState } from 'react'
import ColorPicker from '@/components/ColorPicker'
import { inkOn, paler } from '@/lib/color'
import { getYearColor, setYearColor, type YearSummary } from '@/lib/store'
import { MONTH_ABBRS } from '@/lib/thai-date'

function monthCell(places: YearSummary['places'], month: number, abbr: string) {
  const first = places.find((place) => place.month === month)
  if (!first) {
    return (
      <span
        key={month}
        className="flex aspect-square items-center justify-center rounded-[7px] border border-current/12 bg-black/10 text-[11px] font-medium opacity-55"
      >
        {abbr}
      </span>
    )
  }
  return (
    <span
      key={month}
      className="flex aspect-square items-center justify-center rounded-[7px] text-[11px] font-semibold text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_4px_rgba(0,0,0,0.16)]"
      style={{ background: paler(first.color, 44) }}
    >
      {abbr}
    </span>
  )
}

export default function YearBook({ year, places, isLatest }: YearSummary & { isLatest: boolean }) {
  const color = useLiveQuery(() => getYearColor(year), [year])
  const [isPicking, setIsPicking] = useState(false)
  if (!color) return null

  return (
    <div className={`flex max-w-full flex-col items-center gap-4 ${isLatest ? 'w-[340px]' : 'w-[290px]'}`}>
      {/* เล่มปกแข็งผ้าลินิน ชี้แล้วปกแง้มพร้อมแสงเหลือบเฉียงเห็นปึกกระดาษงาช้างข้างใน */}
      <div className="relative w-full">
        <Link
          href={`/${year}`}
          aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}
          className="hardback relative block aspect-[3/4] w-full [perspective:1400px] focus-visible:outline-ink"
        >
          {/* ปกหลัง */}
          <span
            aria-hidden
            className="cloth-cover absolute inset-0 rounded-l-[8px] rounded-r-[20px] shadow-[0_28px_42px_-18px_rgba(30,22,12,.55),0_10px_18px_-8px_rgba(30,22,12,.28)]"
            style={{ backgroundColor: color }}
          />
          {/* ปึกกระดาษงาช้างด้านใน */}
          <span
            aria-hidden
            className="paper absolute inset-y-2.5 right-2.5 left-4 rounded-r-[13px] shadow-[inset_-8px_0_10px_-5px_rgba(30,22,12,.32),inset_0_1px_0_rgba(255,255,255,.7)]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent 0 2px, rgba(30,22,12,0.04) 2px 3px)',
            }}
          />
          {/* ปกหน้าผ้าลินิน */}
          <span
            className="hardback-cover cloth-cover absolute inset-0 flex origin-left flex-col justify-between overflow-hidden rounded-l-[8px] rounded-r-[20px] p-7 pl-9"
            style={{ backgroundColor: color, color: inkOn(color) }}
          >
            {/* แสงเหลือบเฉียงเวลาแง้มปก */}
            <span
              aria-hidden
              className="cover-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-2/3"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,253,245,0.22), transparent)',
              }}
            />

            <span className="relative flex items-start justify-between gap-2 border-b border-current/20 pb-3">
              <span className="pt-2 text-[11px] font-medium tracking-[0.22em] opacity-75">
                บันทึกประจำปี
              </span>
              <span className="font-display text-[68px] leading-[1.05] drop-shadow-[0_1px_0_rgba(0,0,0,0.18)]">
                {year}
              </span>
            </span>

            <span className="relative grid grid-cols-4 gap-2">
              {MONTH_ABBRS.map((abbr, index) => monthCell(places, index + 1, abbr))}
            </span>

            <span className="relative flex items-center justify-between border-t border-current/20 pt-3 text-[15px] font-medium">
              <span>{places.length} สถานที่</span>
              <span className="text-[11px] tracking-[0.2em] opacity-70">VOL. {year}</span>
            </span>
          </span>
        </Link>
        {/* เงาตกพื้นให้เล่มดูตั้งอยู่บนโต๊ะจริง */}
        <div aria-hidden className="pointer-events-none mx-auto -mt-2 h-3.5 w-[84%] rounded-full bg-[#241b12]/22 blur-md" />
      </div>

      <button type="button" aria-expanded={isPicking} onClick={() => setIsPicking(!isPicking)} className="turn-button">
        <span aria-hidden className="h-4 w-4 rounded-full ring-1 ring-black/15" style={{ backgroundColor: color }} />
        สีปก {year}
      </button>
      {isPicking && <ColorPicker value={color} onChange={(picked) => setYearColor(year, picked)} />}
    </div>
  )
}

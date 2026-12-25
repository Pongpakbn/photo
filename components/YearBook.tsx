import { useLiveQuery } from 'dexie-react-hooks'
import Link from 'next/link'
import { useState } from 'react'
import ColorPicker from '@/components/ColorPicker'
import { inkOn, paler } from '@/lib/color'
import { getYearColor, setYearColor, type YearSummary } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'

function monthCell(places: YearSummary['places'], month: number) {
  const first = places.find((place) => place.month === month)
  if (!first) return <span key={month} className="aspect-square rounded-md bg-black/15" />
  return <span key={month} className="aspect-square rounded-md" style={{ background: paler(first.color, 45) }} />
}

export default function YearBook({ year, places, isLatest }: YearSummary & { isLatest: boolean }) {
  const color = useLiveQuery(() => getYearColor(year), [year])
  const [isPicking, setIsPicking] = useState(false)
  if (!color) return null

  return (
    <div className={`flex max-w-full flex-col items-center gap-3 ${isLatest ? 'w-[340px]' : 'w-[290px]'}`}>
      {/* เล่มปกแข็ง ชี้แล้วปกแง้มเห็นกระดาษข้างใน */}
      <Link
        href={`/${year}`}
        aria-label={`เปิดเล่มปี ${year} มี ${places.length} สถานที่`}
        className="hardback relative block aspect-[3/4] w-full [perspective:1400px] focus-visible:outline-ink"
      >
        <span aria-hidden className="absolute inset-0 rounded-[20px] shadow-[0_24px_30px_-16px_rgba(50,35,10,.6)]" style={{ backgroundColor: color }} />
        <span aria-hidden className="paper absolute inset-y-2 right-2 left-3 rounded-r-[14px] shadow-[inset_-6px_0_8px_-4px_rgba(0,0,0,.3)]" />
        <span
          className="hardback-cover absolute inset-0 flex origin-left flex-col justify-between rounded-[20px] p-7"
          style={{ backgroundColor: color, color: inkOn(color) }}
        >
          <span className="text-right font-display text-[72px] leading-[1.3]">{year}</span>
          <span className="grid grid-cols-4 gap-2">
            {MONTH_NAMES.map((_, index) => monthCell(places, index + 1))}
          </span>
          <span className="text-[17px] font-medium">{places.length} สถานที่</span>
        </span>
      </Link>

      <button type="button" aria-expanded={isPicking} onClick={() => setIsPicking(!isPicking)} className="turn-button border border-line">
        <span aria-hidden className="h-4 w-4 rounded-full" style={{ backgroundColor: color }} />
        สีปก {year}
      </button>
      {isPicking && <ColorPicker value={color} onChange={(picked) => setYearColor(year, picked)} />}
    </div>
  )
}

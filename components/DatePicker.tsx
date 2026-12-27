import { useId, useRef, useState } from 'react'
import type { DateSource, YearMonth } from '@/lib/auto-fill'
import { MONTH_ABBRS, MONTH_NAMES } from '@/lib/thai-date'

type MonthPickerProps = {
  month: number // 1 ถึง 12
  onChange: (month: number) => void
}

// ใช้ radio จริง ลูกศรบนคีย์บอร์ดเลื่อนเลือกได้เอง
function MonthPicker({ month, onChange }: MonthPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">เดือน</legend>
      <div className="grid max-w-[420px] grid-cols-4 gap-2">
        {MONTH_ABBRS.map((abbr, index) => (
          <label key={abbr} className="cursor-pointer">
            <input
              type="radio"
              name="month"
              aria-label={MONTH_NAMES[index]}
              checked={month === index + 1}
              onChange={() => onChange(index + 1)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center justify-center rounded-button font-ui border border-line transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:border-ink">
              {abbr}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type YearPickerProps = {
  year: number
  firstYear: number
  lastYear: number
  onChange: (year: number) => void
}

function YearPicker({ year, firstYear, lastYear, onChange }: YearPickerProps) {
  const step = (amount: number) => onChange(Math.min(lastYear, Math.max(firstYear, year + amount)))

  return (
    <div role="group" aria-label="ปี" className="flex flex-col gap-2">
      <span aria-hidden className="font-medium">ปี</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="ปีก่อนหน้า" aria-disabled={year <= firstYear} onClick={() => step(-1)} className="turn-button min-w-11 justify-center border border-line">
          ‹
        </button>
        <output aria-live="polite" className="min-w-20 text-center font-display text-[28px]">{year}</output>
        <button type="button" aria-label="ปีถัดไป" aria-disabled={year >= lastYear} onClick={() => step(1)} className="turn-button min-w-11 justify-center border border-line">
          ›
        </button>
      </div>
    </div>
  )
}

const monthYear = ({ year, month }: YearMonth) => `${MONTH_ABBRS[month - 1]} ${year}`

type DateFieldProps = YearMonth & {
  firstYear: number
  lastYear: number
  source: DateSource
  photoDate?: YearMonth // มีเมื่อเดือนที่เลือกไม่ตรงกับรูป
  onPick: (date: YearMonth) => void
}

// เดือนและปีย่อเหลือบรรทัดเดียว กางเองเฉพาะตอนที่ยังไม่รู้เดือนจริง ผู้ใช้กางหรือย่อเองแล้วยึดตามนั้น
export default function DateField({ year, month, firstYear, lastYear, source, photoDate, onPick }: DateFieldProps) {
  const [openByUser, setOpenByUser] = useState<boolean>()
  const toggle = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const [hasFocus, setHasFocus] = useState(false) // โฟกัสอยู่ในตัวเลือก
  const [lastSource, setLastSource] = useState(source)
  // รูปโหลดเสร็จระหว่างที่โฟกัสอยู่ในตัวเลือก ห้ามย่อหนี แค่เคยกด Tab ผ่านไม่นับ
  if (source !== lastSource) {
    setLastSource(source)
    if (lastSource === 'today' && hasFocus) setOpenByUser(true)
  }
  const isOpen = openByUser ?? source === 'today'

  return (
    <div role="group" aria-label="เดือนและปี" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4">
        <span className="font-medium">เดือนและปี</span>
        <span className="text-[22px] font-semibold">{monthYear({ year, month })}</span>
        <button ref={toggle} type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpenByUser(!isOpen)} className="min-h-11 min-w-11 underline">
          {isOpen ? 'ย่อ' : 'เปลี่ยน'}
        </button>
      </div>
      <p aria-live="polite" className="text-[15px] text-muted empty:-mt-2">
        {source === 'photo' ? 'เติมจากวันถ่ายในรูป' : ''}
      </p>
      <div aria-live="polite" className="empty:-mt-2">
        {photoDate && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-md bg-notice px-3 py-1">
            <span>รูปถ่าย {monthYear(photoDate)}</span>
            <button
              type="button"
              className="min-h-11 font-medium underline"
              onClick={() => {
                onPick(photoDate)
                toggle.current?.focus() // ปุ่มนี้หายไปหลังกด
              }}
            >
              ใช้เดือนและปีจากรูป
            </button>
          </div>
        )}
      </div>
      <div
        id={panelId}
        hidden={!isOpen}
        className="flex flex-col gap-4"
        onFocus={() => setHasFocus(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false)
        }}
      >
        <MonthPicker
          month={month}
          onChange={(picked) => {
            setOpenByUser(true)
            onPick({ year, month: picked })
          }}
        />
        <YearPicker
          year={year}
          firstYear={firstYear}
          lastYear={lastYear}
          onChange={(picked) => {
            setOpenByUser(true)
            onPick({ year: picked, month })
          }}
        />
      </div>
    </div>
  )
}

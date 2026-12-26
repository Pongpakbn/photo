import { MONTH_ABBRS, MONTH_NAMES } from '@/lib/thai-date'

type MonthPickerProps = {
  month: number // 1 ถึง 12
  onChange: (month: number) => void
}

// ใช้ radio จริง ลูกศรบนคีย์บอร์ดเลื่อนเลือกได้เอง
export function MonthPicker({ month, onChange }: MonthPickerProps) {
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

export function YearPicker({ year, firstYear, lastYear, onChange }: YearPickerProps) {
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

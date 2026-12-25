import { COVER_COLORS } from '@/lib/cover-colors'

const SWATCH = 'h-11 w-11 rounded-full border-4 border-surface'
const SELECTED = 'outline-3 outline-ink'
const UNSELECTED = 'outline outline-line'
const WHEEL = 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)'

type ColorPickerProps = {
  value: string // #rrggbb
  onChange: (color: string) => void
}

// สีแนะนำ กับวงล้อที่เปิดตัวเลือกสีของระบบ
export default function ColorPicker({ value, onChange }: ColorPickerProps) {
  const isCustom = !COVER_COLORS.some((color) => color.value === value)

  return (
    <div className="flex flex-wrap gap-3">
      {COVER_COLORS.map((color) => (
        <button
          key={color.value}
          type="button"
          aria-label={color.name}
          aria-pressed={color.value === value}
          onClick={() => onChange(color.value)}
          className={`${SWATCH} ${color.value === value ? SELECTED : UNSELECTED}`}
          style={{ backgroundColor: color.value }}
        />
      ))}
      <label
        className={`${SWATCH} relative cursor-pointer focus-within:outline-3 focus-within:outline-ink ${isCustom ? SELECTED : UNSELECTED}`}
        style={{ background: WHEEL }}
      >
        <input
          type="color"
          aria-label="เลือกสีเอง"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}

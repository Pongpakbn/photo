'use client'

import { useCallback, useRef, useState, type CSSProperties } from 'react'
import ColorPicker from '@/components/ColorPicker'
import { usePopoverClose } from '@/lib/use-popover-close'

type YearColorButtonProps = {
  year: number
  color: string
  onPick: (color: string) => void
  classes?: { wrap: string; button: string; dot: string; picker: string }
  isCompact?: boolean // เห็นแค่จุดสี ข้อความมีให้โปรแกรมอ่านจอ
}

const BASE = { wrap: 'th-year-color', button: 'th-button', dot: 'th-dot', picker: 'th-picker' }

// ปุ่มสีปกปีกับช่องเลือกสี อยู่ข้างแต่ละปีที่หน้าแรก นอกลิงก์ของปี
export default function YearColorButton({ year, color, onPick, classes = BASE, isCompact = false }: YearColorButtonProps) {
  const [isPicking, setIsPicking] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  const pickerButton = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setIsPicking(false), [])
  const leaveHandlers = usePopoverClose({ isOpen: isPicking, close, container: picker, button: pickerButton })

  return (
    <div ref={picker} className={classes.wrap} {...leaveHandlers}>
      <button ref={pickerButton} type="button" className={classes.button} aria-expanded={isPicking} onClick={() => setIsPicking(!isPicking)}>
        <i aria-hidden className={classes.dot} style={{ '--c': color } as CSSProperties} />
        <span className={isCompact ? 'sr-only' : undefined}>สีปก {year}</span>
      </button>
      {isPicking && (
        <div className={classes.picker}>
          <ColorPicker value={color} onChange={onPick} />
        </div>
      )}
    </div>
  )
}

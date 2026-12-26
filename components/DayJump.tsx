'use client'

import { useState, type ReactNode } from 'react'
import Icon from '@/components/Icon'

// ธีมใส่ id นี้ (กับ tabIndex={-1}) ที่ป้ายของวัน
export const dayId = (key: string) => `day-${key}`

const BUTTON_LIMIT = 10 // เกินนี้เป็นรายการเลือก แถบจึงสูงไม่เกินสองบรรทัด

type DayJumpProps = {
  groups: { key: string; label?: string }[]
  classes?: { nav: string; button: string; select: string; icon: string }
  icon?: ReactNode
  scroll?: ScrollIntoViewOptions // ค่าที่ต่างจากเลื่อนแนวตั้งตามปกติ เช่นฟิล์มเลื่อนแนวนอน
}

const BASE = { nav: 'th-jump', button: 'th-button th-chip', select: 'th-chip', icon: 'th-ic' }

// ทริปที่เกินหนึ่งวัน กระโดดไปวันอื่นได้จากแถบนี้
export default function DayJump({ groups, classes = BASE, icon, scroll }: DayJumpProps) {
  const [chosen, setChosen] = useState(0)
  const index = Math.min(chosen, groups.length - 1)

  function jump(to: number, control: HTMLElement, shouldFocus: boolean) {
    const label = document.getElementById(dayId(groups[to].key))
    setChosen(to)
    if (!label) return
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // แถบนี้ค้างอยู่ด้านบน เว้นให้พ้นป้ายวัน
    label.style.scrollMarginTop = `${control.closest('nav')!.offsetHeight + 12}px`
    if (shouldFocus) label.focus({ preventScroll: true })
    label.scrollIntoView({ block: 'start', behavior: isStill ? 'auto' : 'smooth', ...scroll })
  }

  return (
    <nav aria-label="กระโดดไปวัน" className={classes.nav}>
      {icon ?? <Icon name="arrow" className={classes.icon} />}
      {groups.length <= BUTTON_LIMIT ? (
        groups.map((group, to) => (
          <button key={group.key} type="button" className={classes.button} onClick={(event) => jump(to, event.currentTarget, true)}>
            {group.label}
          </button>
        ))
      ) : (
        <>
          <button type="button" className={classes.button} aria-disabled={index === 0} onClick={(event) => index > 0 && jump(index - 1, event.currentTarget, false)}>
            <Icon name="left" className={classes.icon} />
            วันก่อน
          </button>
          {/* เลือกแล้วไม่ย้ายโฟกัส ไม่อย่างนั้นเลื่อนเลือกด้วยลูกศรไม่ได้ */}
          <select aria-label="เลือกวัน" className={classes.select} value={index} onChange={(event) => jump(Number(event.target.value), event.target, false)}>
            {groups.map((group, to) => (
              <option key={group.key} value={to}>
                {group.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={classes.button}
            aria-disabled={index === groups.length - 1}
            onClick={(event) => index < groups.length - 1 && jump(index + 1, event.currentTarget, false)}
          >
            วันถัดไป
            <Icon name="right" className={classes.icon} />
          </button>
        </>
      )}
    </nav>
  )
}

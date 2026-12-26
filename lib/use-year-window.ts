import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { YearSummary } from './store'

// รายการปีที่หน้าแรก ใหม่ไปเก่า เกิน perPage เลื่อนทีละปีด้วยปุ่มหรือลูกศร
// ธีมใส่ containerRef กับ onKeyDown ที่กล่องของรายการ และ data-year-link="<ปี>" ที่ลิงก์ของปี
export function useYearWindow(years: YearSummary[], perPage: number, axis: 'x' | 'y' = 'x') {
  const newestFirst = [...years].reverse()
  const [start, setStart] = useState(0)
  const maxStart = Math.max(0, newestFirst.length - perPage)
  const offset = Math.min(start, maxStart)
  const containerRef = useRef<HTMLDivElement>(null)
  const focusYear = useRef<number>(null) // ปีที่ต้องโฟกัสหลังรายการเลื่อน

  const linkOf = (year: number) => containerRef.current?.querySelector<HTMLElement>(`[data-year-link="${year}"]`)

  useEffect(() => {
    if (focusYear.current === null) return
    linkOf(focusYear.current)?.focus()
    focusYear.current = null
  }, [offset])

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const [previous, following] = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    const step = event.key === previous ? -1 : event.key === following ? 1 : 0
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-year-link]')
    if (!step || !current) return
    const next = newestFirst.findIndex((item) => item.year === Number(current.dataset.yearLink)) + step
    const year = newestFirst[next]?.year
    if (year === undefined) return
    event.preventDefault()
    if (next >= offset && next < offset + perPage) return void linkOf(year)?.focus()
    focusYear.current = year
    setStart(offset + step)
  }

  return {
    shown: newestFirst.slice(offset, offset + perPage),
    hasMore: maxStart > 0,
    isNewest: offset === 0,
    isOldest: offset === maxStart,
    newer: () => offset > 0 && setStart(offset - 1),
    older: () => offset < maxStart && setStart(offset + 1),
    containerRef,
    onKeyDown,
  }
}

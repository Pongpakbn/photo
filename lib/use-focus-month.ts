import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

// ลิงก์ ?m= (เช่นกลับจากหน้าสถานที่) โฟกัสเดือนนั้น ธีมใส่ data-month="<เดือน>" ที่กล่องของเดือน
export function useFocusMonth(year: number) {
  const month = Number(useSearchParams().get('m'))

  useEffect(() => {
    if (!month) return
    const target = document.querySelector<HTMLElement>(`[data-month="${month}"] a`)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  }, [month, year])
}

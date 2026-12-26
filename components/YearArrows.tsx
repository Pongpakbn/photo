import Icon from '@/components/Icon'
import type { useYearWindow } from '@/lib/use-year-window'

type YearArrowsProps = {
  window: Pick<ReturnType<typeof useYearWindow>, 'hasMore' | 'isNewest' | 'isOldest' | 'newer' | 'older'>
  isVertical?: boolean
}

// ปุ่มเลื่อนรายการปี แสดงเมื่อมีปีเกินหนึ่งหน้า
export default function YearArrows({ window: years, isVertical = false }: YearArrowsProps) {
  if (!years.hasMore) return null
  return (
    <div className="th-arrows">
      <button type="button" className="th-button" onClick={years.newer} aria-disabled={years.isNewest}>
        <Icon name={isVertical ? 'up' : 'left'} />
        ปีใหม่กว่า
      </button>
      <button type="button" className="th-button" onClick={years.older} aria-disabled={years.isOldest}>
        ปีเก่ากว่า
        <Icon name={isVertical ? 'down' : 'right'} />
      </button>
    </div>
  )
}

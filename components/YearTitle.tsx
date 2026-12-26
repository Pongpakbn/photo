import Link from 'next/link'
import type { CSSProperties } from 'react'
import Icon from '@/components/Icon'

type YearTitleProps = {
  year: number
  color: string
  classes?: { wrap: string; button: string; heading: string; dot: string; icon: string }
}

const BASE = { wrap: 'th-year-title', button: 'th-button th-square', heading: 'th-year', dot: 'th-dot', icon: 'th-ic' }

// หัวหน้าปี: ปีก่อน เลขปีกับสีปก ปีถัดไป
export default function YearTitle({ year, color, classes = BASE }: YearTitleProps) {
  return (
    <div className={classes.wrap}>
      <Link href={`/${year - 1}`} className={classes.button} aria-label={`ปีก่อน ${year - 1}`}>
        <Icon name="left" className={classes.icon} />
      </Link>
      <h1 className={classes.heading}>
        <i aria-hidden className={classes.dot} style={{ '--c': color } as CSSProperties} />
        {year}
      </h1>
      <Link href={`/${year + 1}`} className={classes.button} aria-label={`ปีถัดไป ${year + 1}`}>
        <Icon name="right" className={classes.icon} />
      </Link>
    </div>
  )
}

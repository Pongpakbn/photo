'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useThemeState } from '@/components/ThemeProvider'
import { getYear, getYearColor } from '@/lib/store'
import { usePhotoUrls } from '@/lib/use-photo-urls'

// โหลดข้อมูลและรูปย่อให้ครบก่อนแสดง หน้าตาอยู่ที่ Year ของธีม
export default function YearView({ year }: { year: number }) {
  const { theme } = useThemeState()
  const places = useLiveQuery(() => getYear(year), [year])
  const color = useLiveQuery(() => getYearColor(year), [year])
  const urls = usePhotoUrls(theme && places ? theme.yearThumbIds(places) : undefined, 'thumb')

  if (!theme || !places || !urls || !color) return <main className="min-h-dvh" />
  return <theme.Year year={year} color={color} places={places} thumbUrls={urls} />
}

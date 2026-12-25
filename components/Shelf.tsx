'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import BackupPanel from '@/components/BackupPanel'
import ThemePicker from '@/components/ThemePicker'
import { useThemeState } from '@/components/ThemeProvider'
import { getYearColor, listYears, setYearColor } from '@/lib/store'

// ชั้นโหลดข้อมูลของหน้าแรก หน้าตาอยู่ที่ Home ของธีม
export default function Shelf() {
  const { theme } = useThemeState()
  const years = useLiveQuery(listYears)
  const isEmpty = years?.length === 0
  const shownYears = isEmpty ? [{ year: new Date().getFullYear(), places: [] }] : (years ?? [])
  const yearColors = useLiveQuery(
    async () => Object.fromEntries(await Promise.all(shownYears.map(async ({ year }) => [year, await getYearColor(year)] as const))),
    [shownYears.map((item) => item.year).join()],
  )
  if (!theme || !years) return <main className="min-h-dvh" />

  const placeCount = years.reduce((sum, item) => sum + item.places.length, 0)
  const photoCount = years.reduce((sum, item) => sum + item.places.reduce((total, place) => total + place.photos.length, 0), 0)

  return (
    <theme.Home
      years={shownYears}
      isEmpty={isEmpty === true}
      yearColors={yearColors ?? {}}
      onPickYearColor={setYearColor}
      backupPanel={<BackupPanel years={years.map((item) => item.year)} placeCount={placeCount} photoCount={photoCount} />}
      themePicker={<ThemePicker />}
    />
  )
}

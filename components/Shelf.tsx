'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import BackupPanel from '@/components/BackupPanel'
import ThemePicker from '@/components/ThemePicker'
import { useThemeState } from '@/components/ThemeProvider'
import { localDate, pickMemory } from '@/lib/memory'
import { getYearColor, listYears, setYearColor } from '@/lib/store'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

// ชั้นโหลดข้อมูลของหน้าแรก หน้าตาอยู่ที่ Home ของธีม
export default function Shelf() {
  const { theme } = useThemeState()
  // จำวันไว้ตั้งแต่เปิดหน้า รูปจะได้ไม่เปลี่ยนกลางคันตอนข้ามเที่ยงคืน
  const [today] = useState(() => localDate(new Date()))
  const years = useLiveQuery(listYears)
  const isEmpty = years?.length === 0
  const shownYears = isEmpty ? [{ year: new Date().getFullYear(), places: [] }] : (years ?? [])
  const yearColors = useLiveQuery(
    async () => Object.fromEntries(await Promise.all(shownYears.map(async ({ year }) => [year, await getYearColor(year)] as const))),
    [shownYears.map((item) => item.year).join()],
  )
  // ใช้แบบเก็บของเดิมไว้ นำเข้าไฟล์แล้วหน้าแรกจะไม่ว่างวูบจนข้อความของแผงสำรองหาย
  const picked = years && pickMemory(years, today)
  const { urls: memoryUrls } = usePhotoUrlCache(years ? (picked ? [picked.photo.id] : []) : undefined, 'full')
  const { urls: thumbUrls } = usePhotoUrlCache(theme && years ? theme.homeThumbIds(years) : undefined, 'thumb')
  if (!theme || !years || !memoryUrls || !thumbUrls) return <main className="min-h-dvh" />
  const memoryUrl = picked && memoryUrls[picked.photo.id]
  const memory = picked && memoryUrl ? { ...picked, url: memoryUrl } : undefined

  const placeCount = years.reduce((sum, item) => sum + item.places.length, 0)
  const photoCount = years.reduce((sum, item) => sum + item.places.reduce((total, place) => total + place.photos.length, 0), 0)

  return (
    <theme.Home
      years={shownYears}
      isEmpty={isEmpty === true}
      thumbUrls={thumbUrls}
      memory={memory}
      yearColors={yearColors ?? {}}
      onPickYearColor={setYearColor}
      backupPanel={<BackupPanel years={years.map((item) => item.year)} placeCount={placeCount} photoCount={photoCount} />}
      themePicker={<ThemePicker />}
    />
  )
}

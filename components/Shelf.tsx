'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import BackupPanel from '@/components/BackupPanel'
import Gallery from '@/components/Gallery'
import HomeHeader from '@/components/HomeHeader'
import { useThemeState } from '@/components/ThemeProvider'
import { localDate, pickMemory } from '@/lib/memory'
import { getViewCounts, getYearColor, listYears, setYearColor } from '@/lib/store'
import { pickPair } from '@/lib/time-pair'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

// ชั้นโหลดข้อมูลของหน้าสมุด หน้าตาอยู่ที่ Home ของธีม ส่วน gallery คือหน้าแรกของแอป จอกว้างแสดงหน้ารวมเทมเพลต
export default function Shelf({ gallery = false }: { gallery?: boolean }) {
  const { theme, isWide, pendingId } = useThemeState()
  // จำวันไว้ตั้งแต่เปิดหน้า รูปจะได้ไม่เปลี่ยนกลางคันตอนข้ามเที่ยงคืน
  const [today] = useState(() => localDate(new Date()))
  const years = useLiveQuery(listYears)
  const isEmpty = years?.length === 0
  const shownYears = isEmpty ? [{ year: new Date().getFullYear(), places: [] }] : (years ?? [])
  const yearColors = useLiveQuery(
    async () => Object.fromEntries(await Promise.all(shownYears.map(async ({ year }) => [year, await getYearColor(year)] as const))),
    [shownYears.map((item) => item.year).join()],
  )
  const picked = years && pickMemory(years, today)
  // "เวลาซ้อน": คู่ที่เห็นอยู่ต้องไม่เปลี่ยนเองระหว่างดู จำไว้จนกว่าจะเปิดหน้าแรกใหม่ หรือใบนั้นจับคู่ไม่ได้แล้ว
  const viewCounts = useLiveQuery(getViewCounts)
  const [kept, setKept] = useState<{ leftId: string; rightId: string }>()
  const keptId = kept && kept.leftId === picked?.photo.id ? kept.rightId : undefined
  const match = theme?.hasTimePair && years && picked && viewCounts ? pickPair(picked.photo, years, viewCounts, keptId) : undefined
  if (picked && match && match.photo.id !== keptId) setKept({ leftId: picked.photo.id, rightId: match.photo.id })
  // รอธีมกับยอดเปิดรูปก่อน จะได้โหลดสองใบพร้อมกัน ไม่เห็นใบเดียวแวบก่อนเป็นคู่
  // ใช้แบบเก็บของเดิมไว้ นำเข้าไฟล์แล้วหน้าแรกจะไม่ว่างวูบจนข้อความของแผงสำรองหาย
  const wanted = theme && years && viewCounts ? [picked, match].flatMap((item) => (item ? [item.photo.id] : [])) : undefined
  const { urls: memoryUrls } = usePhotoUrlCache(wanted, 'full')
  const { urls: thumbUrls } = usePhotoUrlCache(theme && years ? theme.homeThumbIds(years) : undefined, 'thumb')
  // แถบหัวอยู่นอกธีม ระหว่างโหลดหน้าตาใหม่จึงไม่หายและไม่ขยับ
  if (!years || (gallery && isWide === undefined)) return <main className="min-h-dvh" />
  const placeCount = years.reduce((sum, item) => sum + item.places.length, 0)
  const photoCount = years.reduce((sum, item) => sum + item.places.reduce((total, place) => total + place.photos.length, 0), 0)
  const backupPanel = <BackupPanel years={years.map((item) => item.year)} placeCount={placeCount} photoCount={photoCount} />
  // จอเล็กมีหน้าตาเดียว จึงเข้าสมุดเลย
  if (gallery && isWide) return <Gallery backupPanel={backupPanel} />
  // รอธีมที่เพิ่งกดเลือกให้เสร็จก่อน จะได้ไม่เห็นหน้าตาเก่าแวบหนึ่ง
  if (!theme || pendingId || !memoryUrls || !thumbUrls)
    return (
      <>
        <HomeHeader />
        <main className="min-h-dvh" />
      </>
    )
  const memoryUrl = picked && memoryUrls[picked.photo.id]
  const memory = picked && memoryUrl ? { ...picked, url: memoryUrl } : undefined
  const pairUrl = match && memoryUrls[match.photo.id]
  const pair = memory && match && pairUrl ? { ...match, url: pairUrl } : undefined

  return (
    <>
      <HomeHeader />
      <theme.Home
      years={shownYears}
      isEmpty={isEmpty === true}
      thumbUrls={thumbUrls}
      memory={memory}
      pair={pair}
      yearColors={yearColors ?? {}}
      onPickYearColor={setYearColor}
      backupPanel={backupPanel}
      />
    </>
  )
}

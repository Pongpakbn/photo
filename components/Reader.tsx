'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { notFound } from 'next/navigation'
import { useState } from 'react'
import PhotoLightbox from '@/components/PhotoLightbox'
import { useThemeState } from '@/components/ThemeProvider'
import { getPlace, type PlaceWithPhotos } from '@/lib/store'
import type { ThemeComponents, ViewPhoto } from '@/lib/themes'
import { usePhotoUrls } from '@/lib/use-photo-urls'

// ชั้นโหลดข้อมูลของหน้าสถานที่กับหน้าดูรูป หน้าตาของเล่มอยู่ที่ Place ของธีม
export default function Reader({ year, placeId }: { year: number; placeId: string }) {
  const { theme } = useThemeState()
  const place = useLiveQuery(() => getPlace(placeId), [placeId])
  const urls = usePhotoUrls(place?.photos.map((photo) => photo.id), 'full')

  if (place === null || (place && place.year !== year)) notFound()
  if (!theme || !place || !urls) return <main className="min-h-dvh" />

  const photos = place.photos.map((photo) => ({ ...photo, url: urls[photo.id] }))
  return <PlaceScreen theme={theme} place={place} photos={photos} />
}

function PlaceScreen({ theme, place, photos }: { theme: ThemeComponents; place: PlaceWithPhotos; photos: ViewPhoto[] }) {
  // จำเป็น id ไม่ใช่ลำดับ เพราะแต่ละธีมเรียงไม่เหมือนกัน และธีมสลับได้ขณะเปิดรูปอยู่ (ย่อจอ)
  const [viewingId, setViewingId] = useState<string>()
  const orderedPhotos = theme.viewOrder(photos, place.coverPhotoId)
  const viewingIndex = orderedPhotos.findIndex((photo) => photo.id === viewingId)
  const isViewing = viewingIndex >= 0

  // รูปที่กำลังดูหายไป เช่น ถูกลบจากอีกแท็บ ให้ปิด
  if (viewingId !== undefined && !isViewing) setViewingId(undefined)

  return (
    <>
      <theme.Place place={place} photos={photos} onOpenPhoto={setViewingId} isViewingPhoto={isViewing} />
      {isViewing && (
        <PhotoLightbox
          photos={orderedPhotos}
          index={viewingIndex}
          onChangeIndex={(next) => setViewingId(orderedPhotos[next]?.id)}
          onClose={() => setViewingId(undefined)}
        />
      )}
    </>
  )
}

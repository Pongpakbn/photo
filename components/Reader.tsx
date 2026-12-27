'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { notFound, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import PhotoLightbox from '@/components/PhotoLightbox'
import { useSearch } from '@/components/SearchProvider'
import Slideshow, { useSlideshow } from '@/components/Slideshow'
import { useThemeState } from '@/components/ThemeProvider'
import { placeSlides } from '@/lib/slideshow'
import { getPlace } from '@/lib/store'
import type { ViewPhoto } from '@/lib/themes'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

// ชั้นโหลดข้อมูลของหน้าสถานที่กับหน้าดูรูป หน้าตาของเล่มอยู่ที่ Place ของธีม
export default function Reader({ year, placeId }: { year: number; placeId: string }) {
  const { theme } = useThemeState()
  const place = useLiveQuery(() => getPlace(placeId), [placeId])
  // จำเป็น id ไม่ใช่ลำดับ เพราะแต่ละธีมเรียงไม่เหมือนกัน และธีมสลับได้ขณะเปิดรูปอยู่ (ย่อจอ)
  // ลิงก์ ?photo=<id> เปิดรูปนั้นตั้งแต่แรก ธีมได้ viewingPhotoId ตอน mount จึงพาหน้าไปที่รูปให้เอง
  const searchParams = useSearchParams()
  const [viewingId, setViewingId] = useState(() => searchParams.get('photo') ?? undefined)
  const [thumbIds, setThumbIds] = useState<string[]>([])
  const [fullIds, setFullIds] = useState<string[]>([])
  // สลับธีมแล้วรูปเต็มที่ธีมก่อนขอไว้ไม่ใช้แล้ว ธีมใหม่จะขอเองถ้าต้องการ
  const [fullFor, setFullFor] = useState(theme)
  if (fullFor !== theme) {
    setFullFor(theme)
    setFullIds([])
  }
  // เลือกผลค้นหาของสถานที่ที่เปิดอยู่แล้ว หน้านี้ไม่ mount ใหม่ จึงรับค่าตรงนี้
  // แล้วให้หน้าของธีม mount ใหม่ (visit) จะได้ไปที่รูปนั้นเหมือนเปิดจากลิงก์
  const { picked } = useSearch()
  const slideshow = useSlideshow()
  const [seen, setSeen] = useState({ picked, visit: 0 })
  if (picked !== seen.picked) {
    const isHere = picked?.placeId === placeId
    setSeen({ picked, visit: seen.visit + (isHere ? 1 : 0) })
    if (isHere) setViewingId(picked.photoId)
  }

  const wantsFull = theme?.placeImages === 'full'
  const full = usePhotoUrlCache(place && theme ? (wantsFull ? place.photos.map((photo) => photo.id) : []) : undefined, 'full')
  const thumbs = usePhotoUrlCache(place && theme && !wantsFull ? thumbIds : [], 'thumb')
  const requested = usePhotoUrlCache(place && theme && !wantsFull ? fullIds : [], 'full')

  if (place === null || (place && place.year !== year)) notFound()
  if (!theme || !place) return <main className="min-h-dvh" />

  const photos: ViewPhoto[] = place.photos.map((photo) => ({ ...photo, url: wantsFull ? full.urls?.[photo.id] : undefined }))
  const isReady = !wantsFull || full.isCurrent || photos.every((photo) => photo.url)
  const orderedPhotos = theme.viewOrder(photos, place.coverPhotoId)
  const viewingIndex = orderedPhotos.findIndex((photo) => photo.id === viewingId)
  const isViewing = viewingIndex >= 0

  // รูปที่กำลังดูหายไป เช่น ถูกลบจากอีกแท็บ ให้ปิด
  if (viewingId !== undefined && !isViewing) setViewingId(undefined)

  function closeViewer() {
    setViewingId(undefined)
    // เอา ?photo= ออก รีเฟรชหรือย้อนกลับมาหน้านี้รูปจะได้ไม่เปิดเองอีก
    if (new URLSearchParams(window.location.search).has('photo')) window.history.replaceState(null, '', window.location.pathname)
  }

  return (
    <>
      {/* รอรูปเต็มเฉพาะหน้าของธีม หน้าดูรูปที่เปิดอยู่ไม่ถูกปิดตอนสลับธีม */}
      {isReady ? (
        // หน้าข้างหลังโฟกัสไม่ได้ขณะเปิดรูป Tab จะได้ไม่พาออกจากรูปที่ยังเขียนโน้ตค้างอยู่
        <div inert={isViewing || slideshow.slides !== undefined}>
          <theme.Place
            key={seen.visit}
            place={place}
            photos={photos}
            thumbUrls={thumbs.urls ?? {}}
            onNeedThumbs={setThumbIds}
            fullUrls={requested.urls ?? {}}
            onNeedFull={setFullIds}
            onOpenPhoto={setViewingId}
            viewingPhotoId={isViewing ? viewingId : undefined}
            onPlay={photos.length > 0 ? () => slideshow.play(placeSlides(place)) : undefined}
          />
        </div>
      ) : (
        <main className="min-h-dvh" />
      )}
      {isViewing && (
        <PhotoLightbox
          photos={orderedPhotos}
          index={viewingIndex}
          color={place.color}
          placeName={place.name}
          onChangeIndex={(next) => setViewingId(orderedPhotos[next]?.id)}
          onClose={closeViewer}
        />
      )}
      {slideshow.slides && <Slideshow slides={slideshow.slides} stage={theme.slideshow} onClose={slideshow.close} />}
    </>
  )
}

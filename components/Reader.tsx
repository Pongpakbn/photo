'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import BookShell from '@/components/BookShell'
import FlipPages from '@/components/FlipPages'
import PhotoLightbox from '@/components/PhotoLightbox'
import ReaderPage, { ColophonPage, type ReaderPhoto } from '@/components/ReaderPage'
import { layoutPages } from '@/lib/layout-pages'
import { getPlace, type PlaceWithPhotos } from '@/lib/store'
import { MONTH_NAMES } from '@/lib/thai-date'
import { usePagesPerView } from '@/lib/use-pages-per-view'
import { usePhotoUrls } from '@/lib/use-photo-urls'

const SWIPE_MIN_PX = 50

export default function Reader({ year, placeId }: { year: number; placeId: string }) {
  const place = useLiveQuery(() => getPlace(placeId), [placeId])
  const urls = usePhotoUrls(place?.photos.map((photo) => photo.id), 'full')

  if (place === null || (place && place.year !== year)) notFound()
  if (!place || !urls) return <main className="min-h-dvh" />

  const photos = place.photos.map((photo) => ({ ...photo, url: urls[photo.id] }))
  return <Book place={place} photos={photos} />
}

function Book({ place, photos }: { place: PlaceWithPhotos; photos: ReaderPhoto[] }) {
  const pages = layoutPages(photos, place.coverPhotoId)
  const orderedPhotos = pages.flatMap((page) => (page.kind === 'photos' ? page.photos.map((item) => item.photo) : page.photo ? [page.photo.photo] : []))
  const perView = usePagesPerView()
  const [pageIndex, setPageIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const didSwipe = useRef(false)

  const viewCount = Math.max(1, Math.ceil(pages.length / perView))
  const view = Math.min(Math.floor(pageIndex / perView), viewCount - 1)
  const isFirst = view === 0
  const isLast = view === viewCount - 1

  function turn(direction: -1 | 1) {
    const next = Math.min(viewCount - 1, Math.max(0, view + direction))
    setPageIndex(next * perView)
  }

  useEffect(() => {
    if (lightboxIndex !== null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return // Alt+ลูกศร คือย้อนกลับของเบราว์เซอร์
      if (event.key === 'ArrowLeft') setPageIndex((current) => Math.max(0, Math.min(Math.floor(current / perView), viewCount - 1) - 1) * perView)
      if (event.key === 'ArrowRight') setPageIndex((current) => Math.min(viewCount - 1, Math.min(Math.floor(current / perView), viewCount - 1) + 1) * perView)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex, perView, viewCount])

  function onPointerUp(event: PointerEvent) {
    if (!swipeStart.current) return
    const moveX = event.clientX - swipeStart.current.x
    const moveY = event.clientY - swipeStart.current.y
    swipeStart.current = null
    if (Math.abs(moveX) < SWIPE_MIN_PX || Math.abs(moveX) < Math.abs(moveY)) return
    didSwipe.current = true
    turn(moveX < 0 ? 1 : -1)
  }

  function openPhoto(photoId: string) {
    if (didSwipe.current) {
      didSwipe.current = false
      return
    }
    const found = orderedPhotos.findIndex((photo) => photo.id === photoId)
    if (found >= 0) setLightboxIndex(found)
  }

  const backdropUrl = orderedPhotos[0]?.url

  return (
    <main className="desk-reader relative isolate flex min-h-dvh flex-col gap-3 overflow-x-clip px-3 pt-2.5 pb-5 md:h-dvh md:overflow-hidden md:px-10 md:pt-4">
      {/* พื้นหลังเบลอนุ่มจากรูปปกของทริป ให้แผ่นซองใสแบบฝ้าโปร่งแสงรับสีบรรยากาศด้านหลังบางๆ */}
      {backdropUrl && (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
          <img
            src={backdropUrl}
            alt=""
            className="h-full w-full scale-115 object-cover opacity-35 blur-3xl saturate-125"
          />
          <div className="absolute inset-0 bg-[#eae4d9]/65 backdrop-blur-2xl" />
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 opacity-70 transition-opacity hover:opacity-100 focus-within:opacity-100">
        <Link href={`/${place.year}?m=${place.month}`} className="text-link">
          <span aria-hidden>‹</span> กลับไป{MONTH_NAMES[place.month - 1]}
        </Link>
        <Link href={`/add?id=${place.id}`} className="text-link">แก้ไขเล่มนี้</Link>
      </div>

      <BookShell
        color={place.color}
        variant="reader"
        canPrev={!isFirst}
        canNext={!isLast}
        onPrev={() => turn(-1)}
        onNext={() => turn(1)}
        className="min-h-[500px] flex-1 md:min-h-0"
      >
        <div
          className="h-full min-h-0 flex-1 touch-pan-y select-none"
          onPointerDown={(event) => {
            didSwipe.current = false
            swipeStart.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipeStart.current = null)}
        >
          <FlipPages
            key={perView}
            view={view}
            perView={perView}
            className="h-full"
            renderPage={(index) => {
              if (pages[index]) {
                return (
                  <ReaderPage
                    page={pages[index]}
                    place={place}
                    pageNumber={index + 1}
                    isLeftPage={perView === 2 ? index % 2 === 0 : true}
                    onOpenPhoto={openPhoto}
                  />
                )
              }
              // หน้าขวาที่เหลือเมื่อจำนวนหน้าเป็นเลขคี่: แสดงหน้าปิดเล่มแทนหน้าว่าง
              if (perView === 2 && index === pages.length) return <ColophonPage place={place} />
              return null
            }}
          />
        </div>
      </BookShell>

      <nav aria-label="พลิกหน้า" className="flex shrink-0 items-center justify-center gap-2 pt-1 text-[16px] opacity-75 transition-opacity hover:opacity-100 focus-within:opacity-100 md:gap-5">
        <button type="button" onClick={() => turn(-1)} aria-disabled={isFirst} className="turn-button">
          <span aria-hidden>‹</span> ก่อนหน้า
        </button>
        {/* ล็อกความกว้างขั้นต่ำและใช้ tabular-nums เพื่อไม่ให้ปุ่มซ้ายขวาขยับเมื่อเลขหน้าเปลี่ยน */}
        <span aria-live="polite" className="min-w-[128px] text-center text-[15px] text-muted tabular-nums">
          {perView === 2 ? 'หน้าคู่ที่' : 'หน้า'} {view + 1} จาก {viewCount}
        </span>
        <button type="button" onClick={() => turn(1)} aria-disabled={isLast} className="turn-button">
          พลิกหน้า <span aria-hidden>›</span>
        </button>
      </nav>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={orderedPhotos}
          index={lightboxIndex}
          onChangeIndex={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </main>
  )
}

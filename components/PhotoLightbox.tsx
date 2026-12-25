'use client'

import { useEffect, useRef, type PointerEvent } from 'react'
import { shortDate } from '@/lib/thai-date'
import type { ViewPhoto } from '@/lib/themes'

const SWIPE_MIN_PX = 50

type PhotoLightboxProps = {
  photos: ViewPhoto[]
  index: number
  onChangeIndex: (next: number) => void
  onClose: () => void
}

// ดูรูปขนาดเต็มจากหน้าอ่านเล่ม ใช้รูป full ที่โหลดไว้แล้ว รองรับคีย์บอร์ดและปัดนิ้ว
export default function PhotoLightbox({ photos, index, onChangeIndex, onClose }: PhotoLightboxProps) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const photo = photos[index]
  const isFirst = index <= 0
  const isLast = index >= photos.length - 1

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowLeft' && index > 0) {
        event.preventDefault()
        onChangeIndex(index - 1)
      } else if (event.key === 'ArrowRight' && index < photos.length - 1) {
        event.preventDefault()
        onChangeIndex(index + 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [index, photos.length, onChangeIndex, onClose])

  if (!photo) return null

  function onPointerUp(event: PointerEvent) {
    if (!swipeStart.current) return
    const moveX = event.clientX - swipeStart.current.x
    const moveY = event.clientY - swipeStart.current.y
    swipeStart.current = null
    if (Math.abs(moveX) < SWIPE_MIN_PX || Math.abs(moveX) < Math.abs(moveY)) return
    if (moveX < 0 && !isLast) onChangeIndex(index + 1)
    if (moveX > 0 && !isFirst) onChangeIndex(index - 1)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ดูรูปขนาดเต็ม รูปที่ ${index + 1} จาก ${photos.length}`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-viewer/92 p-4 text-on-viewer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <span aria-live="polite" className="text-[15px] text-on-viewer/80">
          รูปที่ {index + 1} จาก {photos.length}
        </span>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center rounded-full border border-on-viewer/30 px-4 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer"
        >
          ปิด
        </button>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center py-3 touch-pan-y select-none"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
        onPointerDown={(event) => (swipeStart.current = { x: event.clientX, y: event.clientY })}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
        <img
          src={photo.url}
          alt={photo.caption ?? ''}
          draggable={false}
          className="max-h-full max-w-full object-contain"
        />
      </div>

      <div className="flex flex-col items-center gap-3">
        {(photo.takenAt || photo.caption) && (
          <p className="max-w-[640px] text-center text-[16px] leading-[1.6] text-on-viewer/90">
            {photo.takenAt && <span className="mr-3 font-semibold">{shortDate(photo.takenAt)}</span>}
            {photo.caption}
          </p>
        )}
        {photos.length > 1 && (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => !isFirst && onChangeIndex(index - 1)}
              aria-disabled={isFirst}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-on-viewer/30 px-4 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer aria-disabled:opacity-35 aria-disabled:hover:bg-transparent"
            >
              <span aria-hidden>‹</span> ก่อนหน้า
            </button>
            <button
              type="button"
              onClick={() => !isLast && onChangeIndex(index + 1)}
              aria-disabled={isLast}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-on-viewer/30 px-4 font-medium text-on-viewer transition-colors hover:bg-on-viewer/15 focus-visible:outline-on-viewer aria-disabled:opacity-35 aria-disabled:hover:bg-transparent"
            >
              ถัดไป <span aria-hidden>›</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

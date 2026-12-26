'use client'

import Link from 'next/link'
import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

// เลื่อนได้สุดสองข้าง รูปที่เปิดกว้างกว่า 66% ของเวทีขยายตามเส้นแบ่ง (ดู .time-pair-side ใน globals.css) จึงไม่มีที่ว่างโผล่
const MIN = 0
const MAX = 100
const CENTER = 50
const STEP = 4
const DRAG_MIN_PX = 6

export type TimePairSide = { href: string; url: string; label: string }

const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value))

// สองรูปซ้อนกันมีเส้นแบ่งลากเทียบได้ กดรูปไหนเปิดรูปนั้น กรอบกับความสูงธีมกำหนดจากข้างนอก
export default function TimePair({ left, right }: { left: TimePairSide; right: TimePairSide }) {
  const [split, setSplit] = useState(CENTER)
  const stage = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; y: number; isDragging: boolean }>(null)
  const wasDragged = useRef(false) // ลากแล้วปล่อยบนรูป ต้องไม่นับเป็นการกดเปิด

  function moveTo(clientX: number) {
    const box = stage.current!.getBoundingClientRect()
    setSplit(clamp(((clientX - box.left) / box.width) * 100))
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    const isOnHandle = (event.target as Element).closest('[role="slider"]') !== null
    wasDragged.current = false
    press.current = { x: event.clientX, y: event.clientY, isDragging: isOnHandle }
    if (isOnHandle) stage.current!.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent) {
    const start = press.current
    if (!start) return
    if (!(event.buttons & 1)) return void (press.current = null) // ปล่อยเมาส์นอกเวทีก่อนเริ่มลาก
    if (!start.isDragging) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_MIN_PX) return
      start.isDragging = true
      stage.current!.setPointerCapture(event.pointerId)
    }
    wasDragged.current = true
    moveTo(event.clientX)
  }

  const release = () => void (press.current = null)

  function onPointerUp(event: PointerEvent) {
    // สะบัดแล้วปล่อยเร็ว ตำแหน่งสุดท้ายอาจมากับการปล่อย ไม่ใช่การเลื่อน
    if (press.current?.isDragging && wasDragged.current) moveTo(event.clientX)
    release()
  }

  function onClickCapture(event: MouseEvent) {
    // detail เป็น 0 เมื่อกดด้วยแป้น ไม่เกี่ยวกับการลาก
    if (wasDragged.current && event.detail !== 0) {
      event.preventDefault()
      event.stopPropagation()
    }
    wasDragged.current = false
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP }[event.key]
    if (step === undefined && event.key !== 'Home') return
    event.preventDefault()
    setSplit((current) => (step === undefined ? CENTER : clamp(current + step)))
  }

  const shown = Math.round(split)

  return (
    <div
      ref={stage}
      className="time-pair-stage"
      style={{ '--split': `${split}cqw` } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={release}
      onClickCapture={onClickCapture}
      onDragStart={(event) => event.preventDefault()}
    >
      {[left, right].map((side, index) => (
        <Link
          key={index}
          href={side.href}
          className={`time-pair-side ${index ? 'time-pair-right' : 'time-pair-left'}`}
          style={{ visibility: split === (index ? MAX : MIN) ? 'hidden' : undefined }} // ปิดสนิทแล้วต้องไม่รับโฟกัส
          aria-label={side.label}
          draggable={false}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
          <img src={side.url} alt="" draggable={false} />
        </Link>
      ))}
      <div
        role="slider"
        tabIndex={0}
        aria-label="เส้นเทียบรูป"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={shown}
        aria-valuetext={`รูปซ้าย ${shown}% รูปขวา ${100 - shown}%`}
        className="time-pair-handle"
        onKeyDown={onKeyDown}
      >
        <span aria-hidden className="time-pair-knob">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 7l-5 5 5 5m6-10 5 5-5 5" />
          </svg>
        </span>
      </div>
    </div>
  )
}

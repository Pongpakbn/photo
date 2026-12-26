import { useRef } from 'react'
import { flushSync } from 'react-dom'
import type { DraftPhoto } from '@/lib/use-draft-photos'

type PhotoDetailProps = {
  photo: DraftPhoto
  isCover: boolean
  previousId?: string
  nextId?: string
  onChange: (changes: Partial<DraftPhoto>) => void
  onMove: (toId: string) => void
  onUseAsCover: () => void
  onRemove: () => void
}

// ใช้ aria-disabled เพื่อให้โฟกัสคีย์บอร์ดไม่หลุดเมื่อปุ่มกลายเป็นกดไม่ได้
const BUTTON = 'min-h-11 rounded-button border border-field px-4 aria-disabled:opacity-40'

// เปลี่ยนเฉพาะวัน เวลาเดิมยังอยู่ รูปในวันเดียวกันจะได้ไม่สลับ
function withDate(takenAt: string | undefined, date: string): string | undefined {
  return date ? `${date}T${takenAt?.slice(11) ?? '12:00:00'}` : undefined
}

export default function PhotoDetail({ photo, isCover, previousId, nextId, onChange, onMove, onUseAsCover, onRemove }: PhotoDetailProps) {
  const locationStatus = useRef<HTMLParagraphElement>(null)

  function removeLocation() {
    flushSync(() => onChange({ location: undefined })) // ให้ข้อความเปลี่ยนก่อน โปรแกรมอ่านจอจะได้ไม่อ่านของเก่า
    locationStatus.current?.focus() // ปุ่มจะหายไป ย้ายโฟกัสไปที่ข้อความบอกผลแทน
  }

  return (
    // กด Enter ในช่องของรูป ต้องไม่เท่ากับกดบันทึกทั้งเล่ม
    <fieldset
      className="flex flex-col gap-3 border border-line p-4"
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
      }}
    >
      <legend className="px-2 font-medium">รูปที่เลือก</legend>
      <label className="flex flex-col gap-1">
        ข้อความใต้รูป (ไม่บังคับ)
        <input
          type="text"
          maxLength={60}
          value={photo.caption ?? ''}
          onChange={(event) => onChange({ caption: event.target.value || undefined })}
          className="h-12 rounded-md border border-field bg-surface/80 px-3"
        />
      </label>
      <label className="flex flex-col gap-1">
        วันที่ถ่าย
        <input
          type="date"
          value={photo.takenAt?.slice(0, 10) ?? ''}
          onChange={(event) => onChange({ takenAt: withDate(photo.takenAt, event.target.value) })}
          className="h-12 rounded-md border border-field bg-surface/80 px-3"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <p ref={locationStatus} tabIndex={-1}>{photo.location ? 'มีตำแหน่งแล้ว' : 'รูปนี้ไม่มีตำแหน่ง'}</p>
        {photo.location && <button type="button" className={BUTTON} onClick={removeLocation}>ลบตำแหน่ง</button>}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={BUTTON} onClick={onUseAsCover} aria-disabled={isCover}>ใช้เป็นปก</button>
        <button type="button" className={BUTTON} onClick={() => previousId && onMove(previousId)} aria-disabled={!previousId}>เลื่อนไปก่อน</button>
        <button type="button" className={BUTTON} onClick={() => nextId && onMove(nextId)} aria-disabled={!nextId}>เลื่อนไปหลัง</button>
        <button type="button" className={`${BUTTON} text-danger`} onClick={onRemove}>ลบรูป</button>
      </div>
    </fieldset>
  )
}

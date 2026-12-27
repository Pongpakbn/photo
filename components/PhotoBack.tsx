import type { RefObject } from 'react'
import { MAX_NOTE_LENGTH } from '@/lib/backup-format'
import type { NoteDraft } from '@/lib/note-saver'
import { clockTime, longDate } from '@/lib/thai-date'

type PhotoBackProps = {
  placeName?: string
  takenAt?: string
  text: string
  draft?: NoteDraft // ไม่มีคือยังไม่ได้แก้อะไร
  textRef?: RefObject<HTMLTextAreaElement | null>
  onChange: (text: string) => void
  onRetry?: () => void // ในฟอร์มไม่มี โน้ตบันทึกพร้อมสถานที่
}

// โน้ตสั้นตัวใหญ่ โน้ตยาวตัวเล็กลง ขนาดจริงอยู่ใน globals.css
const noteLength = (text: string) => (text.length > 140 ? 'long' : text.length > 60 ? 'medium' : 'short')

// ด้านหลังของรูป หน้าตาเดียวกันทุกธีม: กระดาษอัดรูป ตราประทับบอกที่กับวันเวลา และโน้ตลายมือที่พิมพ์ได้ทันที
export default function PhotoBack({ placeName, takenAt, text, draft, textRef, onChange, onRetry }: PhotoBackProps) {
  const time = takenAt && clockTime(takenAt)
  const date = takenAt && [longDate(takenAt), time].filter(Boolean).join(' · ')

  return (
    <div className="photo-back" data-length={noteLength(text)}>
      <div className="photo-back-sheet">
        {(placeName || date) && (
          <p className="photo-back-stamp">
            {placeName && <span className="truncate">{placeName}</span>}
            {placeName && date && <span aria-hidden>·</span>}
            {date && <span className="flex-none">{date}</span>}
          </p>
        )}
        <div className="photo-back-field">
          <textarea
            ref={textRef}
            value={text}
            maxLength={MAX_NOTE_LENGTH}
            aria-label="โน้ตหลังรูป"
            placeholder="รูปนี้ทำให้นึกถึงอะไร…"
            onChange={(event) => onChange(event.target.value)}
            className="photo-back-note"
          />
        </div>
        <div className="flex min-h-5 items-center justify-between gap-3 text-[13px]">
          {draft?.isFailed && (
            <span className="flex flex-wrap items-center gap-x-3">
              <span role="alert" className="text-[14px] font-medium text-on-print-danger">บันทึกไม่สำเร็จ ข้อความยังอยู่</span>
              <button type="button" onClick={onRetry} className="min-h-11 font-semibold underline">
                ลองใหม่
              </button>
            </span>
          )}
          {/* อยู่ตลอด โปรแกรมอ่านหน้าจอจะได้อ่านเมื่อข้อความเปลี่ยน */}
          <span aria-live="polite">{!draft?.isFailed && draft?.phase === 'saved' && 'บันทึกแล้ว'}</span>
          <span className="photo-back-count">
            {text.length.toLocaleString('en-US')}/{MAX_NOTE_LENGTH.toLocaleString('en-US')}
          </span>
        </div>
      </div>
    </div>
  )
}

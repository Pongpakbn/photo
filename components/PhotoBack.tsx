import type { RefObject } from 'react'
import { MAX_NOTE_LENGTH } from '@/lib/backup-format'
import type { NoteDraft } from '@/lib/note-saver'
import { clockTime, longDate } from '@/lib/thai-date'

type PhotoBackProps = {
  takenAt?: string
  text: string
  draft?: NoteDraft // ไม่มีคือยังไม่ได้แก้อะไร
  textRef: RefObject<HTMLTextAreaElement | null>
  onChange: (text: string) => void
  onRetry: () => void
}

// ด้านหลังของรูป: กระดาษขาว วันเวลาถ่ายมุมบน และโน้ตที่พิมพ์ได้ทันที
export default function PhotoBack({ takenAt, text, draft, textRef, onChange, onRetry }: PhotoBackProps) {
  const time = takenAt && clockTime(takenAt)

  return (
    <div className="flex h-full flex-col gap-2 p-4 text-left">
      {takenAt && (
        <p className="text-right text-[14px] text-on-print-muted">
          {longDate(takenAt)}
          {time && ` · ${time} น.`}
        </p>
      )}
      <textarea
        ref={textRef}
        value={text}
        maxLength={MAX_NOTE_LENGTH}
        aria-label="โน้ตหลังรูป"
        placeholder="เขียนอะไรไว้หลังรูปนี้"
        onChange={(event) => onChange(event.target.value)}
        className="min-h-0 w-full flex-1 resize-none rounded-[3px] bg-transparent p-1 text-[17px] leading-[1.8] text-on-print placeholder:text-on-print-muted"
      />
      <div className="flex items-center justify-between gap-3 text-[13px] text-on-print-muted">
        {draft?.isFailed ? (
          <span className="flex flex-wrap items-center gap-x-3">
            <span role="alert" className="text-[14px] font-medium text-on-print-danger">บันทึกไม่สำเร็จ ข้อความยังอยู่</span>
            <button type="button" onClick={onRetry} className="min-h-11 font-semibold underline">
              ลองใหม่
            </button>
          </span>
        ) : (
          <span aria-live="polite">{draft?.phase === 'saved' && 'บันทึกแล้ว'}</span>
        )}
        <span className="shrink-0 tabular-nums">
          {text.length.toLocaleString('en-US')}/{MAX_NOTE_LENGTH.toLocaleString('en-US')}
        </span>
      </div>
    </div>
  )
}

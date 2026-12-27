'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { asking, type Question } from '@/lib/ask'

export default function AskDialog() {
  const pending = useSyncExternalStore(asking.subscribe, asking.current, () => undefined)
  return pending ? <Ask key={pending.id} question={pending.question} /> : null
}

// ใช้ <dialog> ของเบราว์เซอร์เหมือนช่องค้นหา Esc กับกดนอกกล่องคือไม่ทำ เริ่มโฟกัสที่ปุ่มไม่ทำ กด Enter พลาดจะได้ไม่เสียของ
function Ask({ question }: { question: Question }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    dialog.current?.showModal()
    cancelButton.current?.focus()
  }, [])

  // ปิดกล่องก่อนตอบ โฟกัสจะได้กลับไปที่เดิมก่อนหน้าข้างหลังทำงานต่อ
  const close = (answer: 'yes' | 'no') => dialog.current?.close(answer)

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby="ask-title"
      aria-describedby="ask-body"
      className="m-auto w-[min(420px,calc(100vw-32px))] rounded-2xl bg-paper p-0 text-ink shadow-print backdrop:bg-scrim"
      onClose={(event) => asking.answer(event.currentTarget.returnValue === 'yes')}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => event.target === event.currentTarget && close('no')}
    >
      <div className="flex flex-col gap-2 p-6">
        <h2 id="ask-title" className="text-[20px] leading-[1.5] font-semibold">{question.title}</h2>
        <p id="ask-body" className="text-[16px] text-muted">{question.body}</p>
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelButton}
            type="button"
            onClick={() => close('no')}
            className="min-h-11 rounded-button border border-field px-5 font-medium transition-colors hover:bg-ink/5"
          >
            {question.cancel}
          </button>
          <button
            type="button"
            onClick={() => close('yes')}
            className="min-h-11 rounded-button bg-danger px-5 font-medium text-on-primary transition-opacity hover:opacity-90 focus-visible:outline-danger"
          >
            {question.confirm}
          </button>
        </div>
      </div>
    </dialog>
  )
}

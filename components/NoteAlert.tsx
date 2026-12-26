'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useSyncExternalStore } from 'react'
import { getMissingPhotoIds } from '@/lib/store'
import { noteSaver } from '@/lib/use-note-draft'

// โน้ตหลังรูปที่บันทึกไม่สำเร็จ แล้วหน้าดูรูปถูกปิดไปก่อน (เช่นกด Back ทันทีหลังพิมพ์)
export default function NoteAlert() {
  const failed = useSyncExternalStore(noteSaver.subscribe, noteSaver.failedElsewhere, () => '')
  const ids = failed ? failed.split(' ') : []

  // รูปถูกลบไปแล้วก็ไม่มีที่ให้บันทึก ทิ้งข้อความ เบราว์เซอร์จะได้ไม่เตือนก่อนปิดไปตลอด
  const missing = useLiveQuery(() => getMissingPhotoIds(failed ? failed.split(' ') : []), [failed])
  useEffect(() => {
    missing?.forEach((id) => noteSaver.discard(id))
  }, [missing])

  if (ids.length === 0) return null

  const retry = () => ids.forEach((id) => void noteSaver.flush(id).then((isSaved) => isSaved && noteSaver.release(id)))

  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-[560px] items-center gap-3 rounded-2xl bg-primary px-5 py-3 text-on-primary">
      <p className="flex-1">
        บันทึกโน้ตหลังรูปไม่สำเร็จ{ids.length > 1 && ` ${ids.length} รูป`} ข้อความยังอยู่
      </p>
      <button type="button" onClick={retry} className="min-h-11 shrink-0 font-semibold underline focus-visible:outline-on-primary">
        ลองใหม่
      </button>
    </div>
  )
}

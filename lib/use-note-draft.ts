import { useCallback, useSyncExternalStore } from 'react'
import { createNoteSaver, type NoteDraft } from './note-saver'
import { savePhotoNote } from './store'

function warnBeforeLeave(event: BeforeUnloadEvent) {
  event.preventDefault()
}

// ตัวเดียวทั้งแอป การเขียน IndexedDB ตอนปิดหน้าไม่รับประกันว่าทัน จึงให้เบราว์เซอร์เตือนขณะยังบันทึกไม่เสร็จ
export const noteSaver = createNoteSaver({
  save: savePhotoNote,
  onUnsavedChange: (hasUnsaved) => {
    if (hasUnsaved) window.addEventListener('beforeunload', warnBeforeLeave)
    else window.removeEventListener('beforeunload', warnBeforeLeave)
  },
})

export function useNoteDraft(photoId: string | undefined): NoteDraft | undefined {
  const read = useCallback(() => (photoId ? noteSaver.get(photoId) : undefined), [photoId])
  return useSyncExternalStore(noteSaver.subscribe, read, () => undefined)
}

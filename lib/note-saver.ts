// คิวบันทึกโน้ตหลังรูป อยู่นอกคอมโพเนนต์ ปิดหน้าดูรูปแล้วข้อความที่ยังบันทึกไม่ได้จึงยังอยู่
export type NoteDraft = {
  text: string
  phase: 'dirty' | 'saving' | 'saved'
  isFailed: boolean // บันทึกครั้งล่าสุดไม่สำเร็จ ค้างไว้จนกว่าจะสำเร็จ พิมพ์ต่อแล้วข้อความเตือนจะได้ไม่หาย
}

type Options = {
  save: (photoId: string, text: string) => Promise<void>
  delayMs?: number
  onUnsavedChange?: (hasUnsaved: boolean) => void
}

export function createNoteSaver({ save, delayMs = 600, onUnsavedChange }: Options) {
  const drafts = new Map<string, NoteDraft>()
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const running = new Map<string, Promise<boolean>>()
  const listeners = new Set<() => void>()
  const shown = new Map<string, number>() // รูปที่หน้าดูรูปเปิดอยู่
  let hadUnsaved = false
  const notify = () => listeners.forEach((listener) => listener())

  function put(photoId: string, draft: NoteDraft | undefined) {
    if (draft) drafts.set(photoId, draft)
    else drafts.delete(photoId)
    const hasUnsaved = [...drafts.values()].some((item) => item.phase !== 'saved')
    if (hasUnsaved !== hadUnsaved) {
      hadUnsaved = hasUnsaved
      onUnsavedChange?.(hasUnsaved)
    }
    notify()
  }

  const isUnsaved = (photoId: string) => {
    const draft = drafts.get(photoId)
    return draft !== undefined && draft.phase !== 'saved'
  }

  // บันทึกจนข้อความในเครื่องตรงกับที่พิมพ์ล่าสุด พิมพ์เพิ่มระหว่างบันทึกก็วนบันทึกอีกรอบ
  async function run(photoId: string): Promise<boolean> {
    try {
      while (isUnsaved(photoId)) {
        const { text, isFailed } = drafts.get(photoId)!
        put(photoId, { text, isFailed, phase: 'saving' })
        try {
          await save(photoId, text)
        } catch {
          const latest = drafts.get(photoId)
          if (latest) put(photoId, { text: latest.text, phase: 'dirty', isFailed: true })
          return false
        }
        const latest = drafts.get(photoId)
        if (latest) put(photoId, { text: latest.text, phase: latest.text === text ? 'saved' : 'dirty', isFailed: false })
      }
      return true
    } finally {
      running.delete(photoId)
    }
  }

  // บันทึกทันที คืน false เมื่อไม่สำเร็จ
  function flush(photoId: string): Promise<boolean> {
    clearTimeout(timers.get(photoId))
    let current = running.get(photoId)
    if (current) return current
    if (!isUnsaved(photoId)) return Promise.resolve(true)
    current = run(photoId)
    running.set(photoId, current)
    return current
  }

  return {
    get: (photoId: string) => drafts.get(photoId),
    isUnsaved,
    hasUnsaved: () => hadUnsaved, // ของรูปใบไหนก็ตาม
    flush,
    // หน้าดูรูปบอกว่าเปิดใบไหนอยู่ ใบนั้นแจ้งผลการบันทึกในหน้าดูรูปเอง คืนฟังก์ชันสำหรับตอนเลิกเปิด
    show(photoId: string) {
      shown.set(photoId, (shown.get(photoId) ?? 0) + 1)
      notify()
      return () => {
        const count = shown.get(photoId)! - 1
        if (count > 0) shown.set(photoId, count)
        else shown.delete(photoId)
        notify()
      }
    },
    // รูปที่บันทึกไม่สำเร็จและไม่ได้เปิดอยู่ คั่นด้วยช่องว่าง เป็นข้อความเดียวจะได้เทียบว่าเปลี่ยนหรือไม่
    failedElsewhere: () => [...drafts].flatMap(([id, draft]) => (draft.isFailed && !shown.has(id) ? [id] : [])).join(' '),
    edit(photoId: string, text: string) {
      const draft = drafts.get(photoId)
      put(photoId, { text, phase: 'dirty', isFailed: draft?.isFailed ?? false })
      clearTimeout(timers.get(photoId))
      timers.set(photoId, setTimeout(() => void flush(photoId), delayMs))
    },
    // ผู้ใช้ยืนยันว่าจะทิ้งข้อความที่พิมพ์
    discard(photoId: string) {
      clearTimeout(timers.get(photoId))
      put(photoId, undefined)
    },
    // บันทึกแล้ว เลิกจำ ครั้งหน้าใช้ค่าจากเครื่อง
    release(photoId: string) {
      if (drafts.get(photoId)?.phase === 'saved') put(photoId, undefined)
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

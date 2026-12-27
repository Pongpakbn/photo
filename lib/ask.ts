// กล่องถามก่อนทำสิ่งที่ย้อนไม่ได้ ใช้แทน window.confirm ตัวกล่องอยู่ที่ components/AskDialog.tsx
export type Question = { title: string; body: string; confirm: string; cancel: string }

type Pending = { id: number; question: Question; answer: (isConfirmed: boolean) => void }

let pending: Pending | undefined
let lastId = 0
const listeners = new Set<() => void>()

function setPending(next: Pending | undefined) {
  pending = next
  listeners.forEach((listener) => listener())
}

// มีกล่องเปิดอยู่แล้ว (เช่นกด Back ซ้ำ) ถือว่าไม่ยืนยัน กล่องเดิมยังรอคำตอบอยู่
export function ask(question: Question): Promise<boolean> {
  if (pending) return Promise.resolve(false)
  return new Promise((resolve) => setPending({ id: ++lastId, question, answer: resolve }))
}

export const asking = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  current: () => pending,
  answer(isConfirmed: boolean) {
    const answered = pending
    setPending(undefined)
    answered?.answer(isConfirmed)
  },
}

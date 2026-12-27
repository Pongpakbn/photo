import { afterEach, describe, expect, it } from 'vitest'
import { ask, asking } from './ask'

const QUESTION = { title: 'ลบไหม', body: 'กู้คืนไม่ได้', confirm: 'ลบ', cancel: 'เก็บไว้' }

afterEach(() => asking.answer(false))

describe('ask', () => {
  it('รอคำตอบแล้วปิดกล่อง', async () => {
    const answer = ask(QUESTION)
    expect(asking.current()?.question).toBe(QUESTION)
    asking.answer(true)
    expect(await answer).toBe(true)
    expect(asking.current()).toBeUndefined()
  })

  it('ถามซ้ำระหว่างที่กล่องเปิดอยู่ ถือว่าไม่ยืนยันและไม่ทับกล่องเดิม', async () => {
    const first = ask(QUESTION)
    expect(await ask({ ...QUESTION, title: 'อีกเรื่อง' })).toBe(false)
    expect(asking.current()?.question).toBe(QUESTION)
    asking.answer(true)
    expect(await first).toBe(true)
  })

  it('ถามคำถามเดิมต่อทันทีหลังตอบ ได้กล่องใหม่', async () => {
    void ask(QUESTION)
    const firstId = asking.current()?.id
    asking.answer(false)
    void ask(QUESTION)
    expect(asking.current()?.id).not.toBe(firstId)
  })
})

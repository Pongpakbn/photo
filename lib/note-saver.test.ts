import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createNoteSaver } from './note-saver'

type Save = (photoId: string, text: string) => Promise<void>

describe('createNoteSaver', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  function setup(save = vi.fn<Save>(async () => {})) {
    const unsaved: boolean[] = []
    const saver = createNoteSaver({ save, onUnsavedChange: (value) => unsaved.push(value) })
    return { saver, save, unsaved }
  }

  it('บันทึกหลังหยุดพิมพ์ 600ms ครั้งเดียวด้วยข้อความล่าสุด', async () => {
    const { saver, save, unsaved } = setup()
    saver.edit('a', 'ฝน')
    await vi.advanceTimersByTimeAsync(400)
    saver.edit('a', 'ฝนตก')
    await vi.advanceTimersByTimeAsync(599)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(save.mock.calls).toEqual([['a', 'ฝนตก']])
    expect(saver.get('a')).toMatchObject({ phase: 'saved', isFailed: false })
    expect(unsaved).toEqual([true, false])
  })

  it('flush บันทึกทันที และไม่บันทึกซ้ำเมื่อครบเวลา', async () => {
    const { saver, save } = setup()
    saver.edit('a', 'x')
    await expect(saver.flush('a')).resolves.toBe(true)
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('พิมพ์เพิ่มระหว่างบันทึก บันทึกรอบใหม่ต่อจากรอบเดิม และยังนับว่าไม่เสร็จจนกว่าจะถึงข้อความล่าสุด', async () => {
    const resolvers: (() => void)[] = []
    const save = vi.fn<Save>(() => new Promise<void>((resolve) => resolvers.push(resolve)))
    const { saver, unsaved } = setup(save)
    saver.edit('a', '1')
    const done = saver.flush('a')
    saver.edit('a', '12')
    expect(saver.flush('a')).toBe(done) // ไม่เขียนซ้อนกันสองรอบ
    resolvers[0]()
    await vi.advanceTimersByTimeAsync(0)
    expect(saver.isUnsaved('a')).toBe(true)
    resolvers[1]()
    await expect(done).resolves.toBe(true)
    expect(save.mock.calls.map((call) => call[1])).toEqual(['1', '12'])
    expect(unsaved).toEqual([true, false])
  })

  it('บันทึกไม่สำเร็จ ข้อความยังอยู่ ลองใหม่สำเร็จแล้วเลิกเตือน', async () => {
    const save = vi.fn<Save>(async () => {})
    save.mockRejectedValueOnce(new Error('เต็ม'))
    const { saver, unsaved } = setup(save)
    saver.edit('a', 'ห้ามหาย')
    await expect(saver.flush('a')).resolves.toBe(false)
    expect(saver.get('a')).toEqual({ text: 'ห้ามหาย', phase: 'dirty', isFailed: true })
    saver.release('a') // ยังไม่สำเร็จ ห้ามลืม
    expect(saver.get('a')?.text).toBe('ห้ามหาย')
    await expect(saver.flush('a')).resolves.toBe(true)
    expect(saver.get('a')).toMatchObject({ phase: 'saved', isFailed: false })
    expect(unsaved).toEqual([true, false])
    saver.release('a')
    expect(saver.get('a')).toBeUndefined()
  })

  it('ทิ้งข้อความแล้วไม่บันทึกและเลิกเตือน', async () => {
    const { saver, save, unsaved } = setup()
    saver.edit('a', 'x')
    saver.discard('a')
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).not.toHaveBeenCalled()
    expect(unsaved).toEqual([true, false])
  })

  it('รายการที่ต้องแจ้งมีเฉพาะรูปที่บันทึกไม่สำเร็จและหน้าดูรูปไม่ได้เปิดอยู่', async () => {
    const save = vi.fn<Save>(async () => {
      throw new Error('เต็ม')
    })
    const { saver } = setup(save)
    const hideA = saver.show('a')
    saver.edit('a', 'x')
    saver.edit('b', 'y')
    expect(saver.failedElsewhere()).toBe('') // ยังไม่ได้ลองบันทึก
    await saver.flush('a')
    await saver.flush('b')
    expect(saver.failedElsewhere()).toBe('b')

    const listener = vi.fn()
    saver.subscribe(listener)
    hideA()
    expect(listener).toHaveBeenCalled()
    expect(saver.failedElsewhere()).toBe('a b')

    saver.discard('a')
    save.mockImplementation(async () => {})
    await saver.flush('b')
    expect(saver.failedElsewhere()).toBe('')
  })
})

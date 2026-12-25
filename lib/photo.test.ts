import { describe, expect, it } from 'vitest'
import { exifDateToLocal } from './photo'

describe('exifDateToLocal', () => {
  it('แก้เป็นรูปแบบเก็บ โดยเวลาไม่เลื่อน', () => {
    expect(exifDateToLocal('2026:04:12 00:10:00')).toBe('2026-04-12T00:10:00')
  })

  it.each([undefined, '', '0000:00:00 00:00:00', 'ไม่ใช่วันที่'])('ค่า %s ถือว่าไม่มีวันถ่าย', (text) => {
    expect(exifDateToLocal(text)).toBeUndefined()
  })
})

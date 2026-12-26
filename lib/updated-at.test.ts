import { describe, expect, it } from 'vitest'
import { nextUpdatedAt } from './updated-at'

describe('nextUpdatedAt', () => {
  it('ของใหม่ใช้เวลาปัจจุบัน', () => {
    expect(nextUpdatedAt(undefined, 1000)).toBe(1000)
  })

  it('นาฬิกาเดินปกติใช้เวลาปัจจุบัน', () => {
    expect(nextUpdatedAt(500, 1000)).toBe(1000)
  })

  it('ของเดิมมาจากเครื่องที่นาฬิกาเร็วกว่า ค่าไม่ถอยหลังและต้องใหม่กว่าของเดิม', () => {
    expect(nextUpdatedAt(5000, 1000)).toBe(5001)
    expect(nextUpdatedAt(1000, 1000)).toBe(1001)
  })
})

import { describe, expect, it } from 'vitest'
import { wheelTarget } from './wheel-sideways'

const wheel = (over = {}) => ({ deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: false, shiftKey: false, ...over })

describe('wheelTarget', () => {
  it('หมุนลงไปทางขวา หมุนขึ้นไปทางซ้าย', () => {
    expect(wheelTarget(wheel(), 200, 1000, 800)).toBe(300)
    expect(wheelTarget(wheel({ deltaY: -100 }), 200, 1000, 800)).toBe(100)
  })
  it('ไม่เลยปลายทั้งสองข้าง', () => {
    expect(wheelTarget(wheel(), 950, 1000, 800)).toBe(1000)
    expect(wheelTarget(wheel({ deltaY: -100 }), 40, 1000, 800)).toBe(0)
  })
  it('สุดปลายแล้วปล่อยให้หน้าเว็บเลื่อน แต่หมุนกลับได้', () => {
    expect(wheelTarget(wheel(), 999.5, 1000, 800)).toBeUndefined()
    expect(wheelTarget(wheel({ deltaY: -100 }), 0, 1000, 800)).toBeUndefined()
    expect(wheelTarget(wheel({ deltaY: -100 }), 1000, 1000, 800)).toBe(900)
  })
  it('รูปน้อยจนไม่ต้องเลื่อน ปล่อยให้หน้าเว็บเลื่อน', () => {
    expect(wheelTarget(wheel(), 0, 0, 800)).toBeUndefined()
  })
  it('ไม่ยุ่งกับการซูมและการเลื่อนแนวนอนเดิม', () => {
    expect(wheelTarget(wheel({ ctrlKey: true }), 200, 1000, 800)).toBeUndefined()
    expect(wheelTarget(wheel({ shiftKey: true }), 200, 1000, 800)).toBeUndefined()
    expect(wheelTarget(wheel({ deltaX: 120 }), 200, 1000, 800)).toBeUndefined()
  })
  it('ล้อที่ส่งมาเป็นบรรทัดเลื่อนได้ระยะพอกัน', () => {
    expect(wheelTarget(wheel({ deltaY: 3, deltaMode: 1 }), 200, 1000, 800)).toBe(320)
  })
  it('ตั้งเมาส์ให้เลื่อนทีละหน้าจอ เลื่อนเท่าความกว้างที่เห็น', () => {
    expect(wheelTarget(wheel({ deltaY: 1, deltaMode: 2 }), 200, 2000, 800)).toBe(1000)
  })
})

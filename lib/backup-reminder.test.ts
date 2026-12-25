import { describe, expect, it } from 'vitest'
import { needsBackup } from './backup-reminder'

const DAY = 24 * 60 * 60 * 1000

describe('needsBackup', () => {
  it('ไม่มีการเปลี่ยนแปลง ไม่เตือน', () => {
    expect(needsBackup({ lastExportAt: 0 }, 90 * DAY)).toBe(false)
  })

  it('ยังไม่เคยส่งออก นับจากการแก้ครั้งแรก', () => {
    expect(needsBackup({ changedAt: 0 }, 29 * DAY)).toBe(false)
    expect(needsBackup({ changedAt: 0 }, 30 * DAY)).toBe(true)
  })

  it('เคยส่งออกแล้ว นับจากครั้งนั้น', () => {
    expect(needsBackup({ lastExportAt: 0, changedAt: 29 * DAY }, 30 * DAY)).toBe(true)
    expect(needsBackup({ lastExportAt: 20 * DAY, changedAt: 29 * DAY }, 30 * DAY)).toBe(false)
  })
})

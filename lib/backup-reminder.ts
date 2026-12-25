// เตือนให้ส่งออกเมื่อมีของที่ยังไม่ได้สำรองและผ่านไป 30 วัน เก็บสถานะใน localStorage
const KEY = 'year-book:backup'
const CHANGE_EVENT = 'year-book:backup-change'
const REMIND_AFTER_MS = 30 * 24 * 60 * 60 * 1000

export type BackupStatus = {
  lastExportAt?: number
  changedAt?: number // การแก้ครั้งแรกหลังส่งออกล่าสุด
}

// นับจากการส่งออกครั้งล่าสุด ถ้ายังไม่เคยส่งออกให้นับจากการแก้ครั้งแรก
export function needsBackup({ lastExportAt, changedAt }: BackupStatus, now: number): boolean {
  if (changedAt === undefined) return false
  return now - (lastExportAt ?? changedAt) >= REMIND_AFTER_MS
}

export function readBackupStatus(): BackupStatus {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

function write(status: BackupStatus) {
  localStorage.setItem(KEY, JSON.stringify(status))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function recordChange() {
  const status = readBackupStatus()
  if (status.changedAt === undefined) write({ ...status, changedAt: Date.now() })
}

export function recordExport() {
  write({ lastExportAt: Date.now() })
}

export function subscribeBackupStatus(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CHANGE_EVENT, onChange)
}

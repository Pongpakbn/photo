'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react'
import { BackupError } from '@/lib/backup-format'
import { needsBackup, readBackupStatus, subscribeBackupStatus } from '@/lib/backup-reminder'
import { exportZip, getStorageEstimate, importZip, isQuotaError } from '@/lib/store'

const BUTTON = 'turn-button border border-line'

// วันที่ตามเวลาเครื่อง ไม่ใช้ toISOString เพราะช่วงเช้าจะได้วันก่อนหน้า
function backupFileName(date: Date, year?: number): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return year === undefined ? `year-book-${stamp}.zip` : `year-book-${year}-${stamp}.zip`
}

function formatMegabytes(bytes: number | undefined): string | undefined {
  if (bytes === undefined || bytes <= 0) return undefined
  const mb = bytes / (1024 * 1024)
  return mb < 1 ? 'น้อยกว่า 1 MB' : `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // บางเบราว์เซอร์เริ่มอ่านไฟล์หลัง click คืนมาแล้ว
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export type BackupState = { message: string; isBusy: boolean }
export const IDLE_BACKUP: BackupState = { message: '', isBusy: false }

type BackupPanelProps = {
  years: number[]
  placeCount: number
  photoCount: number
  state: [BackupState, Dispatch<SetStateAction<BackupState>>] // ผู้เรียกถือไว้ แผงถูกสร้างใหม่ได้ระหว่างนำเข้า
}

export default function BackupPanel({ years, placeCount, photoCount, state: [{ message, isBusy }, setState] }: BackupPanelProps) {
  const hasData = placeCount > 0
  const shouldRemind = useSyncExternalStore(subscribeBackupStatus, () => needsBackup(readBackupStatus(), Date.now()), () => false)
  const [selectedScope, setSelectedScope] = useState<'all' | number>('all')
  const [usageBytes, setUsageBytes] = useState<number>()
  const fileInput = useRef<HTMLInputElement>(null)

  const activeScope = selectedScope !== 'all' && years.includes(selectedScope) ? selectedScope : 'all'

  useEffect(() => {
    let isCancelled = false
    getStorageEstimate().then(({ usageBytes: bytes }) => {
      if (!isCancelled) setUsageBytes(bytes)
    })
    return () => {
      isCancelled = true
    }
  }, [placeCount, photoCount])

  const setMessage = (next: string) => setState((current) => ({ ...current, message: next }))

  async function run(task: () => Promise<string>) {
    setState({ message: 'กำลังทำงาน', isBusy: true })
    try {
      setMessage(await task())
    } catch (error) {
      if (error instanceof BackupError) setMessage(error.message)
      else if (isQuotaError(error)) setMessage('พื้นที่เก็บข้อมูลเต็ม ไม่ได้นำเข้าอะไรเลย ของเดิมยังอยู่ครบ')
      else setMessage('ทำไม่สำเร็จ ข้อมูลในสมุดไม่เปลี่ยน ลองอีกครั้ง')
    }
    setState((current) => ({ ...current, isBusy: false }))
  }

  function exportBook() {
    if (!hasData || isBusy) return
    const year = activeScope === 'all' ? undefined : activeScope
    run(async () => {
      const name = backupFileName(new Date(), year)
      const blob = await exportZip({
        year,
        onProgress: (done, total) => setMessage(total > 0 ? `กำลังเตรียมรูปที่ ${done} จาก ${total}` : 'กำลังสร้างไฟล์'),
      })
      download(blob, name)
      return `สร้างไฟล์ ${name} แล้ว ตรวจในโฟลเดอร์ดาวน์โหลด`
    })
  }

  function importBook(file: File) {
    run(async () => {
      const { added, updated, skipped } = await importZip(file)
      return `นำเข้าแล้ว เพิ่ม ${added} ที่ แทนที่ ${updated} ที่ ข้าม ${skipped} ที่ (ในเครื่องใหม่กว่าหรือเท่ากัน)`
    })
  }

  function loadSample() {
    if (isBusy) return
    run(async () => {
      setMessage('กำลังโหลดข้อมูลตัวอย่างพร้อมรูปถ่าย')
      const response = await fetch('/sample-mock.zip')
      if (!response.ok) throw new BackupError('ไม่พบไฟล์ตัวอย่างในเครื่อง')
      const file = new File([await response.blob()], 'sample-mock.zip', { type: 'application/zip' })
      const { added, updated, skipped } = await importZip(file)
      return `โหลดข้อมูลตัวอย่างแล้ว เพิ่ม ${added} ที่ แทนที่ ${updated} ที่ ข้าม ${skipped} ที่`
    })
  }

  const usageLabel = formatMegabytes(usageBytes)

  return (
    <section aria-label="สำรองข้อมูล" className="flex flex-col items-center gap-3">
      {shouldRemind && <p className="bg-notice px-4 py-2 font-medium">ผ่านมา 30 วันแล้วที่ยังไม่ได้สำรอง กด &quot;ส่งออก&quot; เก็บไฟล์ไว้นอกเบราว์เซอร์</p>}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {years.length > 1 && (
          <select
            aria-label="ขอบเขตการส่งออก"
            disabled={isBusy}
            value={String(activeScope)}
            onChange={(event) => setSelectedScope(event.target.value === 'all' ? 'all' : Number(event.target.value))}
            className="min-h-11 rounded-button border border-line bg-surface px-4 font-medium"
          >
            <option value="all">ส่งออกทุกปี</option>
            {[...years].reverse().map((year) => (
              <option key={year} value={year}>
                เฉพาะปี {year}
              </option>
            ))}
          </select>
        )}
        <button type="button" className={BUTTON} onClick={exportBook} aria-disabled={!hasData || isBusy}>ส่งออก</button>
        <button type="button" className={BUTTON} onClick={() => !isBusy && fileInput.current?.click()} aria-disabled={isBusy}>นำเข้า</button>
        <button type="button" className={BUTTON} onClick={loadSample} aria-disabled={isBusy}>โหลดข้อมูลตัวอย่าง</button>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // เลือกไฟล์เดิมซ้ำได้
            if (file) importBook(file)
          }}
        />
      </div>
      {hasData && <p className="text-center text-[15px] text-muted">ไฟล์ที่ส่งออกมีโน้ตหลังรูป พิกัดของรูป และหมุดรวมถึงบ้าน ถ้าส่งให้คนอื่น เขาจะเห็น</p>}
      {hasData && (
        <p className="text-center text-[15px] text-muted">
          เก็บไว้ {placeCount} สถานที่ · {photoCount} รูป{usageLabel ? ` · ใช้พื้นที่ประมาณ ${usageLabel}` : ''}
        </p>
      )}
      <p role="status" className="min-h-6 text-center text-[15px] text-muted">{message}</p>
    </section>
  )
}

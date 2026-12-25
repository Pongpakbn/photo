// สร้างไฟล์ zip แบบทีละไฟล์ เพื่อลดการใช้หน่วยความจำตอนมีรูปจำนวนมาก
import { Zip, ZipPassThrough } from 'fflate'
import { BACKUP_VERSION, BackupError, fullPath, thumbPath, type Book } from './backup-format'

export type BlobPair = { full: Blob; thumb: Blob }

export async function createBookZip(
  book: Book,
  getBlob: (photoId: string) => Promise<BlobPair | undefined>,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let zipError: Error | null = null
  const archive = new Zip((error, data) => {
    if (error) zipError = error
    else if (data.byteLength > 0) chunks.push(data)
  })

  function addEntry(path: string, bytes: Uint8Array) {
    const entry = new ZipPassThrough(path)
    archive.add(entry)
    entry.push(bytes, true)
    if (zipError) throw zipError
  }

  addEntry('book.json', new TextEncoder().encode(JSON.stringify({ version: BACKUP_VERSION, ...book })))

  const total = book.photos.length
  for (const [index, photo] of book.photos.entries()) {
    const blobs = await getBlob(photo.id)
    if (!blobs) throw new BackupError('ไม่พบไฟล์รูปบางใบในเครื่อง')
    addEntry(fullPath(photo.id), new Uint8Array(await blobs.full.arrayBuffer()))
    addEntry(thumbPath(photo.id), new Uint8Array(await blobs.thumb.arrayBuffer()))
    onProgress?.(index + 1, total)
  }

  archive.end()
  if (zipError) throw zipError
  return new Blob(chunks, { type: 'application/zip' })
}

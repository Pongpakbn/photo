// จัดรูปลงหน้านิตยสาร เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'

export const GAP = 16
export const CAPTION = 34 // ที่ของคำบรรยายใต้รูปหนึ่งบรรทัด ตรงกับ .mz-caption
export const DAY_LINE = 46 // ที่ของบรรทัดวันเหนือรูป ตรงกับ .mz-day-line
export const ROW_GAP = 20
const PER_PAGE = 3 // รูปต่อหน้ามากสุด เกินนี้ขึ้นหน้าคู่ใหม่

export type LayoutPhoto = { id: string; width: number; height: number }

export const ratioOf = ({ width, height }: LayoutPhoto) => (width > 0 && height > 0 ? width / height : 1)

// รูปปกขึ้นก่อนเสมอ ที่เหลือคงลำดับในสมุด
export function coverFirst<T extends { id: string }>(photos: T[], coverPhotoId?: string): T[] {
  const cover = coverPhotoOf({ coverPhotoId, photos })
  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : []
}

// รูปในหน้าเปิดเรื่อง ใหญ่สุดที่ลงหนึ่งหน้าได้โดยไม่ตัดรูป
export function openingBox(photo: LayoutPhoto, width: number, height: number) {
  const fitted = Math.floor(Math.min(width, height * ratioOf(photo)))
  return { width: fitted, height: Math.round(fitted / ratioOf(photo)) }
}

export type PagePhoto = { id: string; ratio: number; isStart: boolean } // isStart คือรูปแรกของวัน มีบรรทัดวันอยู่เหนือรูป
export type PageRow = { ids: string[]; hasDay: boolean; height: number; widths: number[] }
export type InsideSpread = { width: number; pages: [PageRow[], PageRow[]] } // width คือความกว้างของรูปเต็มแถว เท่ากันทั้งสองหน้า

// แบ่งรูปตามลำดับลงหน้าซ้ายกับหน้าขวา ทุกแถวเต็มความกว้างหน้า ไม่มีรูปคร่อมสัน
// เลือกการแบ่งแถวที่สองหน้าสูงใกล้กันที่สุด แล้วย่อทั้งคู่เท่ากันให้สูงไม่เกิน height
export function insideSpreads(photos: PagePhoto[], width: number, height: number): InsideSpread[] {
  const pageCount = Math.ceil(photos.length / PER_PAGE / 2) * 2
  const page = (at: number) => photos.slice(Math.floor((at * photos.length) / pageCount), Math.floor(((at + 1) * photos.length) / pageCount))
  return Array.from({ length: pageCount / 2 }, (_, at) => {
    const best = { score: Infinity, pages: [[], []] as [PagePhoto[][], PagePhoto[][]] }
    for (const left of partitions(page(at * 2))) {
      for (const right of partitions(page(at * 2 + 1))) {
        const [a, b] = [left, right].map((rows) => pictures(rows, width) + extras(rows))
        const over = Math.max(a, b) - width * 1.15
        // หน้าสูงไปยังย่อได้ หน้าเตี้ยไปกลายเป็นแถบบางๆ จึงเลี่ยงมากกว่า
        const score = Math.abs(a - b) + (over > 0 ? over * 0.5 : over * -1.5)
        if (score < best.score) Object.assign(best, { score, pages: [left, right] })
      }
    }
    const scale = Math.min(1, ...best.pages.map((rows) => Math.max(0.6, (height - extras(rows)) / pictures(rows, width))))
    const fitted = Math.floor(width * scale)
    return { width: fitted, pages: best.pages.map((rows) => rows.map((row) => toRow(row, fitted))) as InsideSpread['pages'] }
  })
}

const rowHeight = (row: PagePhoto[], width: number) => (width - GAP * (row.length - 1)) / row.reduce((sum, { ratio }) => sum + ratio, 0)
const pictures = (rows: PagePhoto[][], width: number) => rows.reduce((sum, row) => sum + rowHeight(row, width), 0)
const extras = (rows: PagePhoto[][]) => rows.reduce((sum, row) => sum + CAPTION + ROW_GAP + (row.some(({ isStart }) => isStart) ? DAY_LINE : 0), 0)

function toRow(row: PagePhoto[], width: number): PageRow {
  const height = Math.floor(rowHeight(row, width))
  return { ids: row.map(({ id }) => id), hasDay: row.some(({ isStart }) => isStart), height, widths: row.length === 1 ? [width] : row.map(({ ratio }) => Math.floor(height * ratio)) }
}

// ทุกวิธีแบ่งเป็นแถวโดยคงลำดับ
function partitions<T>(items: T[]): T[][][] {
  if (items.length === 0) return [[]]
  return items.flatMap((_, index) => partitions(items.slice(index + 1)).map((rest) => [items.slice(0, index + 1), ...rest]))
}

// ตารางรูปหนึ่งหน้ากระดาษ สิบสองใบเป็นแถวละ 3 สี่แถว จำนวนไม่ลงตัวให้บางใบกว้างสองช่อง สลับซ้ายขวาทีละแถว
export function mosaicRows<T>(items: T[]): { item: T; span: number }[][] {
  const count = Math.ceil(Math.sqrt(items.length))
  const columns = count && Math.ceil(items.length / count)
  const extra = columns * count - items.length
  const rows: { item: T; span: number }[][] = []
  let at = 0
  for (let row = 0; row < count; row++) {
    const cells = columns - (row < extra ? 1 : 0)
    const wide = row < extra ? (row % 2 ? cells - 1 : 0) : -1
    rows.push(items.slice(at, at + cells).map((item, index) => ({ item, span: index === wide ? 2 : 1 })))
    at += cells
  }
  return rows
}

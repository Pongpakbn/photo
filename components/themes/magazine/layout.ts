// จัดรูปลงหน้านิตยสาร เป็น pure function
// import แบบสัมพัทธ์เพราะเทสต์รันโดยไม่มีทางลัด @/
import { coverPhotoOf } from '../../../lib/sort'

export const GAP = 16
export const CAPTION = 50 // ที่ของคำบรรยายใต้รูปสองบรรทัด ตรงกับ .mz-caption
export const ROW_GAP = 12
const PER_PAGE = 3 // รูปต่อหน้ามากสุด เกินนี้ขึ้นหน้าคู่ใหม่
const TALL_PAGE = 430 // หน้าเตี้ยกว่านี้ลงได้แค่สองรูป ไม่อย่างนั้นรูปเล็กเกินไป
const ALIGNED_BONUS = 1.12
const HEAD = 78 // ขอบบนกับบรรทัดหัวหน้า ตรงกับ .mz-page
const FOOT = 40 // เลขหน้า

export type LayoutPhoto = { id: string; width: number; height: number }

export const ratioOf = ({ width, height }: LayoutPhoto) => (width > 0 && height > 0 ? width / height : 1)

// รูปปกขึ้นก่อนเสมอ ที่เหลือคงลำดับในสมุด
export function coverFirst<T extends { id: string }>(photos: T[], coverPhotoId?: string): T[] {
  const cover = coverPhotoOf({ coverPhotoId, photos })
  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : []
}

// หนังสือเล่มเดียวพอดีที่ว่าง สัดส่วนหน้าคู่เท่าฉากฉายรูป กว้างเป็นเลขคู่ให้สองหน้าต่อกันพอดี
export function openBook(room: { width: number; height: number }) {
  const width = Math.floor(Math.min(room.width, room.height * 1.6) / 2) * 2
  const height = Math.round(width / 1.6)
  const edge = Math.round(width * 0.04)
  return { width, height, edge, inner: { width: width / 2 - edge * 2, height: height - HEAD - FOOT } } // inner คือที่ลงรูปของหนึ่งหน้า
}

// จอตั้งกับมือถือ เปิดทีละหน้า หน้าเดียวเต็มที่ว่าง
export function openPage(room: { width: number; height: number }) {
  const { width } = room
  const height = Math.round(Math.min(room.height, width * 1.75))
  const edge = Math.round(width * 0.055)
  return { width, height, edge, inner: { width: width - edge * 2, height: height - HEAD - FOOT } }
}

export type PageRow = { ids: string[]; height: number; widths: number[] }
export type PageLayout = { width: number; rows: PageRow[] } // width คือความกว้างของแถวที่กว้างสุด

// จัดรูปลงหนึ่งหน้าให้ใหญ่ที่สุด รวมคำบรรยายแล้วสูงไม่เกินหน้า ไม่ตัดรูป
export function pageLayout(photos: LayoutPhoto[], width: number, height: number): PageLayout {
  let best = { score: 0, layout: { width: 0, rows: [] } as PageLayout }
  for (const split of partitions(photos)) {
    const sums = split.map((row) => row.reduce((sum, photo) => sum + ratioOf(photo), 0))
    const gaps = split.map((row) => GAP * (row.length - 1))
    const room = height - split.length * CAPTION - (split.length - 1) * ROW_GAP
    const fullWidth = (room + gaps.reduce((sum, gap, at) => sum + gap / sums[at], 0)) / sums.reduce((sum, ratios) => sum + 1 / ratios, 0)
    const alignedWidth = Math.min(width, fullWidth)
    const most = sums.map((ratios, at) => (width - gaps[at]) / ratios)
    const level = levelOf(most, room)
    // แบบแรกทุกแถวกว้างเท่ากัน ขอบรูปตรงกัน แบบหลังทุกแถวสูงเท่ากันเท่าที่กว้างพอ ใช้เมื่อได้รูปใหญ่กว่าชัดเจน เช่นรูปผอมคู่กับรูปกว้างมาก
    const aligned = sums.map((ratios, at) => (alignedWidth - gaps[at]) / ratios)
    const leveled = most.map((tallest) => Math.min(tallest, level))
    for (const [heights, weight] of [[aligned, ALIGNED_BONUS], [leveled, 1]] as const) {
      // รวมด้านไม่ใช่พื้นที่ รูปในหน้าจึงขนาดใกล้กัน ไม่ใช่ใหญ่ใบเดียวแล้วที่เหลือจิ๋ว
      const score = Math.min(...heights) >= 1 ? split.reduce((sum, row, at) => sum + row.reduce((total, photo) => total + heights[at] * Math.sqrt(ratioOf(photo)), 0), 0) * weight : 0
      if (score <= best.score) continue
      const rows = split.map((row, at) => ({
        ids: row.map(({ id }) => id),
        height: Math.floor(heights[at]),
        widths: row.map((photo) => Math.floor(heights[at] * ratioOf(photo) + 0.001)),
      }))
      best = { score, layout: { width: Math.max(...rows.map((row, at) => row.widths.reduce((sum, item) => sum + item, gaps[at]))), rows } }
    }
  }
  return best.layout
}

// ความสูงแถวที่ทำให้รวมกันพอดี room โดยแถวที่สูงได้ไม่ถึงให้ที่เหลือกับแถวอื่น
function levelOf(most: number[], room: number) {
  let left = room
  const sorted = [...most].sort((a, b) => a - b)
  for (const [index, tallest] of sorted.entries()) {
    const share = left / (sorted.length - index)
    if (tallest >= share) return share
    left -= tallest
  }
  return Infinity
}

// แบ่งรูปตามลำดับลงหน้าซ้ายกับหน้าขวาเท่าๆ กัน ไม่มีรูปคร่อมสัน
export function insideSpreads(photos: LayoutPhoto[], width: number, height: number): [PageLayout, PageLayout][] {
  const pageCount = Math.ceil(photos.length / (height < TALL_PAGE ? PER_PAGE - 1 : PER_PAGE) / 2) * 2
  const page = (at: number) => pageLayout(photos.slice(Math.floor((at * photos.length) / pageCount), Math.floor(((at + 1) * photos.length) / pageCount)), width, height)
  return Array.from({ length: pageCount / 2 }, (_, at) => [page(at * 2), page(at * 2 + 1)])
}

// เปิดทีละหน้า: รูปไม่ผอมสองใบติดกันลงหน้าเดียวกัน รูปแนวตั้งได้หน้าของตัวเอง
export function singlePages(photos: LayoutPhoto[], width: number, height: number): PageLayout[] {
  const pages: PageLayout[] = []
  for (let at = 0; at < photos.length; ) {
    const pair = photos.slice(at, at + 2)
    const group = pair.every((photo) => ratioOf(photo) >= 1) ? pair : pair.slice(0, 1)
    pages.push(pageLayout(group, width, height))
    at += group.length
  }
  return pages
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

// ค้นหาข้ามปี เป็น pure function
// จับคู่แบบ "มีคำนั้นอยู่ในข้อความ" เพราะภาษาไทยไม่เว้นวรรคระหว่างคำ ไม่ใช้ regex อักขระพิเศษจึงเป็นตัวอักษรธรรมดา
import type { PlaceWithPhotos, YearSummary } from './store'
import { MONTH_ABBRS, MONTH_NAMES } from './thai-date'

export const SEARCH_LIMIT = 30

const EXCERPT_BEFORE = 24
const EXCERPT_LENGTH = 90
// สระบนล่าง วรรณยุกต์ และครึ่งหลังของ emoji ต้องติดกับตัวหน้า ตัดหรือเน้นคั่นกลางไม่ได้
const CONTINUES = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\uDC00-\uDFFF]/

export type SearchResult = {
  place: PlaceWithPhotos
  photo?: PlaceWithPhotos['photos'][number] // มีเมื่อผลเป็นรูป ไม่มีคือผลเป็นสถานที่
}

export type Segment = { text: string; isMatch: boolean }
export type Snippet = { label?: string; text: string }

export function searchWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

const containsAny = (text: string, words: string[]) => words.some((word) => text.toLowerCase().includes(word))

// ลำดับ: ชื่อสถานที่ (รวมเดือนและปี) > เรื่องเล่า > คำบรรยายกับโน้ต ในกลุ่มเดียวกันใหม่ไปเก่า
export function searchBook(years: YearSummary[], query: string): { results: SearchResult[]; total: number } {
  const words = searchWords(query)
  if (words.length === 0) return { results: [], total: 0 }

  // beYear คือปี พ.ศ. ของเล่ม ต้องพิมพ์ครบ 4 หลัก ตัวเลขบางส่วนยังเทียบกับ ค.ศ. และข้อความอย่างเดิม
  const hasAll = (beYear: string, ...fields: string[]) => {
    const text = fields.join('\n').toLowerCase()
    return words.every((word) => word === beYear || text.includes(word))
  }
  const found: { rank: number; date: string; createdAt: number; result: SearchResult }[] = []

  for (const { places } of years) {
    for (const place of places) {
      const when = `${MONTH_NAMES[place.month - 1]} ${MONTH_ABBRS[place.month - 1]} ${place.year}`
      const beYear = String(place.year + 543)
      const story = place.story ?? ''
      if (hasAll(beYear, place.name, story, when)) {
        const rank = !containsAny(place.name, words) && containsAny(story, words) ? 1 : 0
        const date = place.photos.flatMap((photo) => photo.takenAt ?? []).sort()[0] ?? ''
        found.push({ rank, date, createdAt: place.createdAt, result: { place } })
      }
      for (const photo of place.photos) {
        const caption = photo.caption ?? ''
        const note = photo.note ?? ''
        // ต้องมีคำอยู่ที่ตัวรูปเองอย่างน้อยหนึ่งคำ ไม่อย่างนั้นพิมพ์ชื่อที่แล้วรูปทุกใบจะขึ้นมา
        if (!containsAny(`${caption}\n${note}`, words) || !hasAll(beYear, caption, note, place.name, when)) continue
        found.push({ rank: 2, date: photo.takenAt ?? '', createdAt: photo.createdAt, result: { place, photo } })
      }
    }
  }

  found.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.result.place.year - a.result.place.year ||
      b.result.place.month - a.result.place.month ||
      b.date.localeCompare(a.date) || // ไม่มีวันถ่ายอยู่ท้าย
      b.createdAt - a.createdAt,
  )
  return { results: found.slice(0, SEARCH_LIMIT).map((item) => item.result), total: found.length }
}

// ตัดเอาช่วงรอบคำแรกที่ตรง
export function excerpt(text: string, words: string[]): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const lower = flat.toLowerCase()
  const hits = words.map((word) => lower.indexOf(word)).filter((at) => at >= 0)
  const first = hits.length ? Math.min(...hits) : 0
  let start = Math.max(0, Math.min(first - EXCERPT_BEFORE, flat.length - EXCERPT_LENGTH))
  while (start > 0 && CONTINUES.test(flat[start])) start -= 1
  let end = Math.min(flat.length, start + EXCERPT_LENGTH)
  while (end < flat.length && CONTINUES.test(flat[end])) end += 1
  return `${start > 0 ? '…' : ''}${flat.slice(start, end)}${end < flat.length ? '…' : ''}`
}

// ข้อความช่วงที่ตรงของผลหนึ่งรายการ ชื่อที่กับเดือนปีอยู่ที่หัวรายการแล้ว
export function snippetsOf({ place, photo }: SearchResult, words: string[]): Snippet[] {
  const fields = photo ? [{ text: photo.caption }, { label: 'หลังรูป', text: photo.note }] : [{ text: place.story }]
  return fields.flatMap(({ label, text }) => (text && containsAny(text, words) ? [{ label, text: excerpt(text, words) }] : []))
}

// แบ่งข้อความเป็นช่วงที่ตรงกับไม่ตรง ใช้เน้นคำ
export function highlight(text: string, words: string[]): Segment[] {
  const lower = text.toLowerCase()
  const marked = new Array<boolean>(text.length).fill(false)
  for (const word of words) {
    for (let at = lower.indexOf(word); at >= 0; at = lower.indexOf(word, at + word.length)) {
      let start = at
      let end = at + word.length
      while (start > 0 && CONTINUES.test(text[start])) start -= 1
      while (end < text.length && CONTINUES.test(text[end])) end += 1
      marked.fill(true, start, end)
    }
  }

  const segments: Segment[] = []
  for (let start = 0, end = 1; start < text.length; start = end, end += 1) {
    while (end < text.length && marked[end] === marked[start]) end += 1
    segments.push({ text: text.slice(start, end), isMatch: marked[start] })
  }
  return segments
}

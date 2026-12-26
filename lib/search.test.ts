import { describe, expect, it } from 'vitest'
import { excerpt, highlight, SEARCH_LIMIT, searchBook, searchWords, snippetsOf, type SearchResult } from './search'
import type { PlaceWithPhotos, YearSummary } from './store'

type PhotoInput = { id: string; caption?: string; note?: string; takenAt?: string }

function place(id: string, year: number, month: number, extra: { name?: string; story?: string; photos?: PhotoInput[] } = {}): PlaceWithPhotos {
  return {
    id,
    year,
    month,
    name: extra.name ?? id,
    story: extra.story,
    color: '#2347c5',
    createdAt: 1,
    updatedAt: 1,
    photos: (extra.photos ?? []).map((photo, index) => ({ placeId: id, width: 4, height: 3, createdAt: index, ...photo })),
  }
}

function book(...places: PlaceWithPhotos[]): YearSummary[] {
  return [...new Set(places.map((item) => item.year))].sort().map((year) => ({ year, places: places.filter((item) => item.year === year) }))
}

const ids = (results: SearchResult[]) => results.map((item) => item.photo?.id ?? item.place.id)
const search = (years: YearSummary[], query: string) => ids(searchBook(years, query).results)

describe('searchBook', () => {
  it('พิมพ์ปี พ.ศ. ได้เล่มปี ค.ศ. ที่ตรงกัน พิมพ์ ค.ศ. ได้ผลเดิม', () => {
    const years = book(
      place('a25', 2025, 4, { name: 'กระบี่', photos: [{ id: 'p25', caption: 'เรือ' }] }),
      place('a26', 2026, 4, { name: 'กระบี่', photos: [{ id: 'p26', caption: 'เรือ' }] }),
    )
    expect(search(years, '2569')).toEqual(['a26'])
    expect(search(years, '2569')).toEqual(search(years, '2026'))
    expect(search(years, 'กระบี่ 2568')).toEqual(['a25'])
    expect(search(years, 'เรือ 2569')).toEqual(['p26'])
    expect(search(years, '256')).toEqual([])
    expect(search(years, '202')).toEqual(['a26', 'a25'])
  })

  it('เจอคำกลางประโยคไทยในชื่อ เรื่องเล่า คำบรรยาย และโน้ต จากหลายปี', () => {
    const years = book(
      place('ชื่อ', 2023, 1, { name: 'บ้านฝนตกชุก' }),
      place('เรื่อง', 2024, 2, { story: 'วันนั้นนึกว่าฝนตกทั้งวันเสียแล้ว' }),
      place('ก', 2025, 3, { photos: [{ id: 'คำบรรยาย', caption: 'หลบฝนตกใต้ชายคา' }] }),
      place('ข', 2026, 4, { photos: [{ id: 'โน้ต', note: 'ตอนถ่ายใบนี้ฝนตกหนักมาก' }] }),
    )
    expect(search(years, 'ฝนตก')).toEqual(['ชื่อ', 'เรื่อง', 'โน้ต', 'คำบรรยาย'])
  })

  it('ชื่อตรงมาก่อน แล้วเรื่องเล่า แล้วคำบรรยายกับโน้ต ในกลุ่มเดียวกันใหม่ไปเก่า', () => {
    const years = book(
      place('ทะเลเก่า', 2022, 5),
      place('ทะเลใหม่', 2026, 1),
      place('ทะเลกลางปี', 2026, 8),
      place('เรื่อง', 2026, 12, { story: 'ไปทะเล' }),
      place('รูป', 2026, 12, {
        photos: [
          { id: 'ไม่มีวัน', caption: 'ทะเล' },
          { id: 'เช้า', caption: 'ทะเล', takenAt: '2026-12-01T06:00:00' },
          { id: 'เย็น', note: 'ทะเล', takenAt: '2026-12-01T18:00:00' },
        ],
      }),
    )
    expect(search(years, 'ทะเล')).toEqual(['ทะเลกลางปี', 'ทะเลใหม่', 'ทะเลเก่า', 'เรื่อง', 'เย็น', 'เช้า', 'ไม่มีวัน'])
  })

  it('หลายคำต้องตรงทุกคำ "กระบี่ 2025" ได้เฉพาะปี 2025', () => {
    const years = book(
      place('k24', 2024, 4, { name: 'กระบี่', photos: [{ id: 'p24', caption: 'เรือ' }] }),
      place('k25', 2025, 4, { name: 'กระบี่', photos: [{ id: 'p25', caption: 'เรือ' }] }),
      place('น่าน', 2025, 1),
    )
    expect(search(years, 'กระบี่ 2025')).toEqual(['k25'])
    expect(search(years, '  2025   กระบี่ ')).toEqual(['k25'])
    expect(search(years, 'กระบี่ เรือ')).toEqual(['p25', 'p24'])
    expect(search(years, 'กระบี่ 2025 เรือ')).toEqual(['p25'])
    expect(search(years, 'กระบี่ เชียงใหม่')).toEqual([])
  })

  it('ค้นเดือนได้ทั้งชื่อเต็มและย่อ และเลขปี โดยรูปไม่ขึ้นตามมาทั้งเล่ม', () => {
    const years = book(place('สงกรานต์', 2025, 4, { photos: [{ id: 'x', caption: 'น้ำ' }] }), place('หนาว', 2025, 12))
    expect(search(years, 'เมษายน')).toEqual(['สงกรานต์'])
    expect(search(years, 'เม.ย.')).toEqual(['สงกรานต์'])
    expect(search(years, '2025')).toEqual(['หนาว', 'สงกรานต์'])
    expect(search(years, 'น้ำ เม.ย.')).toEqual(['x'])
  })

  it('ช่องว่างล้วนและสมุดว่างไม่มีผล', () => {
    const years = book(place('ก', 2025, 1))
    expect(searchBook(years, '')).toEqual({ results: [], total: 0 })
    expect(searchBook(years, '   \t ')).toEqual({ results: [], total: 0 })
    expect(searchBook([], 'ก')).toEqual({ results: [], total: 0 })
  })

  it('อักขระพิเศษเป็นตัวอักษรธรรมดา และไม่สนตัวพิมพ์เล็กใหญ่', () => {
    const years = book(place('Cafe', 2025, 1, { name: 'Café (A*)', story: 'ราคา $5 [ถูก] \\o/ ?+' }))
    for (const query of ['(', '*', '(a*)', '[ถูก]', '\\o/', '?+', '$5', 'café', 'CAFÉ']) expect(search(years, query)).toEqual(['Cafe'])
    for (const query of ['.*', ')(', '^']) expect(search(years, query)).toEqual([])
  })

  it('แสดงไม่เกิน 30 รายการ และบอกจำนวนทั้งหมด', () => {
    const photos = Array.from({ length: 45 }, (_, index) => ({ id: `p${index}`, caption: 'ดอกไม้' }))
    const { results, total } = searchBook(book(place('สวน', 2025, 1, { photos })), 'ดอกไม้')
    expect(results).toHaveLength(SEARCH_LIMIT)
    expect(total).toBe(45)
  })

  it('2,000 รูปค้นเสร็จเร็ว', () => {
    const places = Array.from({ length: 100 }, (_, at) =>
      place(`p${at}`, 2000 + (at % 26), (at % 12) + 1, {
        story: 'เรื่องยาว'.repeat(50),
        photos: Array.from({ length: 20 }, (_, index) => ({ id: `${at}-${index}`, caption: 'คำบรรยาย', note: 'โน้ต'.repeat(100) })),
      }),
    )
    const years = book(...places)
    const startedAt = performance.now()
    expect(searchBook(years, 'โน้ต').total).toBe(2000)
    expect(performance.now() - startedAt).toBeLessThan(200)
  })
})

describe('ข้อความช่วงที่ตรง', () => {
  const words = searchWords('ฝนตก')

  it('ตัดเอาช่วงรอบคำ โดยไม่ตัดสระหรือวรรณยุกต์ออกจากพยัญชนะ', () => {
    const text = `${'ที่นี่'.repeat(30)}ฝนตก${'ที่นั่น'.repeat(30)}`
    const short = excerpt(text, words)
    expect(short).toContain('ฝนตก')
    expect(short.startsWith('…')).toBe(true)
    expect(short.endsWith('…')).toBe(true)
    expect(short.slice(1)).not.toMatch(/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/)
    expect(short.length).toBeLessThan(100)
    expect(excerpt('บรรทัดแรก\n\nฝนตก', words)).toBe('บรรทัดแรก ฝนตก')
  })

  it('เน้นทุกที่ที่ตรง รวมวรรณยุกต์ของตัวสุดท้าย', () => {
    expect(highlight('ฝนตก แล้ว ฝนตก', words)).toEqual([
      { text: 'ฝนตก', isMatch: true },
      { text: ' แล้ว ', isMatch: false },
      { text: 'ฝนตก', isMatch: true },
    ])
    expect(highlight('ที่นี่', searchWords('ท'))).toEqual([
      { text: 'ที่', isMatch: true },
      { text: 'นี่', isMatch: false },
    ])
    expect(highlight('ABC', searchWords('b'))).toEqual([
      { text: 'A', isMatch: false },
      { text: 'B', isMatch: true },
      { text: 'C', isMatch: false },
    ])
    expect(highlight('', words)).toEqual([])
  })

  it('สถานที่แสดงเรื่องเล่า รูปแสดงคำบรรยายและโน้ตเฉพาะที่ตรง', () => {
    const item = place('ก', 2025, 1, { story: 'ฝนตกทั้งวัน', photos: [{ id: 'x', caption: 'ฟ้าใส', note: 'ก่อนฝนตก' }] })
    expect(snippetsOf({ place: item }, words)).toEqual([{ label: undefined, text: 'ฝนตกทั้งวัน' }])
    expect(snippetsOf({ place: item, photo: item.photos[0] }, words)).toEqual([{ label: 'หลังรูป', text: 'ก่อนฝนตก' }])
  })
})

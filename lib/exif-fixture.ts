// สร้าง EXIF สังเคราะห์สำหรับเทสต์ จะได้ไม่ต้องใช้รูปส่วนตัว แอปไม่ได้ import ไฟล์นี้

export type FixtureExif = {
  takenAt?: string // "2026:04:12 17:40:00"
  gps?: { lat: number; lng: number }
}

type Entry = { tag: number; type: 2 | 4 | 5; count: number; data: number[] } // 2 ข้อความ, 4 เลข 32 บิต, 5 เศษส่วน

const u16 = (value: number) => [value & 0xff, (value >> 8) & 0xff]
const u32 = (value: number) => [...u16(value & 0xffff), ...u16(value >>> 16)]
const bytesOf = (text: string) => [...text].map((letter) => letter.charCodeAt(0))
const ascii = (tag: number, text: string): Entry => ({ tag, type: 2, count: text.length + 1, data: [...bytesOf(text), 0] })

// องศา ลิปดา ฟิลิปดา แบบที่กล้องเขียน เครื่องหมายอยู่ในแท็ก Ref
function coordinate(tag: number, value: number): Entry {
  const total = Math.round(Math.abs(value) * 3600 * 10000)
  const degrees = Math.floor(total / 36_000_000)
  const minutes = Math.floor((total % 36_000_000) / 600_000)
  const seconds = total % 600_000
  return { tag, type: 5, count: 3, data: [degrees, 1, minutes, 1, seconds, 10000].flatMap(u32) }
}

// หนึ่ง IFD ค่าที่ยาวเกิน 4 ไบต์วางต่อท้าย
function ifd(entries: Entry[], offset: number): number[] {
  const extraStart = offset + 2 + entries.length * 12 + 4
  const extra: number[] = []
  const table = entries.flatMap(({ tag, type, count, data }) => {
    let value = [...data, 0, 0, 0, 0].slice(0, 4)
    if (data.length > 4) {
      value = u32(extraStart + extra.length)
      extra.push(...data, ...(data.length % 2 ? [0] : []))
    }
    return [...u16(tag), ...u16(type), ...u32(count), ...value]
  })
  return [...u16(entries.length), ...table, ...u32(0), ...extra]
}

function tiff({ takenAt, gps }: FixtureExif): number[] {
  const exifEntries = takenAt ? [ascii(0x9003, takenAt)] : []
  const gpsEntries = gps
    ? [
        ascii(1, gps.lat < 0 ? 'S' : 'N'),
        coordinate(2, gps.lat),
        ascii(3, gps.lng < 0 ? 'W' : 'E'),
        coordinate(4, gps.lng),
      ]
    : []
  const root = (exifAt: number, gpsAt: number) =>
    ifd(
      [
        { tag: 0x8769, type: 4, count: 1, data: u32(exifAt) },
        ...(gps ? [{ tag: 0x8825, type: 4, count: 1, data: u32(gpsAt) } as Entry] : []),
      ],
      8,
    )
  const exifAt = 8 + root(0, 0).length
  const exifIfd = ifd(exifEntries, exifAt)
  const gpsAt = exifAt + exifIfd.length
  return [...bytesOf('II'), ...u16(42), ...u32(8), ...root(exifAt, gpsAt), ...exifIfd, ...(gps ? ifd(gpsEntries, gpsAt) : [])]
}

const EXIF_HEADER = [...bytesOf('Exif'), 0, 0]
const SOI = [0xff, 0xd8]

// แทรก APP1 ต่อจาก SOI ของ JPEG ที่มีอยู่ ไม่ส่งมาจะได้ไฟล์ที่มีแต่ส่วนหัว
export function jpegWithExif(exif: FixtureExif, jpeg: Uint8Array = new Uint8Array([...SOI, 0xff, 0xd9])): Uint8Array<ArrayBuffer> {
  const body = [...EXIF_HEADER, ...tiff(exif)]
  const length = body.length + 2
  return new Uint8Array([...SOI, 0xff, 0xe1, length >> 8, length & 0xff, ...body, ...jpeg.slice(2)])
}

// คอนเทนเนอร์ HEIF ที่มีแต่รายการ Exif ไม่มีภาพ ใช้ตรวจการอ่านข้อมูลจาก .heic เท่านั้น
export function heicWithExif(exif: FixtureExif): Uint8Array<ArrayBuffer> {
  const be16 = (value: number) => [(value >> 8) & 0xff, value & 0xff]
  const be32 = (value: number) => [...be16(value >>> 16), ...be16(value & 0xffff)]
  const box = (name: string, content: number[]) => [...be32(content.length + 8), ...bytesOf(name), ...content]
  const fullBox = (name: string, version: number, content: number[]) => box(name, [version, 0, 0, 0, ...content])

  const item = [...be32(EXIF_HEADER.length), ...EXIF_HEADER, ...tiff(exif)]
  const fileType = box('ftyp', [...bytesOf('heic'), ...be32(0), ...bytesOf('mif1heic')])
  const meta = (itemAt: number) =>
    fullBox('meta', 0, [
      ...fullBox('hdlr', 0, [...be32(0), ...bytesOf('pict'), ...be32(0), ...be32(0), ...be32(0), 0]),
      ...fullBox('iinf', 0, [...be16(1), ...fullBox('infe', 2, [...be16(1), ...be16(0), ...bytesOf('Exif'), 0])]),
      ...fullBox('iloc', 0, [0x44, 0x00, ...be16(1), ...be16(1), ...be16(0), ...be16(1), ...be32(itemAt), ...be32(item.length)]),
    ])
  const itemAt = fileType.length + meta(0).length + 8
  return new Uint8Array([...fileType, ...meta(itemAt), ...box('mdat', item)])
}

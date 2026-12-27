// รายการธีมและสัญญาระหว่างส่วนกลางกับธีม
// ส่วนกลางโหลดข้อมูล ธีมรับเป็น props อย่างเดียว ห้ามเรียก lib/store เอง
import type { ComponentType, ReactNode, Ref } from 'react'
import type { Memory } from './memory'
import type { Slide } from './slideshow'
import type { Timeline } from './slideshow-timeline'
import type { PlaceWithPhotos, YearSummary } from './store'
import type { TimePairMatch } from './time-pair'
import { THEME_IDS, type ThemeId } from './theme-choice'
import type { PhotoUrls } from './use-photo-urls'

export type ViewPhoto = PlaceWithPhotos['photos'][number] & { url?: string } // url มีเมื่อธีมขอรูปเต็ม (placeImages)

// รูป "วันนี้ในสมุด" ส่วนกลางเลือกและโหลดรูปเต็มใบเดียว ลิงก์ที่เปิดรูปนั้นคือ /[year]/[placeId]?photo=<id>
export type MemoryPhoto = Memory & { url: string }

// รูปขวาของ "เวลาซ้อน" คู่กับ memory ธีมวาดด้วย components/TimePair
export type PairPhoto = TimePairMatch & { url: string }

export type HomeProps = {
  years: YearSummary[] // เรียงเก่าไปใหม่ สมุดว่างจะมีปีปัจจุบันเปล่าๆ หนึ่งปี
  isEmpty: boolean
  thumbUrls: PhotoUrls // ของรูปที่ homeThumbIds ขอไว้
  memory?: MemoryPhoto // ไม่มีเมื่อไม่มีรูปที่เข้าเกณฑ์ ธีมไม่ต้องแสดงส่วนนี้
  pair?: PairPhoto // มีเฉพาะธีมที่ตั้ง hasTimePair และหาคู่ได้ ไม่มีให้แสดง memory ใบเดียว
  yearColors: Partial<Record<number, string>> // ปีที่ยังไม่มีค่าคือกำลังโหลด
  onPickYearColor: (year: number, color: string) => void
  backupPanel: ReactNode
}

export type YearProps = {
  year: number
  color: string
  places: PlaceWithPhotos[]
  thumbUrls: PhotoUrls // ของรูปที่ yearThumbIds ขอไว้
  onPlay?: () => void // ฉายรูปทั้งปี ไม่มีเมื่อปีนั้นไม่มีรูป ธีมไม่แสดงปุ่ม
  allYears?: YearSummary[] // ทุกปี มีเฉพาะธีมที่ตั้ง needsAllYears
}

// compareMonth คือเดือนที่หน้าปีกำลังเทียบข้ามปี (?compare=)
export type YearContext = { allYears?: YearSummary[]; compareMonth?: number }

export type PlaceProps = {
  place: PlaceWithPhotos
  photos: ViewPhoto[] // ตามลำดับในสมุด
  thumbUrls: PhotoUrls // เฉพาะรูปที่ธีมขอผ่าน onNeedThumbs
  onNeedThumbs: (photoIds: string[]) => void // ส่งชุดที่ต้องใช้ตอนนี้ทั้งหมด ใบที่ไม่อยู่ในชุดถูกคืนหน่วยความจำ
  onOpenPhoto: (photoId: string) => void // เปิดหน้าดูรูปของส่วนกลาง
  // สำหรับธีมที่ใช้รูปย่อแต่ขอรูปเต็มบางใบ (ใบที่แสดงกว้างกว่ารูปย่อ) ส่งชุดที่ต้องใช้ตอนนี้ทั้งหมด ใบที่ไม่ขอแล้วถูกคืนหน่วยความจำ
  fullUrls: PhotoUrls
  onNeedFull: (photoIds: string[]) => void
  // รูปที่หน้าดูรูปเปิดทับอยู่ ธีมต้องหยุดฟังคีย์ลัดของตัวเอง ถ้าธีมเพิ่งถูกสลับเข้ามาให้แสดงรูปนี้
  // รูปย่อที่กดได้ต้องมี data-photo-id ส่วนกลางใช้คืนโฟกัส
  viewingPhotoId?: string
  onPlay?: () => void // ฉายรูปของสถานที่ ไม่มีเมื่อไม่มีรูป
}

// ฉากฉายรูปของธีม ส่วนกลางคุมปุ่ม แป้นพิมพ์ นาฬิกา และการโหลดรูป ฉากวาดตามเวลาอย่างเดียว
export type StageHandle = {
  draw: (time: number, slip: number) => void // เรียกทุกเฟรม เขียนลง element ตรงๆ ห้ามผ่าน React state
  // สำหรับฉากที่เลื่อนต่อเนื่อง: ตำแหน่ง (px) ที่เวลานั้น กดข้ามแล้วส่วนกลางส่ง slip ที่ลดลงจนเป็น 0 ให้ฉากวาดที่ positionAt(time) + slip
  positionAt?: (time: number) => number | undefined
}

export type StageProps = {
  slides: Slide[] // note มีเฉพาะตอนเปิดปุ่ม "โน้ต"
  timeline: Timeline
  urls: PhotoUrls // รูปที่ถอดรหัสแล้ว เป็นรูปเต็มถ้ามาแล้ว ไม่งั้นรูปย่อ ใบที่ไม่มีคือยังไม่มาหรือถูกลบ
  onNeedThumbs: (photoIds: string[]) => void // รูปย่อที่ต้องใช้เพิ่มจากใบรอบรูปปัจจุบัน ส่งชุดที่ต้องใช้ตอนนี้ทั้งหมด
  ref: Ref<StageHandle>
}

export type SlideshowStage = {
  buildTimeline: (slides: Slide[]) => Timeline
  Stage: ComponentType<StageProps>
  hasNotes?: boolean // ฉากแสดงโน้ตหลังรูปได้ ปุ่ม "โน้ต" จึงขึ้นเมื่อชุดรูปมีโน้ต
}

// ทุกธีม export ครบตามนี้จาก index.ts ของตัวเอง จะได้โหลดทั้ง 3 หน้าในครั้งเดียว
export type ThemeComponents = {
  Home: ComponentType<HomeProps>
  Year: ComponentType<YearProps>
  Place: ComponentType<PlaceProps>
  homeThumbIds: (years: YearSummary[]) => string[]
  yearThumbIds: (places: PlaceWithPhotos[], context?: YearContext) => string[]
  needsAllYears?: boolean // หน้าปีต้องใช้ข้อมูลของปีอื่นด้วย ไม่ตั้งคือส่วนกลางไม่โหลด
  placeImages: 'full' | 'thumbs' // หน้าสถานที่: รูปเต็มทุกใบ หรือรูปย่อเท่าที่ธีมขอ
  hasTimePair: boolean // หน้าแรกแสดง "เวลาซ้อน" ไหม ถ้าไม่ ส่วนกลางไม่จับคู่และไม่โหลดรูปที่สอง
  slideshow?: SlideshowStage // ไม่มีคือฉายแบบจางสลับของส่วนกลาง
  fonts: string[] // ฟอนต์ของธีม เช่น '400 16px Anuphan' ส่วนกลางสั่งโหลดเมื่อแสดงธีม จะได้อยู่ในแคชไว้ใช้ออฟไลน์
  viewOrder: (photos: ViewPhoto[], coverPhotoId?: string) => ViewPhoto[] // ลำดับเลื่อนดูในหน้าดูรูป
}

export type ThemeInfo = {
  id: ThemeId
  name: string
  preview: string
  load: () => Promise<ThemeComponents>
}

const INFO: Record<ThemeId, Omit<ThemeInfo, 'id'>> = {
  polaroid: {
    name: 'โพลารอยด์',
    preview: '/themes/polaroid.webp',
    load: () => import('../components/themes/polaroid'),
  },
  timeline: {
    name: 'ไทม์ไลน์',
    preview: '/themes/timeline.webp',
    load: () => import('../components/themes/timeline'),
  },
  film: {
    name: 'ม้วนฟิล์ม',
    preview: '/themes/film.webp',
    load: () => import('../components/themes/film'),
  },
  postcard: {
    name: 'โปสการ์ด',
    preview: '/themes/postcard.webp',
    load: () => import('../components/themes/postcard'),
  },
  scrapbook: {
    name: 'สแครปบุ๊ก',
    preview: '/themes/scrapbook.webp',
    load: () => import('../components/themes/scrapbook'),
  },
  magazine: {
    name: 'นิตยสาร',
    preview: '/themes/magazine.webp',
    load: () => import('../components/themes/magazine'),
  },
  minimal: {
    name: 'มินิมอล',
    preview: '/themes/minimal.webp',
    load: () => import('../components/themes/minimal'),
  },
  classic: {
    name: 'เล่มเดิม',
    preview: '/themes/classic.webp',
    load: () => import('../components/themes/classic'),
  },
}

// ใช้โหลดได้ทุกธีมรวมที่ซ่อนไว้ จอเล็กใช้ classic ซึ่งไม่อยู่ในรายการเลือก
export const themeInfo = (id: ThemeId): ThemeInfo => ({ id, ...INFO[id] })

// รายการให้เลือก
export const THEMES: ThemeInfo[] = THEME_IDS.map(themeInfo)

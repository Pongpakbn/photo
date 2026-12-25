// รายการธีมและสัญญาระหว่างส่วนกลางกับธีม
// ส่วนกลางโหลดข้อมูล ธีมรับเป็น props อย่างเดียว ห้ามเรียก lib/store เอง
import type { ComponentType, ReactNode } from 'react'
import type { PlaceWithPhotos, YearSummary } from './store'
import { THEME_IDS, type ThemeId } from './theme-choice'
import type { PhotoUrls } from './use-photo-urls'

export type ViewPhoto = PlaceWithPhotos['photos'][number] & { url: string }

export type HomeProps = {
  years: YearSummary[] // เรียงเก่าไปใหม่ สมุดว่างจะมีปีปัจจุบันเปล่าๆ หนึ่งปี
  isEmpty: boolean
  yearColors: Partial<Record<number, string>> // ปีที่ยังไม่มีค่าคือกำลังโหลด
  onPickYearColor: (year: number, color: string) => void
  backupPanel: ReactNode
  themePicker: ReactNode // ว่างเมื่อมีธีมเดียวหรือจอเล็ก
}

export type YearProps = {
  year: number
  color: string
  places: PlaceWithPhotos[]
  thumbUrls: PhotoUrls // ของรูปที่ yearThumbIds ขอไว้
}

export type PlaceProps = {
  place: PlaceWithPhotos
  photos: ViewPhoto[] // ตามลำดับในสมุด
  onOpenPhoto: (photoId: string) => void // เปิดหน้าดูรูปของส่วนกลาง
  isViewingPhoto: boolean // หน้าดูรูปเปิดทับอยู่ ธีมต้องหยุดฟังคีย์ลัดของตัวเอง
}

// ทุกธีม export ครบตามนี้จาก index.ts ของตัวเอง จะได้โหลดทั้ง 3 หน้าในครั้งเดียว
export type ThemeComponents = {
  Home: ComponentType<HomeProps>
  Year: ComponentType<YearProps>
  Place: ComponentType<PlaceProps>
  yearThumbIds: (places: PlaceWithPhotos[]) => string[]
  viewOrder: (photos: ViewPhoto[], coverPhotoId?: string) => ViewPhoto[] // ลำดับเลื่อนดูในหน้าดูรูป
}

export type ThemeInfo = {
  id: ThemeId
  name: string
  preview: string
  load: () => Promise<ThemeComponents>
}

const INFO: Record<ThemeId, Omit<ThemeInfo, 'id'>> = {
  classic: {
    name: 'เล่มเดิม',
    preview: '/themes/classic.webp',
    load: () => import('../components/themes/classic'),
  },
}

export const THEMES: ThemeInfo[] = THEME_IDS.map((id) => ({ id, ...INFO[id] }))

// ใช้จาก store.ts เท่านั้น
import Dexie, { type EntityTable } from 'dexie'
import { currentColor } from './cover-colors'
import type { Photo, PhotoBlob, PhotoViews, Place, YearCover } from './types'

export const db = new Dexie('year-book') as Dexie & {
  places: EntityTable<Place, 'id'>
  photos: EntityTable<Photo, 'id'>
  blobs: EntityTable<PhotoBlob, 'photoId'>
  years: EntityTable<YearCover, 'year'>
  views: EntityTable<PhotoViews, 'photoId'>
}

db.version(1).stores({
  places: 'id, year, [year+month]',
  photos: 'id, placeId',
  blobs: 'photoId',
})

db.version(2).stores({ years: 'year' })

// ย้ายสีปกชุดเดิมเป็นสีเม็ดสีใหม่ครั้งเดียว สีที่ผู้ใช้เลือกเองภายหลังจะไม่ถูกทับ
db.version(3)
  .stores({})
  .upgrade((tx) =>
    tx
      .table<Place>('places')
      .toCollection()
      .modify((place) => {
        place.color = currentColor(place.color)
      }),
  )

// เพิ่มตารางยอดเปิดรูปอย่างเดียว ไม่แตะแถวเดิม
db.version(4).stores({ views: 'photoId' })

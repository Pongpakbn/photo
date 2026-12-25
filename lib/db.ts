// ใช้จาก store.ts เท่านั้น
import Dexie, { type EntityTable } from 'dexie'
import type { Photo, PhotoBlob, Place, YearCover } from './types'

export const db = new Dexie('year-book') as Dexie & {
  places: EntityTable<Place, 'id'>
  photos: EntityTable<Photo, 'id'>
  blobs: EntityTable<PhotoBlob, 'photoId'>
  years: EntityTable<YearCover, 'year'>
}

db.version(1).stores({
  places: 'id, year, [year+month]',
  photos: 'id, placeId',
  blobs: 'photoId',
})

db.version(2).stores({ years: 'year' })

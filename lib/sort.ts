type SortablePhoto = { takenAt?: string; order?: number; createdAt: number }

// มีวันมาก่อนไม่มีวัน ถ้าไม่มีทั้งคู่เรียงตาม createdAt
function compareDates(a: { date?: string; createdAt: number }, b: { date?: string; createdAt: number }): number {
  if (a.date && b.date) return a.date.localeCompare(b.date)
  if (a.date || b.date) return a.date ? -1 : 1
  return a.createdAt - b.createdAt
}

export function sortPhotos<T extends SortablePhoto>(photos: T[]): T[] {
  const isManual = photos.some((photo) => photo.order !== undefined)
  return [...photos].sort((a, b) =>
    isManual
      ? (a.order ?? Infinity) - (b.order ?? Infinity)
      : compareDates({ date: a.takenAt, createdAt: a.createdAt }, { date: b.takenAt, createdAt: b.createdAt }),
  )
}

export function earliestTakenAt(photos: { takenAt?: string }[]): string | undefined {
  return photos.map((photo) => photo.takenAt).filter((takenAt) => takenAt !== undefined).sort()[0]
}

export function sortPlaces<T extends { createdAt: number; photos: { takenAt?: string }[] }>(places: T[]): T[] {
  return [...places].sort((a, b) =>
    compareDates(
      { date: earliestTakenAt(a.photos), createdAt: a.createdAt },
      { date: earliestTakenAt(b.photos), createdAt: b.createdAt },
    ),
  )
}

// ลากสลับ: ย้ายรูปไปตำแหน่งของอีกรูป แล้วเขียน order ให้ครบทุกรูป
export function movePhoto<T extends SortablePhoto & { id: string }>(photos: T[], fromId: string, toId: string): T[] {
  const sorted = sortPhotos(photos)
  const from = sorted.findIndex((photo) => photo.id === fromId)
  const to = sorted.findIndex((photo) => photo.id === toId)
  if (from < 0 || to < 0 || from === to) return photos

  sorted.splice(to, 0, ...sorted.splice(from, 1))
  return sorted.map((photo, order) => ({ ...photo, order }))
}

// รูปปกของสถานที่ ไม่ได้เลือกไว้ใช้รูปแรก
export function coverPhotoOf<T extends { id: string }>(place: { coverPhotoId?: string; photos: T[] }): T | undefined {
  return place.photos.find((photo) => photo.id === place.coverPhotoId) ?? place.photos[0]
}

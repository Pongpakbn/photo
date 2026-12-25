export type Place = {
  id: string
  name: string // 1 ถึง 14 ตัวอักษร
  year: number
  month: number // 1 ถึง 12
  color: string // hex จากชุดสีปก
  coverPhotoId?: string // ไม่มีให้ใช้รูปแรก
  story?: string // ไม่เกิน 500 ตัวอักษร
  createdAt: number
  updatedAt: number
}

export type Photo = {
  id: string
  placeId: string
  caption?: string // ไม่เกิน 60 ตัวอักษร
  takenAt?: string // "2026-04-12T17:40:00" เวลาท้องถิ่น ไม่มี timezone
  order?: number // มีเมื่อผู้ใช้ลากสลับเอง
  width: number
  height: number
  createdAt: number
}

export type PhotoBlob = { photoId: string; full: Blob; thumb: Blob }

// สีปกปีที่ผู้ใช้เลือกเอง ปีที่ไม่มีแถวใช้สีตั้งต้น
export type YearCover = {
  year: number
  color: string // #rrggbb
  updatedAt: number
}

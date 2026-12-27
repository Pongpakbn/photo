export type LatLng = { lat: number; lng: number }

export type Place = {
  id: string
  name: string // 1 ถึง 14 ตัวอักษร
  year: number
  month: number // 1 ถึง 12
  color: string // hex จากชุดสีปก
  coverPhotoId?: string // ไม่มีให้ใช้รูปแรก
  story?: string // ไม่เกิน 500 ตัวอักษร
  pin?: LatLng // หมุดเดียวต่อสถานที่ ผู้ใช้ใส่เอง
  createdAt: number
  updatedAt: number
}

export type Photo = {
  id: string
  placeId: string
  caption?: string // ไม่เกิน 60 ตัวอักษร
  note?: string // โน้ตหลังรูป ไม่เกิน 1,000 ตัวอักษร
  takenAt?: string // "2026-04-12T17:40:00" เวลาท้องถิ่น ไม่มี timezone
  order?: number // มีเมื่อผู้ใช้ลากสลับเอง
  location?: LatLng // พิกัดจาก EXIF ของไฟล์ต้นฉบับ
  fileHash?: string // SHA-256 ของไฟล์ต้นฉบับ ใช้กันเพิ่มรูปซ้ำ
  width: number
  height: number
  createdAt: number
}

export type PhotoBlob = { photoId: string; full: Blob; thumb: Blob }

// จำนวนครั้งที่เปิดดูรูปบนเครื่องนี้ ใช้เลือกคู่ของ "เวลาซ้อน" ไม่เข้าไฟล์สำรอง
export type PhotoViews = { photoId: string; count: number }

// สีปกปีที่ผู้ใช้เลือกเอง ปีที่ไม่มีแถวใช้สีตั้งต้น
export type YearCover = {
  year: number
  color: string // #rrggbb
  updatedAt: number
}

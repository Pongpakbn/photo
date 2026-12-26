import type { CSSProperties, ReactNode } from 'react'

type PhotoTileProps = {
  photo: { id: string; note?: string }
  url?: string // ยังไม่โหลดเป็นกรอบว่าง
  onOpen: (photoId: string) => void
  className: string
  style?: CSSProperties
  frameClassName?: string
  frameStyle?: CSSProperties
  label?: string // ชื่อปุ่มสำหรับโปรแกรมอ่านจอ ใช้เมื่อไม่มีตัวหนังสือให้เห็น
  children?: ReactNode // คำบรรยายของธีม
}

// ปุ่มรูปหนึ่งใบในหน้าสถานที่ รูปไม่ถูกตัดขอบ (CSS ของกรอบต้องใช้ object-fit: contain)
export default function PhotoTile({ photo, url, onOpen, className, style, frameClassName = 'th-frame', frameStyle, label, children }: PhotoTileProps) {
  return (
    <button type="button" className={className} style={style} data-photo-id={photo.id} onClick={() => onOpen(photo.id)}>
      <span className={frameClassName} style={frameStyle}>
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
          <img src={url} alt="" decoding="async" />
        )}
      </span>
      {label && <span className="sr-only">{label}</span>}
      {children}
      {photo.note && (
        <span className="note-fold">
          <span className="sr-only">มีโน้ตหลังรูป</span>
        </span>
      )}
    </button>
  )
}

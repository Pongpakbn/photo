import Link from 'next/link'
import SlideshowButton from '@/components/SlideshowButton'

// ปุ่มของหน้าสถานที่ที่ทุกธีมต้องมี: แก้ไข และฉายรูป
export default function PlaceActions({ placeId, onPlay, className = 'th-button' }: { placeId: string; onPlay?: () => void; className?: string }) {
  return (
    <>
      <Link href={`/add?id=${placeId}`} className={className}>
        แก้ไขเล่มนี้
      </Link>
      {onPlay && <SlideshowButton className={className} onClick={onPlay} />}
    </>
  )
}

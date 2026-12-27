import Link from 'next/link'
import Icon from '@/components/Icon'
import SlideshowButton from '@/components/SlideshowButton'

// ปุ่มของหน้าสถานที่ที่ทุกธีมต้องมี: แก้ไข และฉายรูป
export default function PlaceActions({ placeId, onPlay, className = 'th-button' }: { placeId: string; onPlay?: () => void; className?: string }) {
  return (
    <>
      <Link href={`/add?id=${placeId}`} className={`max-md:min-w-11 max-md:justify-center ${className}`}>
        <Icon name="pencil" className="h-5 w-5 flex-none md:hidden" />
        <span className="max-md:sr-only">แก้ไขเล่มนี้</span>
      </Link>
      {onPlay && <SlideshowButton className={className} onClick={onPlay} />}
    </>
  )
}

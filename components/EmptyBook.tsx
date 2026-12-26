import Link from 'next/link'
import Icon from '@/components/Icon'

// สมุดว่างที่หน้าแรก
export default function EmptyBook({ className = 'th-empty' }: { className?: string }) {
  return (
    <Link href="/add" className={className}>
      <Icon name="plus" />
      <span className="th-empty-title">ยังไม่มีรูปในสมุด</span>
      <span>เพิ่มที่แรก</span>
    </Link>
  )
}

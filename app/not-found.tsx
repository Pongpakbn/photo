import Link from "next/link";
import { BOOK_HREF } from '@/lib/routes'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-display text-[30px] leading-[1.4]">ยังไม่มีหน้านี้</h1>
      <p className="text-[17px] text-muted">ลิงก์อาจผิด หรือสถานที่นี้ถูกลบไปแล้ว</p>
      <Link href={BOOK_HREF} className="inline-flex min-h-11 items-center underline">กลับไปชั้นสมุด</Link>
    </main>
  );
}

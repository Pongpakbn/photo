import { countLetters } from '@/lib/thai-date'

type CoverProps = {
  name: string
  date: string
  color: string
  photoUrl?: string
}

// สมุดแปะรูป: ปกสีเรียบ รูปขอบขาวแปะเอียง ชื่อเขียนใต้รูป
export default function Cover({ name, date, color, photoUrl }: CoverProps) {
  const letters = countLetters(name)

  return (
    <div className="@container w-full">
      <div className="relative aspect-[3/4] w-full">
        {/* ปึกกระดาษโผล่ด้านขวาและล่าง */}
        <div aria-hidden className="absolute inset-y-[2cqw] right-[-2cqw] left-[6cqw] rounded-r-[6cqw] border border-line bg-paper" />
        <div className="absolute inset-0 rounded-[6cqw] p-[8cqw]" style={{ backgroundColor: color }}>
          <div className="flex h-full -rotate-2 flex-col gap-[2cqw] bg-white p-[4cqw] pb-[3cqw] text-center text-ink shadow-[0_2cqw_5cqw_rgba(0,0,0,.22)]">
            <div className="min-h-0 flex-1">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full opacity-25" style={{ backgroundColor: color }} />
              )}
            </div>
            <div className="font-display leading-[1.5] whitespace-nowrap" style={{ fontSize: `${Math.min(17, 92 / letters)}cqw` }}>
              {name}
            </div>
            <div className="text-[6.4cqw] leading-[1.3] text-muted">{date}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

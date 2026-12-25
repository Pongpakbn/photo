import { countLetters } from '@/lib/thai-date'

type CoverProps = {
  name: string
  date: string
  color: string
  photoUrl?: string
}

// สมุดปกผ้าลินินแปะรูป: ปกผ้ามีร่องสัน รูปขอบขาวมุกแปะเอียง ชื่อเขียนใต้รูป
export default function Cover({ name, date, color, photoUrl }: CoverProps) {
  const letters = countLetters(name)

  return (
    <div className="@container w-full">
      <div className="relative aspect-[3/4] w-full">
        {/* ปึกกระดาษงาช้างโผล่ด้านขวา */}
        <div
          aria-hidden
          className="paper absolute inset-y-[2cqw] right-[-2.5cqw] left-[6cqw] rounded-r-[6cqw] border border-line shadow-[inset_-2cqw_0_3cqw_-1cqw_var(--color-page-shade)]"
        />
        <div
          className="cloth-cover absolute inset-0 rounded-l-[2.5cqw] rounded-r-[6cqw] p-[7.5cqw] pl-[10cqw]"
          style={{ backgroundColor: color }}
        >
          <div className="photo-print flex h-full -rotate-2 flex-col gap-[2cqw] p-[4cqw] pb-[3.2cqw] text-center text-on-print">
            <div className="min-h-0 flex-1 overflow-hidden bg-desk">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full opacity-20" style={{ backgroundColor: color }} />
              )}
            </div>
            <div className="font-display leading-[1.45] whitespace-nowrap" style={{ fontSize: `${Math.min(17, 92 / letters)}cqw` }}>
              {name}
            </div>
            <div className="text-[6.2cqw] leading-[1.3] tracking-[0.03em] text-on-print-muted">{date}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

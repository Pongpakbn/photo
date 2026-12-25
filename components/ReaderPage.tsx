import { asTextColor } from '@/lib/color'
import type { Page, PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url: string }
type Photo = ReaderPhoto

const TILTS = ['-rotate-1', 'rotate-1', 'rotate-1', '-rotate-1'] as const

// รูปอัดขอบขาวแปะในสมุด ย่อให้พอดีพื้นที่โดยไม่ตัดรูป ข้อความอยู่ใต้รูปบนกระดาษใบเดียวกัน
function Print({
  item,
  tiltClass,
  isDense = false,
  className = '',
  onOpenPhoto,
}: {
  item: PagePhoto<Photo>
  tiltClass: string
  isDense?: boolean
  className?: string
  onOpenPhoto?: (photoId: string) => void
}) {
  const hasNote = Boolean(item.dayLabel || item.photo.caption)
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL
    <img
      src={item.photo.url}
      alt={item.photo.caption ?? ''}
      width={item.photo.width}
      height={item.photo.height}
      draggable={false}
      className={`block min-h-0 h-auto w-auto flex-initial object-contain ${isDense ? 'max-w-[calc(100cqw-24px)]' : 'max-w-[calc(100cqw-36px)]'}`}
    />
  )

  return (
    // วัดพื้นที่ด้วย container query กรอบขาวจำกัดความสูงรวมเพื่อไม่ให้ข้อความยาวล้นหน้า
    <figure className={`flex min-h-0 min-w-0 h-full w-full flex-1 items-center justify-center [container-type:size] ${className}`}>
      <div
        className={`flex flex-col items-center bg-white shadow-[0_6px_18px_-6px_rgba(0,0,0,.35),0_1px_3px_rgba(0,0,0,.18)] ${
          isDense ? 'max-h-[calc(100cqh-8px)] max-w-[calc(100cqw-8px)] p-1.5 md:p-2' : 'max-h-[calc(100cqh-16px)] max-w-[calc(100cqw-16px)] p-2.5'
        } ${tiltClass}`}
      >
        {onOpenPhoto ? (
          <button
            type="button"
            onClick={() => onOpenPhoto(item.photo.id)}
            aria-label={item.photo.caption ? `ดูรูปขนาดเต็ม: ${item.photo.caption}` : 'ดูรูปขนาดเต็ม'}
            className="flex min-h-0 flex-initial cursor-zoom-in justify-center focus-visible:outline-ink"
          >
            {image}
          </button>
        ) : (
          image
        )}
        {hasNote && (
          // w-0 + min-w-full: ข้อความยาวตัดบรรทัดตามความกว้างกรอบ ไม่ดันกระดาษให้กว้างออก
          <figcaption
            className={`w-0 min-w-full shrink-0 text-center text-muted ${
              isDense ? 'pt-1.5 text-[13px] leading-[1.4] md:text-[14px]' : 'pt-2 text-[15px] leading-[1.5]'
            }`}
          >
            {item.dayLabel && <span className="mr-2 font-semibold">{item.dayLabel}</span>}
            {item.photo.caption}
          </figcaption>
        )}
      </div>
    </figure>
  )
}

function PrintPage({ items, onOpenPhoto }: { items: PagePhoto<Photo>[]; onOpenPhoto?: (photoId: string) => void }) {
  const count = items.length
  const isDense = count >= 3
  const bothPortrait = count === 2 && items.every((item) => item.photo.height > item.photo.width)

  // 1 รูปเต็มพื้นที่, 2 รูปแนวตั้งวางคู่แนวนอน/แนวนอนวางซ้อนบนล่าง, 3 รูปวาง 2+1, 4 รูปวาง 2×2
  const layoutClass =
    count === 1
      ? 'flex h-full flex-col p-4 md:p-8'
      : count === 2
        ? bothPortrait
          ? 'grid h-full grid-cols-2 gap-3 p-4 md:gap-5 md:p-8'
          : 'grid h-full grid-cols-1 grid-rows-2 gap-3 p-4 md:gap-4 md:p-8'
        : 'grid h-full grid-cols-2 grid-rows-2 gap-2.5 p-3 md:gap-4 md:p-6'

  return (
    <div className={layoutClass}>
      {items.map((item, index) => (
        <Print
          key={item.photo.id}
          item={item}
          tiltClass={TILTS[index % TILTS.length]}
          isDense={isDense}
          className={count === 3 && index === 2 ? 'col-span-2' : ''}
          onOpenPhoto={onOpenPhoto}
        />
      ))}
    </div>
  )
}

function IntroPage({ place, item, onOpenPhoto }: { place: PlaceWithPhotos; item?: PagePhoto<Photo>; onOpenPhoto?: (photoId: string) => void }) {
  return (
    <div className="@container flex h-full flex-col items-center gap-4 overflow-y-auto p-4 text-center md:p-8">
      <div className="flex flex-col items-center gap-2 pt-4">
        <h1
          className="font-display leading-[1.35] whitespace-nowrap"
          style={{ color: asTextColor(place.color), fontSize: `min(64px, ${150 / countLetters(place.name)}cqw)` }}
        >
          {place.name}
        </h1>
        {place.story && <p className="max-w-[400px] text-[18px] leading-[1.8]">{place.story}</p>}
      </div>
      {item && (
        <div className="flex min-h-[220px] w-full flex-1">
          <Print item={item} tiltClass="rotate-1" onOpenPhoto={onOpenPhoto} />
        </div>
      )}
    </div>
  )
}

export default function ReaderPage({ page, place, onOpenPhoto }: { page: Page<Photo>; place: PlaceWithPhotos; onOpenPhoto?: (photoId: string) => void }) {
  switch (page.kind) {
    case 'cover':
      return page.photo ? <PrintPage items={[page.photo]} onOpenPhoto={onOpenPhoto} /> : null
    case 'intro':
      return <IntroPage place={place} item={page.photo} onOpenPhoto={onOpenPhoto} />
    case 'photos':
      return <PrintPage items={page.photos} onOpenPhoto={onOpenPhoto} />
  }
}

import { asTextColor } from '@/lib/color'
import type { Page, PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url: string }
type Photo = ReaderPhoto

// รูปอัดขอบขาวแปะในสมุด ย่อให้พอดีพื้นที่โดยไม่ตัดรูป ข้อความอยู่ใต้รูปบนกระดาษใบเดียวกัน
function Print({ item, tilt, onOpenPhoto }: { item: PagePhoto<Photo>; tilt: 'left' | 'right'; onOpenPhoto?: (photoId: string) => void }) {
  const hasNote = Boolean(item.dayLabel || item.photo.caption)
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL
    <img
      src={item.photo.url}
      alt={item.photo.caption ?? ''}
      width={item.photo.width}
      height={item.photo.height}
      draggable={false}
      className="block min-h-0 h-auto w-auto max-w-[calc(100cqw-36px)] flex-initial object-contain"
    />
  )

  return (
    // วัดพื้นที่ด้วย container query กรอบขาวจำกัดความสูงรวมเพื่อไม่ให้ข้อความยาวล้นหน้า
    <figure className="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
      <div
        className={`flex max-h-[calc(100cqh-16px)] max-w-[calc(100cqw-16px)] flex-col items-center bg-white p-2.5 shadow-[0_6px_18px_-6px_rgba(0,0,0,.35),0_1px_3px_rgba(0,0,0,.18)] ${tilt === 'left' ? '-rotate-1' : 'rotate-1'}`}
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
          <figcaption className="w-0 min-w-full shrink-0 pt-2 text-center text-[15px] leading-[1.5] text-muted">
            {item.dayLabel && <span className="mr-3 font-semibold">{item.dayLabel}</span>}
            {item.photo.caption}
          </figcaption>
        )}
      </div>
    </figure>
  )
}

function PrintPage({ items, onOpenPhoto }: { items: PagePhoto<Photo>[]; onOpenPhoto?: (photoId: string) => void }) {
  return (
    <div className="flex h-full flex-col gap-4 p-4 md:p-8">
      {items.map((item, index) => (
        <Print key={item.photo.id} item={item} tilt={index % 2 === 0 ? 'left' : 'right'} onOpenPhoto={onOpenPhoto} />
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
          <Print item={item} tilt="right" onOpenPhoto={onOpenPhoto} />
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
    case 'full':
    case 'single':
      return <PrintPage items={[page.photo]} onOpenPhoto={onOpenPhoto} />
    case 'pair':
      return <PrintPage items={page.photos} onOpenPhoto={onOpenPhoto} />
  }
}

import { asTextColor } from '@/lib/color'
import type { Page, PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url: string }
type Photo = ReaderPhoto

// รูปอัดขอบขาวแปะในสมุด ย่อให้พอดีพื้นที่โดยไม่ตัดรูป ข้อความอยู่ใต้รูปบนกระดาษใบเดียวกัน
function Print({ item, tilt }: { item: PagePhoto<Photo>; tilt: 'left' | 'right' }) {
  const hasNote = Boolean(item.dayLabel || item.photo.caption)

  return (
    // วัดพื้นที่ด้วย container query รูปจะได้รู้ว่าสูงได้เท่าไร
    <figure className="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
      <div className={`bg-white p-2.5 shadow-[0_6px_18px_-6px_rgba(0,0,0,.35),0_1px_3px_rgba(0,0,0,.18)] ${tilt === 'left' ? '-rotate-1' : 'rotate-1'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL */}
        <img
          src={item.photo.url}
          alt={item.photo.caption ?? ''}
          draggable={false}
          className={`block max-w-[calc(100cqw-32px)] ${hasNote ? 'max-h-[calc(100cqh-76px)]' : 'max-h-[calc(100cqh-32px)]'}`}
        />
        {hasNote && (
          // w-0 + min-w-full: ข้อความยาวต้องตัดบรรทัดตามความกว้างรูป ไม่ดันกระดาษให้กว้างออก
          <figcaption className="w-0 min-w-full pt-2 text-center text-[15px] leading-[1.6] text-muted">
            {item.dayLabel && <span className="mr-3 font-semibold">{item.dayLabel}</span>}
            {item.photo.caption}
          </figcaption>
        )}
      </div>
    </figure>
  )
}

function PrintPage({ items }: { items: PagePhoto<Photo>[] }) {
  return (
    <div className="flex h-full flex-col gap-4 p-4 md:p-8">
      {items.map((item, index) => (
        <Print key={item.photo.id} item={item} tilt={index % 2 === 0 ? 'left' : 'right'} />
      ))}
    </div>
  )
}

function IntroPage({ place, item }: { place: PlaceWithPhotos; item?: PagePhoto<Photo> }) {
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
          <Print item={item} tilt="right" />
        </div>
      )}
    </div>
  )
}

export default function ReaderPage({ page, place }: { page: Page<Photo>; place: PlaceWithPhotos }) {
  switch (page.kind) {
    case 'cover':
      return page.photo ? <PrintPage items={[page.photo]} /> : null
    case 'intro':
      return <IntroPage place={place} item={page.photo} />
    case 'full':
    case 'single':
      return <PrintPage items={[page.photo]} />
    case 'pair':
      return <PrintPage items={page.photos} />
  }
}

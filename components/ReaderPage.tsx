import Link from 'next/link'
import { asTextColor } from '@/lib/color'
import type { Page, PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters, coverDate, MONTH_NAMES } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url: string }
type Photo = ReaderPhoto

const TILTS = ['-rotate-1', 'rotate-1', 'rotate-1', '-rotate-1'] as const

function pageNum(value: number): string {
  return String(value).padStart(2, '0')
}

// รูปอัดขอบขาวมุกลอยบนกระดาษงาช้าง ย่อให้พอดีพื้นที่โดยไม่ตัดรูป ชี้แล้วตั้งตรงและยกตัวเบาๆ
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
      className={`block min-h-0 h-auto w-auto flex-initial object-contain ${isDense ? 'max-w-[calc(100cqw-20px)]' : 'max-w-[calc(100cqw-32px)]'}`}
    />
  )

  return (
    // วัดพื้นที่ด้วย container query กรอบขาวจำกัดความสูงรวมเพื่อไม่ให้ข้อความยาวล้นหน้า
    <figure className={`flex min-h-0 min-w-0 h-full w-full flex-1 items-center justify-center [container-type:size] ${className}`}>
      <div
        className={`photo-print photo-print-hover flex flex-col items-center ${
          isDense ? 'max-h-[calc(100cqh-6px)] max-w-[calc(100cqw-6px)] p-1.5 md:p-2' : 'max-h-[calc(100cqh-14px)] max-w-[calc(100cqw-14px)] p-2.5'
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
            {item.dayLabel && <span className="mr-2 font-semibold text-ink/75">{item.dayLabel}</span>}
            {item.photo.caption}
          </figcaption>
        )}
      </div>
    </figure>
  )
}

function PrintPage({
  items,
  place,
  pageNumber,
  isLeftPage,
  showFolio = true,
  onOpenPhoto,
}: {
  items: PagePhoto<Photo>[]
  place: PlaceWithPhotos
  pageNumber: number
  isLeftPage: boolean
  showFolio?: boolean
  onOpenPhoto?: (photoId: string) => void
}) {
  const count = items.length
  const isDense = count >= 3
  const bothPortrait = count === 2 && items.every((item) => item.photo.height > item.photo.width)

  // 1 รูปเต็มพื้นที่, 2 รูปแนวตั้งวางคู่แนวนอน/แนวนอนวางซ้อนบนล่าง, 3 รูปวาง 2+1, 4 รูปวาง 2×2
  const layoutClass =
    count === 1
      ? 'flex flex-1 flex-col p-4 md:p-7'
      : count === 2
        ? bothPortrait
          ? 'grid flex-1 grid-cols-2 gap-3 p-4 md:gap-4 md:p-6'
          : 'grid flex-1 grid-cols-1 grid-rows-2 gap-3 p-4 md:gap-4 md:p-6'
        : 'grid flex-1 grid-cols-2 grid-rows-2 gap-2 px-2.5 py-2 md:gap-3 md:px-4 md:py-2'

  return (
    <div className="flex h-full flex-col">
      {showFolio && (
        <div
          aria-hidden
          className={`flex items-center px-5 pt-3.5 text-[11px] tracking-[0.16em] text-muted/70 md:px-6 ${
            isLeftPage ? 'justify-start' : 'justify-end'
          }`}
        >
          <span>{isLeftPage ? `${MONTH_NAMES[place.month - 1]} ${place.year}` : place.name}</span>
        </div>
      )}

      <div className={`min-h-0 ${layoutClass}`}>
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

      {showFolio && (
        <div aria-hidden className="pb-2.5 text-center text-[11px] tracking-[0.18em] text-muted/65 tabular-nums md:pb-3">
          {pageNum(pageNumber)}
        </div>
      )}
    </div>
  )
}

function IntroPage({ place, item, onOpenPhoto }: { place: PlaceWithPhotos; item?: PagePhoto<Photo>; onOpenPhoto?: (photoId: string) => void }) {
  const accent = asTextColor(place.color)
  const dateRange = coverDate(place.photos.map((photo) => photo.takenAt), place.year, place.month)

  return (
    <div className="@container flex h-full flex-col items-center gap-4 overflow-y-auto px-5 py-6 text-center md:px-8 md:py-8">
      <div className="flex flex-col items-center gap-2.5 pt-2">
        <p className="text-[12px] font-medium tracking-[0.18em] text-muted">
          {dateRange} · {place.photos.length} ภาพ
        </p>
        <h1
          className="font-display leading-[1.3] whitespace-nowrap"
          style={{ color: accent, fontSize: `min(62px, ${148 / countLetters(place.name)}cqw)` }}
        >
          {place.name}
        </h1>
        <span aria-hidden className="my-1 h-px w-10 opacity-40" style={{ backgroundColor: accent }} />
        {place.story && <p className="max-w-[380px] text-[17px] leading-[1.85] text-ink/90">{place.story}</p>}
      </div>
      {item && (
        <div className="flex min-h-[210px] w-full flex-1 pt-1">
          <Print item={item} tiltClass="rotate-1" onOpenPhoto={onOpenPhoto} />
        </div>
      )}
    </div>
  )
}

// หน้าปิดเล่มแบบเรียบหรู แสดงแทนหน้าขวาที่ว่างเมื่อจำนวนหน้าของเล่มเป็นเลขคี่
export function ColophonPage({ place }: { place: PlaceWithPhotos }) {
  const accent = asTextColor(place.color)
  const dateRange = coverDate(place.photos.map((photo) => photo.takenAt), place.year, place.month)

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div aria-hidden className="flex items-center gap-3 opacity-45" style={{ color: accent }}>
        <span className="h-px w-8 bg-current" />
        <span className="h-1.5 w-1.5 rotate-45 bg-current" />
        <span className="h-px w-8 bg-current" />
      </div>
      <p className="text-[12px] font-medium tracking-[0.22em] text-muted">จบบันทึก</p>
      <p className="font-display text-[30px] leading-[1.35]" style={{ color: accent }}>
        {place.name}
      </p>
      <p className="text-[15px] text-muted">
        {dateRange} · {place.photos.length} ภาพ
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
        <Link href={`/${place.year}?m=${place.month}`} className="turn-button text-[15px]">
          กลับไป{MONTH_NAMES[place.month - 1]}
        </Link>
        <Link href={`/add?id=${place.id}`} className="text-link px-2 text-[15px]">
          แก้ไขเล่มนี้
        </Link>
      </div>
    </div>
  )
}

export default function ReaderPage({
  page,
  place,
  pageNumber,
  isLeftPage,
  onOpenPhoto,
}: {
  page: Page<Photo>
  place: PlaceWithPhotos
  pageNumber: number
  isLeftPage: boolean
  onOpenPhoto?: (photoId: string) => void
}) {
  switch (page.kind) {
    case 'cover':
      return page.photo ? (
        <PrintPage items={[page.photo]} place={place} pageNumber={pageNumber} isLeftPage={isLeftPage} showFolio={false} onOpenPhoto={onOpenPhoto} />
      ) : null
    case 'intro':
      return <IntroPage place={place} item={page.photo} onOpenPhoto={onOpenPhoto} />
    case 'photos':
      return <PrintPage items={page.photos} place={place} pageNumber={pageNumber} isLeftPage={isLeftPage} onOpenPhoto={onOpenPhoto} />
  }
}

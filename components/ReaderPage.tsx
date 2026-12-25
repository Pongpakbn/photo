import Link from 'next/link'
import { asTextColor } from '@/lib/color'
import type { Page, PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters, coverDate, MONTH_NAMES } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url: string }
type Photo = ReaderPhoto

function pageNum(value: number): string {
  return String(value).padStart(2, '0')
}

// ภาพพิมพ์แบบ Fine-Art Photobook: ตั้งตรง ไร้กรอบขาวหนาและเงาเข้ม ให้ตัวรูปถ่ายเป็นพระเอกเต็มตา
function Print({
  item,
  isDense = false,
  className = '',
  onOpenPhoto,
}: {
  item: PagePhoto<Photo>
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
      className="fine-plate block max-h-full max-w-full h-auto w-auto object-contain"
    />
  )

  return (
    <figure className={`flex h-full min-h-0 min-w-0 w-full flex-col items-center justify-center ${className}`}>
      {onOpenPhoto ? (
        <button
          type="button"
          onClick={() => onOpenPhoto(item.photo.id)}
          aria-label={item.photo.caption ? `ดูรูปขนาดเต็ม: ${item.photo.caption}` : 'ดูรูปขนาดเต็ม'}
          className="fine-plate-hover flex min-h-0 max-h-full max-w-full flex-initial cursor-zoom-in items-center justify-center focus-visible:outline-ink"
        >
          {image}
        </button>
      ) : (
        <div className="flex min-h-0 max-h-full max-w-full flex-initial items-center justify-center">{image}</div>
      )}
      {hasNote && (
        <figcaption
          className={`shrink-0 max-w-full text-center text-muted/80 ${
            isDense ? 'pt-1.5 text-[12px] leading-[1.4] md:text-[13px]' : 'pt-2.5 text-[13px] leading-[1.5] md:text-[14px]'
          }`}
        >
          {item.dayLabel && <span className="mr-2 font-medium text-ink/70">{item.dayLabel}</span>}
          {item.photo.caption}
        </figcaption>
      )}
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

  // จัดระยะขอบแบบแกลเลอรีหนังสือภาพ ให้พื้นที่รูปกว้างเต็มตามากที่สุด
  const layoutClass =
    count === 1
      ? showFolio
        ? 'flex flex-1 flex-col px-5 py-3 md:px-8 md:py-4'
        : 'flex flex-1 flex-col p-4 md:p-7'
      : count === 2
        ? bothPortrait
          ? 'grid flex-1 grid-cols-2 gap-4 px-5 py-3 md:gap-5 md:px-7 md:py-4'
          : 'grid flex-1 grid-cols-1 grid-rows-2 gap-4 px-5 py-3 md:gap-5 md:px-7 md:py-4'
        : 'grid flex-1 grid-cols-2 grid-rows-2 gap-3 px-4 py-2 md:gap-4 md:px-6 md:py-2'

  return (
    <div className="flex h-full flex-col">
      {showFolio && (
        <div
          aria-hidden
          className={`flex items-center px-5 pt-3 text-[11px] tracking-[0.16em] text-muted/50 md:px-6 ${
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
            isDense={isDense}
            className={count === 3 && index === 2 ? 'col-span-2' : ''}
            onOpenPhoto={onOpenPhoto}
          />
        ))}
      </div>

      {showFolio && (
        <div aria-hidden className="pb-2.5 text-center text-[11px] tracking-[0.18em] text-muted/50 tabular-nums">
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
    <div className="@container flex h-full flex-col items-center gap-4 overflow-y-auto px-5 py-5 text-center md:px-8 md:py-7">
      <div className="flex flex-col items-center gap-2 pt-1">
        <p className="text-[11px] font-medium tracking-[0.2em] text-muted/75">
          {dateRange} · {place.photos.length} ภาพ
        </p>
        {/* ใช้สีหมึกเข้มสุขุมแทนสีสดจัด เพื่อไม่ให้แย่งซีนรูปปกฝั่งซ้าย */}
        <h1
          className="font-display leading-[1.25] whitespace-nowrap text-ink"
          style={{ fontSize: `min(54px, ${135 / countLetters(place.name)}cqw)` }}
        >
          {place.name}
        </h1>
        <span aria-hidden className="my-0.5 h-[2px] w-8 opacity-75" style={{ backgroundColor: accent }} />
        {place.story && <p className="max-w-[380px] text-[16px] leading-[1.8] text-ink/80">{place.story}</p>}
      </div>
      {item && (
        <div className="flex min-h-[220px] w-full flex-1 pt-1">
          <Print item={item} onOpenPhoto={onOpenPhoto} />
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
    <div className="flex h-full flex-col items-center justify-center gap-3.5 p-8 text-center">
      <div aria-hidden className="flex items-center gap-3 opacity-55" style={{ color: accent }}>
        <span className="h-px w-8 bg-current" />
        <span className="h-1.5 w-1.5 rotate-45 bg-current" />
        <span className="h-px w-8 bg-current" />
      </div>
      <p className="text-[11px] font-medium tracking-[0.24em] text-muted/75">จบบันทึก</p>
      <p className="font-display text-[28px] leading-[1.3] text-ink">{place.name}</p>
      <p className="text-[14px] text-muted">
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

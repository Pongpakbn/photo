import Link from 'next/link'
import { asTextColor } from '@/lib/color'
import { MAX_PHOTOS_PER_PAGE, type Page, type PagePhoto } from '@/lib/layout-pages'
import type { PlaceWithPhotos } from '@/lib/store'
import { countLetters, coverDate, MONTH_NAMES } from '@/lib/thai-date'

export type ReaderPhoto = PlaceWithPhotos['photos'][number] & { url?: string }
type Photo = ReaderPhoto

function pageNum(value: number): string {
  return String(value).padStart(2, '0')
}

// รอยเชื่อมแถบสันแฟ้มพลาสติกใส (มีรูเจาะบางๆ 3 รูข้างสันเหมือนแผ่นซองใสจริง)
function BindingStrip({ isLeftPage }: { isLeftPage: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-y-4 hidden w-4 flex-col items-center justify-evenly md:flex ${
        isLeftPage ? 'sleeve-seam-left right-1.5' : 'sleeve-seam-right left-1.5'
      }`}
    >
      {[0, 1, 2].map((hole) => (
        <span
          key={hole}
          className="h-2.5 w-2.5 rounded-full border border-ink/12 bg-desk/75 shadow-[inset_0_1px_1px_rgba(30,24,16,0.18)]"
        />
      ))}
    </div>
  )
}

// ช่องซองใสสอดรูป 3 ชั้น: แผ่นหลังฝ้า -> ตัวรูปถ่าย -> แผ่นฟิล์มใสหน้ารูปพร้อมขอบปากซอง
// เวลา hover รูปจะเลื่อนขึ้นพ้นขอบปากซองด้านบนเหมือนกำลังหยิบออกจากซอง
function SleevePocket({
  item,
  isDense = false,
  onOpenPhoto,
}: {
  item: PagePhoto<Photo>
  isDense?: boolean
  onOpenPhoto?: (photoId: string) => void
}) {
  const hasNote = Boolean(item.dayLabel || item.photo.caption)
  const pocketContent = (
    <div className="relative flex h-full w-full items-center justify-center overflow-visible p-2 md:p-2.5">
      {/* ชั้น 1: แผ่นหลังซองพลาสติกใสแบบฝ้าโปร่ง */}
      <span aria-hidden className="sleeve-pocket-back pointer-events-none absolute inset-0 rounded-[4px]" />

      {/* ชั้น 2: ตัวรูปถ่าย (เลื่อนขึ้นพ้นขอบซองด้านบนได้ตอน hover เพราะ container เป็น overflow-visible) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- สเปกให้ใช้ <img> เพราะรูปจริงเป็น blob: URL */}
      <img
        src={item.photo.url}
        alt={item.photo.caption ?? ''}
        width={item.photo.width}
        height={item.photo.height}
        draggable={false}
        className="sleeve-photo relative z-10 block max-h-full max-w-full h-auto w-auto object-contain"
      />

      {/* มุมพับของรูปที่มีโน้ต วางบนกล่องที่ขนาดเท่ารูปจริง และเลื่อนไปพร้อมรูป */}
      {item.photo.note && (
        <span aria-hidden className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center [container-type:size] md:inset-2.5">
          <span
            className="sleeve-mark relative block shrink-0"
            style={{
              width: `min(100cqw, ${(item.photo.width / item.photo.height) * 100}cqh, ${item.photo.width}px)`,
              aspectRatio: `${item.photo.width} / ${item.photo.height}`,
            }}
          >
            <span className="note-fold" />
          </span>
        </span>
      )}

      {/* ชั้น 3: แผ่นฟิล์มพลาสติกใสด้านหน้าพร้อมขอบปากซอง (ตรึงอยู่กับที่ ขณะที่รูปเลื่อนขึ้นทะลุปากซอง) */}
      <span aria-hidden className="sleeve-front-film pointer-events-none absolute inset-0 z-20 rounded-[4px]" />
    </div>
  )

  return (
    <figure className="flex h-full min-h-0 min-w-0 w-full flex-col overflow-visible">
      {onOpenPhoto ? (
        <button
          type="button"
          data-photo-id={item.photo.id}
          onClick={() => onOpenPhoto(item.photo.id)}
          aria-label={`${item.photo.caption ? `หยิบดูรูปขนาดเต็ม: ${item.photo.caption}` : 'หยิบดูรูปขนาดเต็ม'}${item.photo.note ? ' มีโน้ตหลังรูป' : ''}`}
          className="sleeve-card flex min-h-0 w-full flex-1 cursor-pointer overflow-visible focus-visible:outline-ink"
        >
          {pocketContent}
        </button>
      ) : (
        <div className="flex min-h-0 w-full flex-1 overflow-visible">{pocketContent}</div>
      )}
      {hasNote && (
        // ช่องกระดาษโน้ตใต้ซองใสแบบสมุด MUJI
        <figcaption
          className={`shrink-0 truncate text-center text-muted/80 ${
            isDense ? 'pt-1.5 text-[12px] leading-[1.35] md:text-[13px]' : 'pt-2 text-[13px] leading-[1.45] md:text-[14px]'
          }`}
          title={item.photo.caption}
        >
          {item.dayLabel && <span className="mr-1.5 font-medium text-ink/70">{item.dayLabel}</span>}
          {item.photo.caption}
        </figcaption>
      )}
    </figure>
  )
}

// ช่องซองใสที่ยังว่างบนแผ่น 4 ช่อง
function EmptyPocket({ slotNumber }: { slotNumber: number }) {
  return (
    <div aria-hidden className="flex h-full min-h-0 w-full flex-col">
      <div className="sleeve-pocket-empty relative flex flex-1 items-center justify-center overflow-hidden rounded-[4px]">
        <span className="sleeve-front-film pointer-events-none absolute inset-0 opacity-45" />
        <span className="text-[11px] tracking-[0.2em] text-muted/35 tabular-nums">{pageNum(slotNumber)}</span>
      </div>
    </div>
  )
}

// แผ่นซองใส 4 ช่อง (2×2) สำหรับหน้าเนื้อหา และซองใหญ่ 1 ช่องสำหรับหน้าปก
function SleeveSheet({
  items,
  place,
  pageNumber,
  isLeftPage,
  isHeroCover = false,
  onOpenPhoto,
}: {
  items: PagePhoto<Photo>[]
  place: PlaceWithPhotos
  pageNumber: number
  isLeftPage: boolean
  isHeroCover?: boolean
  onOpenPhoto?: (photoId: string) => void
}) {
  const spinePad = isLeftPage ? 'md:pr-8 md:pl-5' : 'md:pl-8 md:pr-5'

  if (isHeroCover) {
    return (
      <div className={`relative flex h-full flex-col px-4 py-6 md:py-7 ${spinePad}`}>
        <BindingStrip isLeftPage={isLeftPage} />
        <div className="min-h-0 flex-1 overflow-visible">
          {items[0] && <SleevePocket item={items[0]} onOpenPhoto={onOpenPhoto} />}
        </div>
      </div>
    )
  }

  const emptyCount = Math.max(0, MAX_PHOTOS_PER_PAGE - items.length)

  return (
    <div className={`relative flex h-full flex-col px-3.5 md:px-0 ${spinePad}`}>
      <BindingStrip isLeftPage={isLeftPage} />

      <div
        aria-hidden
        className={`flex items-center pt-3 pb-2 text-[11px] tracking-[0.16em] text-muted/55 ${
          isLeftPage ? 'justify-start' : 'justify-end'
        }`}
      >
        <span>{isLeftPage ? `${MONTH_NAMES[place.month - 1]} ${place.year}` : place.name}</span>
      </div>

      {/* แผ่นซองใส 2×2 (4 ช่องต่อหน้า) เผื่อช่องว่างด้านบนให้รูปเลื่อนโผล่พ้นปากซองได้ไม่โดนตัด */}
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 pt-1 pb-1 md:gap-3.5">
        {items.map((item) => (
          <SleevePocket key={item.photo.id} item={item} isDense onOpenPhoto={onOpenPhoto} />
        ))}
        {Array.from({ length: emptyCount }, (_, index) => (
          <EmptyPocket key={`empty-${index}`} slotNumber={items.length + index + 1} />
        ))}
      </div>

      <div aria-hidden className="pb-2.5 text-center text-[11px] tracking-[0.18em] text-muted/50 tabular-nums">
        {pageNum(pageNumber)}
      </div>
    </div>
  )
}

function IntroPage({
  place,
  item,
  isLeftPage,
  onOpenPhoto,
}: {
  place: PlaceWithPhotos
  item?: PagePhoto<Photo>
  isLeftPage: boolean
  onOpenPhoto?: (photoId: string) => void
}) {
  const accent = asTextColor(place.color)
  const dateRange = coverDate(place.photos.map((photo) => photo.takenAt), place.year, place.month)
  const spinePad = isLeftPage ? 'md:pr-8 md:pl-6' : 'md:pl-8 md:pr-6'

  return (
    <div className={`@container relative flex h-full flex-col items-center gap-3 overflow-hidden px-5 py-5 text-center md:py-6 ${spinePad}`}>
      <BindingStrip isLeftPage={isLeftPage} />

      {/* การ์ดชื่อเรื่องและบันทึกสั้นๆ เหมือนการ์ดกระดาษที่สอดคู่กับรูปแรก */}
      <div className="flex shrink-0 flex-col items-center gap-1.5 pt-1">
        <p className="text-[11px] font-medium tracking-[0.2em] text-muted/75">
          {dateRange} · {place.photos.length} ภาพ
        </p>
        <h1
          className="font-display leading-[1.25] whitespace-nowrap text-ink"
          style={{ fontSize: `min(50px, ${130 / countLetters(place.name)}cqw)` }}
        >
          {place.name}
        </h1>
        <span aria-hidden className="my-0.5 h-[2px] w-8 opacity-75" style={{ backgroundColor: accent }} />
        {place.story && <p className="line-clamp-4 max-w-[380px] text-[15px] leading-[1.75] text-ink/80 md:text-[16px]">{place.story}</p>}
      </div>

      {item && (
        <div className="min-h-0 w-full flex-1 pt-1">
          <SleevePocket item={item} onOpenPhoto={onOpenPhoto} />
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
    <div className="relative flex h-full flex-col items-center justify-center gap-3.5 p-8 text-center md:pl-10">
      <BindingStrip isLeftPage={false} />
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
        <SleeveSheet items={[page.photo]} place={place} pageNumber={pageNumber} isLeftPage={isLeftPage} isHeroCover onOpenPhoto={onOpenPhoto} />
      ) : null
    case 'intro':
      return <IntroPage place={place} item={page.photo} isLeftPage={isLeftPage} onOpenPhoto={onOpenPhoto} />
    case 'photos':
      return <SleeveSheet items={page.photos} place={place} pageNumber={pageNumber} isLeftPage={isLeftPage} onOpenPhoto={onOpenPhoto} />
  }
}

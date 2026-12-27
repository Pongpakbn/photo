import { useRef, useState } from 'react'
import PhotoBack from '@/components/PhotoBack'
import PhotoDetail from '@/components/PhotoDetail'
import PhotoGrid from '@/components/PhotoGrid'
import type { DraftPhoto, Duplicates } from '@/lib/use-draft-photos'
import { useFullPhotoUrl } from '@/lib/use-photo-urls'

const SIDE = 'min-h-11 rounded-button border border-line px-3 font-ui text-[15px] aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary'

type PlacePhotosProps = {
  photos: DraftPhoto[] // เรียงแล้ว
  coverId?: string
  name: string
  color: string
  dateLabel: string
  isNew: boolean // สถานที่ใหม่ ช่องอื่นเติมจากรูปได้
  progress: { done: number; total: number }
  skipped: string[]
  duplicates: Duplicates
  onAddFiles: (files: FileList | null) => void
  onChange: (id: string, changes: Partial<DraftPhoto>) => void
  onChangeNote: (id: string, note: string) => void
  onMove: (fromId: string, toId: string) => void
  onUseAsCover: (id: string) => void
  onRemove: (id: string) => void
  onSortByDate: () => void
}

// คอลัมน์รูปของหน้าเพิ่มและแก้ไข: รูปใหญ่ (หน้าหรือหลังรูป) แถวรูปย่อ และช่องของรูปที่เลือก
export default function PlacePhotos(props: PlacePhotosProps) {
  const { photos, coverId, name, color, dateLabel, isNew, progress, skipped, duplicates } = props
  const [selectedId, setSelectedId] = useState<string>()
  const [isBack, setIsBack] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const selectedIndex = photos.findIndex((photo) => photo.id === selectedId)
  const selected = photos[selectedIndex]
  const shown = selected ?? photos.find((photo) => photo.id === coverId)
  const fullUrl = useFullPhotoUrl(shown?.id, shown?.blobs?.full)
  const url = fullUrl ?? shown?.url // ระหว่างรอรูปเต็มใช้รูปย่อไปก่อน

  function select(id: string) {
    setSelectedId(id)
    setIsBack(false)
  }

  function showBack() {
    if (!shown) return
    setSelectedId(shown.id) // ยึดใบนี้ไว้ รูปที่ยังทยอยเข้ามาจะได้ไม่สลับใบกลางการพิมพ์
    setIsBack(true)
  }

  function removeSelected() {
    if (!selected) return
    props.onRemove(selected.id)
    setSelectedId(undefined)
    setIsBack(false)
    fileInput.current?.focus()
  }

  return (
    <section aria-label="รูป" className="flex min-w-0 flex-col gap-3 lg:w-[55%]">
      <div className="photo-print px-3 pt-3">
        <div className="h-[min(52dvh,480px)] bg-stage-edge">
          {!shown ? (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-field p-6 text-center text-on-print-muted hover:border-ink"
            >
              <span className="font-medium">เพิ่มรูป หรือลากรูปมาวางตรงนี้</span>
              {isNew && <span className="text-[15px]">แอปจะเติมชื่อเมือง เดือน และตำแหน่งจากรูปให้</span>}
            </button>
          ) : isBack ? (
            <PhotoBack placeName={name.trim()} takenAt={shown.takenAt} text={shown.note ?? ''} onChange={(note) => props.onChangeNote(shown.id, note)} />
          ) : (
            url && (
              // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
              <img src={url} alt="" className="h-full w-full object-contain" />
            )
          )}
        </div>
        <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-1 py-1.5">
          <span aria-hidden className="h-3.5 w-3.5 flex-none rounded-full" style={{ backgroundColor: color }} />
          <span aria-hidden className="min-w-[8ch] flex-1 text-[20px] leading-[1.4] font-semibold wrap-anywhere">{name || 'ชื่อที่'}</span>
          <span aria-hidden className="flex-none text-[15px] text-on-print-muted">{dateLabel}</span>
          {shown && (
            <div role="group" aria-label="ด้านของรูป" className="flex flex-none gap-1">
              <button type="button" aria-pressed={!isBack} onClick={() => setIsBack(false)} className={SIDE}>หน้ารูป</button>
              <button type="button" aria-pressed={isBack} onClick={showBack} className={SIDE}>หลังรูป</button>
            </div>
          )}
        </div>
      </div>

      <PhotoGrid photos={photos} selectedId={selectedId} coverId={coverId} onSelect={select} onMove={props.onMove}>
        <label className="flex h-[84px] w-[108px] cursor-pointer items-center justify-center rounded-button border-2 border-dashed border-field font-ui font-medium hover:border-ink focus-within:outline-3 focus-within:outline-ink">
          เพิ่มรูป
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="image/*,.heic,.heif"
            className="sr-only"
            onChange={(event) => {
              props.onAddFiles(event.target.files)
              event.target.value = '' // เลือกไฟล์เดิมซ้ำได้
            }}
          />
        </label>
      </PhotoGrid>
      <div aria-live="polite" className="empty:-mt-3">
        {progress.total > 0 && <p>กำลังเตรียมรูปที่ {progress.done + 1} จาก {progress.total}</p>}
        {skipped.length > 0 && <p className="text-danger">เปิดไฟล์เหล่านี้ไม่ได้ จึงข้ามไป: {skipped.join(', ')}</p>}
        {duplicates.here > 0 && <p>ข้ามรูปที่มีอยู่แล้ว {duplicates.here} รูป</p>}
        {Array.from(duplicates.elsewhere, ([place, count]) => <p key={place}>มีรูปนี้ที่ {place} แล้ว {count} รูป</p>)}
      </div>
      {photos.some((photo) => photo.order !== undefined) && (
        <button type="button" className="min-h-11 self-start underline" onClick={props.onSortByDate}>
          เรียงตามวันที่
        </button>
      )}
      <p className="text-[15px] text-muted">
        {photos.length > 0 && 'ลากไฟล์มาวางเพิ่มได้ '}
        เก็บรูปต้นฉบับไว้ในเครื่องด้วย สมุดเก็บเฉพาะรูปที่ย่อแล้ว
      </p>
      {selected && (
        <PhotoDetail
          photo={selected}
          isCover={selected.id === coverId}
          previousId={photos[selectedIndex - 1]?.id}
          nextId={photos[selectedIndex + 1]?.id}
          onChange={(changes) => props.onChange(selected.id, changes)}
          onMove={(toId) => props.onMove(selected.id, toId)}
          onUseAsCover={() => props.onUseAsCover(selected.id)}
          onRemove={removeSelected}
        />
      )}
    </section>
  )
}

'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import ColorPicker from '@/components/ColorPicker'
import Cover from '@/components/Cover'
import { MonthPicker, YearPicker } from '@/components/DatePicker'
import PhotoDetail from '@/components/PhotoDetail'
import PhotoGrid from '@/components/PhotoGrid'
import { MAX_NAME_LETTERS, MAX_NAME_UNITS } from '@/lib/backup-format'
import { COVER_COLORS } from '@/lib/cover-colors'
import { newId } from '@/lib/id'
import { formatLatLng, isZeroLatLng, parseLatLng } from '@/lib/location'
import { earliestTakenAt, movePhoto, sortPhotos } from '@/lib/sort'
import { deletePlace, isQuotaError, savePlace, type PlaceWithPhotos } from '@/lib/store'
import { countLetters, coverDate } from '@/lib/thai-date'
import { useDraftPhotos, type DraftPhoto } from '@/lib/use-draft-photos'
import { LEAVE_MESSAGE, useLeaveGuard } from '@/lib/use-leave-guard'
import { usePhotoUrls } from '@/lib/use-photo-urls'

const FIRST_YEAR = 1990
const FIELD = 'h-[50px] w-full rounded-md border border-field bg-surface px-3'

type PlaceFormProps = {
  place?: PlaceWithPhotos // มีเมื่อแก้ไข
  queryYear?: number
  queryMonth?: number
}

export default function PlaceForm({ place, queryYear, queryMonth }: PlaceFormProps) {
  const [placeId] = useState(() => place?.id ?? newId())
  const [name, setName] = useState(place?.name ?? '')
  const [color, setColor] = useState(place?.color ?? COVER_COLORS[0].value)
  const [story, setStory] = useState(place?.story ?? '')
  const [pinText, setPinText] = useState(place?.pin ? formatLatLng(place.pin) : '')
  const [isPinLeft, setIsPinLeft] = useState(false) // ออกจากช่องแล้ว ระหว่างพิมพ์ครั้งแรกยังไม่เตือน
  const [coverPhotoId, setCoverPhotoId] = useState(place?.coverPhotoId)
  const [selectedId, setSelectedId] = useState<string>()
  // undefined = ยังไม่ได้เลือกเอง ให้ตั้งจากวันถ่ายที่เก่าที่สุด
  const [pickedDate, setPickedDate] = useState(() => {
    if (place) return { year: place.year, month: place.month }
    if (queryMonth) return { year: queryYear ?? new Date().getFullYear(), month: queryMonth }
    return undefined
  })
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const pinInput = useRef<HTMLInputElement>(null)

  const draft = useDraftPhotos(place?.photos ?? [], placeId)
  const savedUrls = usePhotoUrls(place?.photos.map((photo) => photo.id), 'thumb')
  const leaveTo = useLeaveGuard(isDirty)

  const photos: DraftPhoto[] = sortPhotos(draft.photos).map((photo) => ({ ...photo, url: photo.url ?? savedUrls?.[photo.id] }))
  const selectedIndex = photos.findIndex((photo) => photo.id === selectedId)
  const selected = photos[selectedIndex]
  const cover = photos.find((photo) => photo.id === coverPhotoId) ?? photos[0]

  const earliest = earliestTakenAt(photos)
  const today = new Date()
  const year = pickedDate?.year ?? (earliest ? Number(earliest.slice(0, 4)) : (queryYear ?? today.getFullYear()))
  const month = pickedDate?.month ?? (earliest ? Number(earliest.slice(5, 7)) : today.getMonth() + 1)
  const lastYear = Math.max(today.getFullYear() + 1, year)
  const firstYear = Math.min(FIRST_YEAR, year)

  const isPreparing = draft.progress.total > 0
  const trimmedName = name.trim()
  const isNameTooLong = trimmedName !== '' && countLetters(trimmedName) > MAX_NAME_LETTERS
  const pin = parseLatLng(pinText)
  const isPinInvalid = pinText.trim() !== '' && !pin
  const showPinError = isPinInvalid && isPinLeft
  const photoPin = cover?.location ?? photos.find((photo) => photo.location)?.location
  const canSave = trimmedName !== '' && !isNameTooLong && !isPinInvalid && photos.length > 0 && !isPreparing && !isSaving

  const backHref = place
    ? `/${place.year}/${place.id}`
    : queryMonth
      ? `/${queryYear ?? today.getFullYear()}?m=${queryMonth}`
      : queryYear
        ? `/${queryYear}`
        : '/'

  function edit<T>(setValue: (value: T) => void, value: T) {
    setValue(value)
    setIsDirty(true)
  }

  // ค่าถูกหรือว่างแล้ว เริ่มนับใหม่
  function changePin(text: string) {
    edit(setPinText, text)
    if (text.trim() === '' || parseLatLng(text)) setIsPinLeft(false)
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return
    setIsDirty(true)
    draft.addFiles([...files])
  }

  function changeSelected(changes: Partial<DraftPhoto>) {
    edit(draft.setPhotos, draft.photos.map((photo) => (photo.id === selectedId ? { ...photo, ...changes } : photo)))
  }

  function move(fromId: string, toId: string) {
    draft.setPhotos((current) => movePhoto(current, fromId, toId))
    setIsDirty(true)
  }

  function removeSelected() {
    edit(draft.setPhotos, draft.photos.filter((photo) => photo.id !== selectedId))
    if (selectedId === coverPhotoId) setCoverPhotoId(undefined)
    setSelectedId(undefined)
    fileInput.current?.focus()
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!canSave) return
    setIsSaving(true)
    setErrorMessage('')
    const now = Date.now()
    try {
      await savePlace(
        {
          id: placeId,
          name: name.trim(),
          year,
          month,
          color,
          coverPhotoId,
          story: story.trim() || undefined,
          pin,
          createdAt: place?.createdAt ?? now,
          updatedAt: now,
        },
        draft.photos,
      )
      leaveTo(`/${year}?m=${month}`)
    } catch (error) {
      setIsSaving(false)
      setErrorMessage(
        isQuotaError(error)
          ? 'พื้นที่เก็บข้อมูลเต็ม ยังไม่ได้บันทึก ของเดิมยังอยู่ครบ ลองลบรูปหรือสถานที่ที่ไม่ใช้แล้วบันทึกอีกครั้ง'
          : 'บันทึกไม่สำเร็จ ของเดิมยังอยู่ครบ ลองอีกครั้ง',
      )
    }
  }

  async function remove() {
    if (!place || !window.confirm(`ลบ "${place.name}" พร้อมรูปทั้งหมด ${place.photos.length} รูป ลบแล้วกู้คืนไม่ได้`)) return
    try {
      await deletePlace(place.id)
      leaveTo(`/${place.year}?m=${place.month}`)
    } catch {
      setErrorMessage('ลบไม่สำเร็จ ลองอีกครั้ง')
    }
  }

  function cancel(event: MouseEvent) {
    if (!isDirty) return
    event.preventDefault()
    if (window.confirm(LEAVE_MESSAGE)) leaveTo(backHref)
  }

  return (
    // รับไฟล์ที่ลากมาวางได้ทั้งหน้า ไม่อย่างนั้นวางพลาดแล้วเบราว์เซอร์จะเปิดรูปทับหน้านี้
    <main
      className="flex min-h-dvh flex-col lg:flex-row"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        addFiles(event.dataTransfer.files)
      }}
    >
      <div
        className="flex items-center justify-center p-10 lg:sticky lg:top-0 lg:h-dvh lg:w-[42%]"
        style={{
          background: `radial-gradient(circle at 50% 42%, color-mix(in srgb, ${color} 15%, var(--color-stage)) 0%, color-mix(in srgb, ${color} 7%, var(--color-stage-edge)) 100%)`,
        }}
      >
        <div className="w-full max-w-[220px] drop-shadow-[0_24px_30px_var(--color-stage-shadow)] lg:max-w-[330px]">
          <Cover name={name || 'ชื่อที่'} date={coverDate(photos.map((photo) => photo.takenAt), year, month)} color={color} photoUrl={cover?.url} />
        </div>
      </div>

      <form onSubmit={save} className="paper flex min-w-0 flex-1 flex-col gap-6 px-4 py-10 text-[17px] md:px-[72px]">
        <h1 className="font-display text-[40px] leading-[1.3]">{place ? 'แก้ไขสถานที่' : 'เพิ่มสถานที่'}</h1>

        <label className="flex max-w-[420px] flex-col gap-1.5 font-medium">
          ไปที่ไหนมา
          <input
            type="text"
            required
            maxLength={MAX_NAME_UNITS}
            aria-invalid={isNameTooLong}
            value={name}
            onChange={(event) => edit(setName, event.target.value)}
            className={`${FIELD} font-normal`}
          />
          {isNameTooLong && (
            <span role="alert" className="text-[15px] font-normal text-danger">
              ชื่อยาวเกินไป ใช้ได้ไม่เกิน {MAX_NAME_LETTERS} ตัวอักษร (ไม่นับสระบนล่างและวรรณยุกต์)
            </span>
          )}
        </label>

        <MonthPicker month={month} onChange={(picked) => edit(setPickedDate, { year, month: picked })} />
        <YearPicker year={year} firstYear={firstYear} lastYear={lastYear} onChange={(picked) => edit(setPickedDate, { year: picked, month })} />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">สีปก</legend>
          <ColorPicker value={color} onChange={(picked) => edit(setColor, picked)} />
        </fieldset>

        <section className="flex flex-col gap-3" aria-label="รูป">
          <h2 className="font-medium">รูป</h2>
          <PhotoGrid photos={photos} selectedId={selectedId} coverId={cover?.id} onSelect={setSelectedId} onMove={move} />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-12 cursor-pointer items-center rounded-button border-2 border-dashed font-ui border-field px-5 font-medium focus-within:outline-3 focus-within:outline-ink">
              เพิ่มรูป
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/*,.heic,.heif"
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files)
                  event.target.value = '' // เลือกไฟล์เดิมซ้ำได้
                }}
              />
            </label>
            <span className="text-[15px] text-muted">หรือลากไฟล์มาวาง</span>
            {photos.some((photo) => photo.order !== undefined) && (
              <button type="button" className="min-h-11 underline" onClick={() => edit(draft.setPhotos, draft.photos.map((photo) => ({ ...photo, order: undefined })))}>
                เรียงตามวันที่
              </button>
            )}
          </div>
          <div aria-live="polite">
            {isPreparing && <p>กำลังเตรียมรูปที่ {draft.progress.done + 1} จาก {draft.progress.total}</p>}
            {draft.skipped.length > 0 && <p className="text-danger">เปิดไฟล์เหล่านี้ไม่ได้ จึงข้ามไป: {draft.skipped.join(', ')}</p>}
          </div>
          <p className="text-[15px] text-muted">เก็บรูปต้นฉบับไว้ในเครื่องด้วย สมุดเก็บเฉพาะรูปที่ย่อแล้ว</p>
          {selected && (
            <PhotoDetail
              photo={selected}
              isCover={selected.id === cover?.id}
              previousId={photos[selectedIndex - 1]?.id}
              nextId={photos[selectedIndex + 1]?.id}
              onChange={changeSelected}
              onMove={(toId) => move(selected.id, toId)}
              onUseAsCover={() => edit(setCoverPhotoId, selected.id)}
              onRemove={removeSelected}
            />
          )}
        </section>

        <label className="flex flex-col gap-1.5 font-medium">
          เล่าสั้นๆ
          <textarea
            rows={3}
            maxLength={500}
            value={story}
            placeholder="วันนั้นเกิดอะไรขึ้นบ้าง"
            onChange={(event) => edit(setStory, event.target.value)}
            className="resize-y rounded-md border border-field bg-surface px-3 py-3 font-normal leading-[1.6]"
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex max-w-[420px] flex-col gap-1.5 font-medium">
            ตำแหน่งของที่นี่ (ไม่บังคับ)
            <input
              ref={pinInput}
              type="text"
              aria-invalid={showPinError}
              aria-describedby="pin-help"
              value={pinText}
              placeholder="35.5011, 138.7675"
              onChange={(event) => changePin(event.target.value)}
              onBlur={() => setIsPinLeft(isPinInvalid)}
              // Enter ตอนค่าผิดไม่บันทึก จึงต้องบอกเหตุผลด้วย
              onKeyDown={(event) => event.key === 'Enter' && setIsPinLeft(isPinInvalid)}
              className={`${FIELD} font-normal`}
            />
          </label>
          {/* ข้อความผิดแทนที่คำแนะนำ ปุ่มข้างล่างจะได้ไม่เลื่อนหนีตอนกำลังกด */}
          {showPinError ? (
            <p key="error" id="pin-help" role="alert" className="text-[15px] text-danger">
              {isZeroLatLng(pinText)
                ? 'ใช้พิกัด 0, 0 ไม่ได้ ใส่พิกัดของที่นี่ หรือเว้นว่างไว้'
                : 'พิกัดไม่ถูกต้อง ใส่ละติจูด (-90 ถึง 90) ตามด้วยจุลภาคและลองจิจูด (-180 ถึง 180)'}
            </p>
          ) : (
            <p key="help" id="pin-help" className="text-[15px] text-muted">วางพิกัดที่คัดลอกจากแอปแผนที่ได้</p>
          )}
          <div className="flex flex-wrap gap-6">
            {photoPin && (
              <button type="button" className="min-h-11 underline" onClick={() => changePin(formatLatLng(photoPin))}>
                ใช้ตำแหน่งจากรูป
              </button>
            )}
            {pinText !== '' && (
              <button
                type="button"
                className="min-h-11 underline"
                onClick={() => {
                  changePin('')
                  pinInput.current?.focus()
                }}
              >
                ลบหมุด
              </button>
            )}
          </div>
        </div>

        {errorMessage && <p role="alert" className="font-medium text-danger">{errorMessage}</p>}

        <div className="flex flex-wrap items-center gap-6">
          <button type="submit" disabled={!canSave} className="min-h-[50px] rounded-button bg-primary px-8 font-semibold text-on-primary focus-visible:outline-ink disabled:opacity-40">
            วางลงในเล่ม
          </button>
          <Link href={backHref} onClick={cancel} className="inline-flex min-h-[50px] items-center font-ui underline">ยกเลิก</Link>
          {place && (
            <button type="button" onClick={remove} className="ml-auto min-h-[50px] text-danger underline">
              ลบสถานที่นี้
            </button>
          )}
        </div>
      </form>
    </main>
  )
}

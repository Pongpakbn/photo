'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import ColorPicker from '@/components/ColorPicker'
import { MonthPicker, YearPicker } from '@/components/DatePicker'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import PhotoBack from '@/components/PhotoBack'
import PhotoDetail from '@/components/PhotoDetail'
import PhotoGrid from '@/components/PhotoGrid'
import { ask } from '@/lib/ask'
import type { YearMonth } from '@/lib/auto-fill'
import { MAX_NAME_LETTERS, MAX_NAME_UNITS } from '@/lib/backup-format'
import { COVER_COLORS } from '@/lib/cover-colors'
import { newId } from '@/lib/id'
import { formatLatLng, isZeroLatLng, parseLatLng } from '@/lib/location'
import { movePhoto, sortPhotos } from '@/lib/sort'
import { deletePlace, isQuotaError, savePlace, type PlaceWithPhotos } from '@/lib/store'
import { countLetters, coverDate, MONTH_ABBRS } from '@/lib/thai-date'
import { useAutoFill } from '@/lib/use-auto-fill'
import { useDraftPhotos, type DraftPhoto } from '@/lib/use-draft-photos'
import { LEAVE_QUESTION, useLeaveGuard } from '@/lib/use-leave-guard'
import { usePhotoUrls } from '@/lib/use-photo-urls'
import { BOOK_HREF } from '@/lib/routes'

const FIRST_YEAR = 1990
const FIELD = 'h-[50px] w-full rounded-md border border-field bg-surface px-3'

type PlaceFormProps = {
  place?: PlaceWithPhotos // มีเมื่อแก้ไข
  queryYear?: number
  queryMonth?: number
}

export default function PlaceForm({ place, queryYear, queryMonth }: PlaceFormProps) {
  const [placeId] = useState(() => place?.id ?? newId())
  // ชื่อ หมุด เดือนและปี: undefined = ยังไม่ได้แตะ ให้ autoFill เติมจากรูป
  const [typedName, setTypedName] = useState<string>()
  const [color, setColor] = useState(place?.color ?? COVER_COLORS[0].value)
  const [story, setStory] = useState(place?.story ?? '')
  const [typedPin, setTypedPin] = useState<string>()
  const [isPinLeft, setIsPinLeft] = useState(false) // ออกจากช่องแล้ว ระหว่างพิมพ์ครั้งแรกยังไม่เตือน
  const [coverPhotoId, setCoverPhotoId] = useState(place?.coverPhotoId)
  const [selectedId, setSelectedId] = useState<string>()
  const [pickedDate, setPickedDate] = useState<YearMonth>()
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const monthGroup = useRef<HTMLDivElement>(null)
  const pinInput = useRef<HTMLInputElement>(null)
  const editedNoteIds = useRef(new Set<string>())

  const draft = useDraftPhotos(place?.photos ?? [], placeId)
  const savedUrls = usePhotoUrls(place?.photos.map((photo) => photo.id), 'thumb')
  const leaveTo = useLeaveGuard(isDirty)

  const photos: DraftPhoto[] = sortPhotos(draft.photos).map((photo) => ({ ...photo, url: photo.url ?? savedUrls?.[photo.id] }))
  const selectedIndex = photos.findIndex((photo) => photo.id === selectedId)
  const selected = photos[selectedIndex]
  const cover = photos.find((photo) => photo.id === coverPhotoId) ?? photos[0]
  const shown = selected ?? cover // รูปบนการ์ดตัวอย่างทั้งด้านหน้าและด้านหลัง

  const today = new Date()
  const fill = useAutoFill({ saved: place, queryYear, queryMonth, typedName, typedPin, pickedDate, photos, coverPhotoId, today })
  const { name, pinText, otherCities, otherDate } = fill
  const { year, month } = fill.date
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
        : BOOK_HREF

  function edit<T>(setValue: (value: T) => void, value: T) {
    setValue(value)
    setIsDirty(true)
  }

  // ค่าถูกหรือว่างแล้ว เริ่มนับใหม่
  function changePin(text: string) {
    edit(setTypedPin, text)
    if (text.trim() === '' || parseLatLng(text)) setIsPinLeft(false)
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return
    setIsDirty(true)
    draft.addFiles([...files])
  }

  // แก้จากค่าล่าสุดเสมอ รูปที่ยังทยอยโหลดเข้ามาระหว่างนั้นจะได้ไม่หาย
  function editPhotos(change: (current: DraftPhoto[]) => DraftPhoto[]) {
    draft.setPhotos(change)
    setIsDirty(true)
  }

  function changePhoto(id: string, changes: Partial<DraftPhoto>) {
    editPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, ...changes } : photo)))
  }

  function changeNote(id: string, note: string) {
    editedNoteIds.current.add(id)
    changePhoto(id, { note })
  }

  function move(fromId: string, toId: string) {
    editPhotos((current) => movePhoto(current, fromId, toId))
  }

  function removeSelected() {
    editPhotos((current) => current.filter((photo) => photo.id !== selectedId))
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
        editedNoteIds.current,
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
    if (!place) return
    const photoCount = place.photos.length
    const isConfirmed = await ask({
      title: `ลบ “${place.name}” ไหม`,
      body: photoCount > 0 ? `รูปทั้งหมด ${photoCount} รูปจะถูกลบไปด้วย และกู้คืนไม่ได้` : 'ลบแล้วกู้คืนไม่ได้',
      confirm: 'ลบ',
      cancel: 'เก็บไว้',
    })
    if (!isConfirmed) return
    try {
      await deletePlace(place.id)
      leaveTo(`/${place.year}?m=${place.month}`)
    } catch {
      setErrorMessage('ลบไม่สำเร็จ ลองอีกครั้ง')
    }
  }

  // ลิงก์ทุกตัวในหน้า (ยกเลิก กลับ ชื่อเว็บ) ถามก่อนเมื่อมีของยังไม่บันทึก เปิดแท็บใหม่ไม่ต้องถาม
  async function confirmLeave(event: MouseEvent) {
    const link = (event.target as Element).closest('a')
    if (!isDirty || !link || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    if (await ask(LEAVE_QUESTION)) leaveTo(link.getAttribute('href')!)
  }

  return (
    // รับไฟล์ที่ลากมาวางได้ทั้งหน้า ไม่อย่างนั้นวางพลาดแล้วเบราว์เซอร์จะเปิดรูปทับหน้านี้
    <main
      className="add-page min-h-dvh bg-page px-[5%] text-[17px] text-ink"
      onClickCapture={confirmLeave}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        addFiles(event.dataTransfer.files)
      }}
    >
      <header className="flex min-h-[72px] items-center gap-6 border-b border-line">
        <Link href="/" className="inline-flex min-h-11 items-center"><Logo /></Link>
        <Link href={backHref} className="inline-flex min-h-11 items-center gap-2 font-ui">
          <Icon name="left" className="h-5 w-5" />
          กลับ
        </Link>
      </header>
      <div className="flex flex-col gap-10 py-10 lg:flex-row lg:gap-[7%]">
        {/* จอเตี้ยเลื่อนตามฟอร์ม ไม่ค้างไว้ ไม่อย่างนั้นเห็นการ์ดด้านหลังไม่ครบ */}
        <div className="mx-auto flex w-full max-w-[360px] flex-col gap-5 lg:mx-0 lg:w-[34%] lg:self-start [@media(min-width:1024px)_and_(min-height:860px)]:sticky [@media(min-width:1024px)_and_(min-height:860px)]:top-6">
          <div aria-hidden className="photo-print p-3 pb-0">
            <div className="aspect-[5/4] bg-stage-edge">
              {shown?.url && (
                // eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL
                <img src={shown.url} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex min-h-[76px] items-center gap-3 px-1 py-3">
              <span className="h-3.5 w-3.5 flex-none rounded-full" style={{ backgroundColor: color }} />
              <span className="min-w-0 flex-1 text-[22px] leading-[1.4] font-semibold wrap-anywhere">{name || 'ชื่อที่'}</span>
              <span className="flex-none text-[15px] text-on-print-muted">{coverDate(photos.map((photo) => photo.takenAt), year, month)}</span>
            </div>
          </div>

          <section aria-labelledby="note-title" className="flex flex-col gap-2">
            <h2 id="note-title" className="font-medium">
              {photos.length > 1 ? `หลังรูปที่ ${photos.indexOf(shown) + 1} จาก ${photos.length}` : 'หลังรูป'}
            </h2>
            <div className="photo-print h-[280px]">
              {shown ? (
                <PhotoBack placeName={trimmedName} takenAt={shown.takenAt} text={shown.note ?? ''} onChange={(note) => changeNote(shown.id, note)} />
              ) : (
                <p className="flex h-full items-center justify-center p-6 text-center text-on-print-muted">เพิ่มรูปแล้วเขียนโน้ตหลังรูปได้ตรงนี้</p>
              )}
            </div>
            {photos.length > 1 && <p className="text-[15px] text-muted">กดรูปในช่องรูปเพื่อเปลี่ยนใบ</p>}
          </section>
        </div>

        <form onSubmit={save} className="flex min-w-0 flex-1 flex-col gap-6">
          <h1 className="text-[36px] leading-[1.3] font-semibold">{place ? 'แก้ไขสถานที่' : 'เพิ่มสถานที่'}</h1>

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
              <span className="text-[15px] text-muted">
                {!place && photos.length === 0 ? 'หรือลากไฟล์มาวาง แอปจะเติมชื่อเมือง เดือน และตำแหน่งจากรูปให้' : 'หรือลากไฟล์มาวาง'}
              </span>
              {photos.some((photo) => photo.order !== undefined) && (
                <button type="button" className="min-h-11 underline" onClick={() => editPhotos((current) => current.map((photo) => ({ ...photo, order: undefined })))}>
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
                onChange={(changes) => changePhoto(selected.id, changes)}
                onMove={(toId) => move(selected.id, toId)}
                onUseAsCover={() => edit(setCoverPhotoId, selected.id)}
                onRemove={removeSelected}
              />
            )}
          </section>

          <div className="flex max-w-[420px] flex-col gap-2">
            <label className="flex flex-col gap-1.5 font-medium">
              ไปที่ไหนมา
              <input
                ref={nameInput}
                type="text"
                required
                maxLength={MAX_NAME_UNITS}
                aria-invalid={isNameTooLong}
                aria-describedby="name-filled"
                value={name}
                onChange={(event) => edit(setTypedName, event.target.value)}
                className={`${FIELD} font-normal`}
              />
              {isNameTooLong && (
                <span role="alert" className="text-[15px] font-normal text-danger">
                  ชื่อยาวเกินไป ใช้ได้ไม่เกิน {MAX_NAME_LETTERS} ตัวอักษร (ไม่นับสระบนล่างและวรรณยุกต์)
                </span>
              )}
            </label>
            <p id="name-filled" aria-live="polite" className="text-[15px] text-muted empty:-mt-2">
              {fill.isNameFilled ? 'เติมจากตำแหน่งในรูป แก้ได้' : ''}
            </p>
            {otherCities.length > 0 && (
              <div role="group" aria-label="เมืองอื่นในรูป" className="flex flex-wrap items-center gap-2">
                <span aria-hidden className="text-[15px] text-muted">เมืองในรูป</span>
                {otherCities.map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    className="min-h-11 rounded-button border border-line px-4 font-ui hover:border-ink"
                    onClick={() => {
                      edit(setTypedName, city.name)
                      nameInput.current?.focus() // ปุ่มนี้หายไปหลังกด
                    }}
                  >
                    {city.name} <span className="text-[15px] text-muted">{city.count} รูป</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={monthGroup}>
            <MonthPicker month={month} onChange={(picked) => edit(setPickedDate, { year, month: picked })} />
          </div>
          <div className="flex flex-col gap-2">
            <YearPicker year={year} firstYear={firstYear} lastYear={lastYear} onChange={(picked) => edit(setPickedDate, { year: picked, month })} />
            <p aria-live="polite" className="text-[15px] text-muted empty:-mt-2">
              {fill.isDateFilled ? 'เดือนและปีเติมจากวันถ่ายในรูป' : otherDate ? `รูปถ่าย ${MONTH_ABBRS[otherDate.month - 1]} ${otherDate.year}` : ''}
            </p>
            {otherDate && (
              <button
                type="button"
                className="min-h-11 self-start underline"
                onClick={() => {
                  edit(setPickedDate, otherDate)
                  // ปุ่มนี้หายไปหลังกด ย้ายโฟกัสไปที่เดือนซึ่งเพิ่งเปลี่ยน
                  monthGroup.current?.querySelectorAll('input')[otherDate.month - 1]?.focus()
                }}
              >
                ใช้เดือนและปีจากรูป
              </button>
            )}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-medium">สีปก</legend>
            <ColorPicker value={color} onChange={(picked) => edit(setColor, picked)} />
          </fieldset>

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
              <p key="help" id="pin-help" className="text-[15px] text-muted">
                {fill.isPinFilled ? 'เติมจากตำแหน่งในรูป แก้หรือลบได้' : 'วางพิกัดที่คัดลอกจากแอปแผนที่ได้'}
              </p>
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
            <Link href={backHref} className="inline-flex min-h-[50px] items-center font-ui underline">ยกเลิก</Link>
            {place && (
              <button type="button" onClick={remove} className="ml-auto min-h-[50px] text-danger underline">
                ลบสถานที่นี้
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  )
}

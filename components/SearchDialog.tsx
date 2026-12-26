'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { Picked } from '@/components/SearchProvider'
import { highlight, searchBook, searchWords, snippetsOf, type SearchResult } from '@/lib/search'
import { coverPhotoOf } from '@/lib/sort'
import { listYears } from '@/lib/store'
import { MONTH_ABBRS, MONTH_NAMES } from '@/lib/thai-date'
import { usePhotoUrlCache } from '@/lib/use-photo-urls'

const HINT = 'พิมพ์คำที่จำได้ จากชื่อสถานที่ เรื่องเล่า คำบรรยาย โน้ตหลังรูป เดือน หรือปี'

const optionId = (index: number) => `search-result-${index}`
const thumbIdOf = ({ place, photo }: SearchResult) => (photo ?? coverPhotoOf(place))?.id

function Marked({ text, words }: { text: string; words: string[] }) {
  return highlight(text, words).map((segment, index) =>
    segment.isMatch ? (
      <mark key={index} className="bg-mark text-inherit">
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  )
}

// ใช้ <dialog> ของเบราว์เซอร์: โฟกัสไม่หลุดไปข้างหลัง Esc ปิดได้ และปิดแล้วคืนโฟกัสที่เดิมเอง
export default function SearchDialog({ onClose, onPick }: { onClose: () => void; onPick: (picked: Picked) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const pathname = usePathname()
  const years = useLiveQuery(listYears)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  // พิมพ์ต้องติดมือก่อน ผลตามมาได้
  const searched = useDeferredValue(query)
  const words = searchWords(searched)
  const { results, total } = useMemo(() => searchBook(years ?? [], searched), [years, searched])
  const active = Math.min(activeIndex, results.length - 1)
  // โหลดรูปย่อเฉพาะผลที่แสดง
  const { urls } = usePhotoUrlCache(
    results.flatMap((result) => thumbIdOf(result) ?? []),
    'thumb',
  )

  useEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
  }, [])

  useEffect(() => {
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' })
  }, [active, results])

  // คีย์ไม่ส่งต่อไปหน้าข้างหลัง ไม่อย่างนั้นลูกศรจะพลิกหน้าและ Esc จะปิดรูปที่เปิดอยู่ไปด้วย
  function onDialogKeyDown(event: KeyboardEvent) {
    event.stopPropagation()
    if ((event.ctrlKey || event.metaKey) && (event.code === 'KeyK' || event.key.toLowerCase() === 'k')) {
      event.preventDefault()
      input.current?.select()
    }
  }

  function onInputKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex(Math.max(0, Math.min(results.length - 1, active + step)))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      document.getElementById(optionId(active))?.click()
    }
  }

  function pick(event: MouseEvent, { place, photo }: SearchResult) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return // เปิดแท็บใหม่ ช่องค้นหาอยู่ต่อ
    dialog.current?.close()
    onPick({ placeId: place.id, photoId: photo?.id })
    if (!photo && pathname === `/${place.year}/${place.id}`) window.scrollTo(0, 0)
  }

  let status = ''
  if (years?.length === 0) status = 'สมุดยังว่างอยู่ เพิ่มสถานที่แรกก่อนแล้วค่อยค้นหา'
  else if (words.length === 0) status = HINT
  else if (years && total === 0) status = `ไม่พบ “${searched.trim()}” ในสมุด`
  else if (total > results.length) status = `แสดง ${results.length} จาก ${total.toLocaleString('en-US')} รายการ พิมพ์เพิ่มเพื่อให้แคบลง`
  else if (total > 0) status = `${total} รายการ`

  return (
    <dialog
      ref={dialog}
      aria-labelledby="search-title"
      className="mx-auto mt-[8dvh] mb-auto w-[min(680px,calc(100vw-32px))] rounded-2xl bg-paper p-0 text-ink shadow-print backdrop:bg-scrim"
      onClose={onClose}
      onKeyDown={onDialogKeyDown}
      // กดนอกกล่องเพื่อปิด
      onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
    >
      <div className="flex max-h-[80dvh] flex-col gap-3 p-5 md:p-7">
        <div className="flex items-center justify-between gap-4">
          <h2 id="search-title" className="font-display text-[24px] leading-[1.5]">
            ค้นหาข้ามปี
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 rounded-button px-3 font-medium underline-offset-4 hover:underline">
            ปิด
          </button>
        </div>

        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label="คำค้นหา"
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={results.length > 0}
          aria-activedescendant={results.length > 0 ? optionId(active) : undefined}
          placeholder="ชื่อสถานที่ เดือน ปี หรือคำที่จำได้"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={onInputKeyDown}
          className="min-h-12 w-full flex-none rounded-lg border border-field bg-surface px-4 text-[18px] placeholder:text-muted"
        />

        <p aria-live="polite" className="text-[15px] break-words text-muted">
          {status}
        </p>

        <div id="search-results" role="listbox" aria-label="ผลการค้นหา" className="-mx-2 min-h-0 overflow-y-auto">
          {results.map((result, index) => {
            const { place, photo } = result
            const thumbId = thumbIdOf(result)
            const url = thumbId ? urls?.[thumbId] : undefined
            const full = MONTH_NAMES[place.month - 1]
            const abbr = MONTH_ABBRS[place.month - 1]
            // แสดงชื่อย่อเมื่อคำที่ค้นตรงกับชื่อย่ออย่างเดียว จะได้เห็นว่าตรงตรงไหน
            const month = words.some((word) => abbr.includes(word) && !full.includes(word)) ? abbr : full
            const isSamePage = pathname === `/${place.year}/${place.id}`
            return (
              <Link
                key={photo?.id ?? place.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                tabIndex={-1}
                href={`/${place.year}/${place.id}${photo ? `?photo=${photo.id}` : ''}`}
                prefetch={false}
                replace={isSamePage}
                scroll={!isSamePage}
                // โฟกัสอยู่ในช่องพิมพ์ตลอด ลูกศรจึงใช้ต่อได้หลังใช้เมาส์
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActiveIndex(index)}
                onClick={(event) => pick(event, result)}
                className="flex items-center gap-4 rounded-lg border-b border-line px-2 py-3 aria-selected:bg-desk"
              >
                <span className="h-[60px] w-20 flex-none overflow-hidden rounded bg-stage-edge">
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปจริงเป็น blob: URL */}
                  {url && <img src={url} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <span className="block font-semibold">
                    <span aria-hidden className="mr-2 inline-block h-3 w-3 rounded-full" style={{ backgroundColor: place.color }} />
                    <Marked text={place.name} words={words} /> · <Marked text={`${month} ${place.year}`} words={words} />
                  </span>
                  {snippetsOf(result, words).map((snippet, at) => (
                    <span key={at} className="block text-[15px] leading-[1.7] text-muted">
                      {snippet.label && <span className="mr-2 font-medium">{snippet.label}</span>}
                      <Marked text={snippet.text} words={words} />
                    </span>
                  ))}
                </span>
                <span className="flex-none text-[13px] text-muted">{photo ? 'รูป' : 'ทั้งเล่ม'}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}

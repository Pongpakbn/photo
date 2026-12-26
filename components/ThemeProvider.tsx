'use client'

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { activeThemeId, COMPACT_THEME_ID, DEFAULT_THEME_ID, readStoredTheme, storeTheme, WIDE_QUERY, type ThemeId } from '@/lib/theme-choice'
import { THEMES, type ThemeComponents } from '@/lib/themes'

type ThemeState = {
  theme?: ThemeComponents // ยังไม่มีคือยังไม่รู้ธีมหรือกำลังโหลด หน้าต้องว่างไว้ก่อน
  chosenId: ThemeId
  shownId?: ThemeId // ตัวที่เห็นอยู่จริง ต่างจาก chosenId เมื่อใช้ธีมสำรอง
  isWide: boolean
  pendingId?: ThemeId
  select: (id: ThemeId) => void
  refocusPickerRef: RefObject<boolean> // สลับธีมแล้วปุ่มเลือกถูกสร้างใหม่ ต้องคืนโฟกัสให้
  pickerButtonRef: RefObject<HTMLButtonElement | null> // ปุ่มเลือกธีมที่อยู่บนจอ ไม่มีคือ null
}

const ThemeContext = createContext<ThemeState | null>(null)

export function useThemeState(): ThemeState {
  const state = useContext(ThemeContext)
  if (!state) throw new Error('ต้องอยู่ใต้ ThemeProvider')
  return state
}

const loading = new Map<ThemeId, Promise<ThemeComponents>>()

function loadTheme(id: ThemeId): Promise<ThemeComponents> {
  let promise = loading.get(id)
  if (!promise) {
    promise = THEMES.find((theme) => theme.id === id)!.load()
    promise.catch(() => loading.delete(id))
    loading.set(id, promise)
  }
  return promise
}

const themeName = (id: ThemeId) => THEMES.find((theme) => theme.id === id)!.name

// อ่านครั้งเดียว แล้วเปลี่ยนเมื่อผู้ใช้เลือกในแท็บนี้เท่านั้น แท็บอื่นเปลี่ยนแล้วหน้านี้จะไม่สลับเองกลางคัน
let choice: ThemeId | undefined
const listeners = new Set<() => void>()
const readChoice = () => (choice ??= readStoredTheme())

function subscribeChoice(onChange: () => void) {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

function writeChoice(id: ThemeId) {
  choice = id
  storeTheme(id)
  listeners.forEach((listener) => listener())
}

function subscribeWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const chosenId = useSyncExternalStore(subscribeChoice, readChoice, () => null)
  const isWide = useSyncExternalStore(subscribeWidth, () => window.matchMedia(WIDE_QUERY).matches, () => null)
  const wantedId = chosenId && isWide !== null ? activeThemeId(chosenId, isWide) : undefined

  const [shown, setShown] = useState<{ id: ThemeId; theme: ThemeComponents }>()
  const [pendingId, setPendingId] = useState<ThemeId>()
  const [error, setError] = useState<{ id: ThemeId; message: string }>()
  const refocusPickerRef = useRef(false)
  const pickerButtonRef = useRef<HTMLButtonElement>(null)
  const lastRequested = useRef<ThemeId>(undefined)

  useEffect(() => {
    if (!wantedId) return
    let isCancelled = false
    const show = (id: ThemeId) =>
      loadTheme(id).then((theme) => {
        if (isCancelled) return
        setShown((current) => (current?.id === id ? current : { id, theme }))
        // ธีมที่เคยโหลดไม่ได้โหลดได้แล้ว ข้อความเดิมไม่จริงอีก ธีมสำรองเป็นคนละตัวจึงไม่ล้าง
        setError((current) => (current?.id === id ? undefined : current))
      })

    show(wantedId).catch(() => {
      if (isCancelled) return
      setError({ id: wantedId, message: `โหลดหน้าตา "${themeName(wantedId)}" ไม่สำเร็จ ตรวจการเชื่อมต่อแล้วรีเฟรชอีกครั้ง` })
      // โหลดธีมที่ต้องการไม่ได้ ใช้ธีมของจอเล็กไปก่อนโดยไม่ลบที่เลือกไว้ ธีมนี้ใช้ได้ทุกความกว้าง
      if (wantedId !== COMPACT_THEME_ID) show(COMPACT_THEME_ID).catch(() => {})
    })
    return () => {
      isCancelled = true
    }
  }, [wantedId])

  // ฟอนต์โหลดเมื่อมีตัวหนังสือใช้ สั่งโหลดให้ครบทั้งไทยและละตินตั้งแต่เปิดหน้า
  useEffect(() => {
    for (const font of shown?.theme.fonts ?? []) document.fonts?.load(font, 'กA1').catch(() => {})
  }, [shown])

  // สีของธีมต้องเปลี่ยนพร้อมหน้าตา ก่อนเบราว์เซอร์วาด
  useLayoutEffect(() => {
    if (shown) document.documentElement.dataset.theme = shown.id
  }, [shown])

  // โหลดให้ครบทั้ง 3 หน้าก่อนสลับ โหลดไม่ได้ก็อยู่ธีมเดิม
  function select(id: ThemeId) {
    lastRequested.current = id
    setPendingId(id)
    setError(undefined)
    loadTheme(id).then(
      (theme) => {
        if (lastRequested.current !== id) return
        setPendingId(undefined)
        const canShow = window.matchMedia(WIDE_QUERY).matches
        // ปุ่มไม่อยู่แล้ว (เปลี่ยนหน้าหรือย่อจอระหว่างโหลด) หรือธีมไม่เปลี่ยน ห้ามจองโฟกัสไว้
        refocusPickerRef.current = canShow && pickerButtonRef.current !== null && id !== shown?.id
        writeChoice(id)
        // เลือกตัวเดิมซ้ำหลังเคยโหลดไม่สำเร็จ ค่าที่จำไว้ไม่เปลี่ยน จึงต้องสลับตรงนี้ด้วย
        if (canShow) setShown({ id, theme })
      },
      () => {
        if (lastRequested.current !== id) return
        setPendingId(undefined)
        setError({ id, message: `โหลดหน้าตา "${themeName(id)}" ไม่สำเร็จ ยังใช้หน้าตาเดิม ตรวจการเชื่อมต่อแล้วลองอีกครั้ง` })
      },
    )
  }

  return (
    <ThemeContext.Provider
      value={{
        theme: shown?.theme,
        chosenId: chosenId ?? DEFAULT_THEME_ID,
        shownId: shown?.id,
        isWide: isWide ?? false,
        pendingId,
        select,
        refocusPickerRef,
        pickerButtonRef,
      }}
    >
      {children}
      {error && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-60 mx-auto flex max-w-[560px] items-center gap-3 rounded-2xl bg-primary px-5 py-3 text-on-primary">
          <p className="flex-1">{error.message}</p>
          <button type="button" className="min-h-11 flex-none underline" onClick={() => setError(undefined)}>
            ปิด
          </button>
        </div>
      )}
    </ThemeContext.Provider>
  )
}

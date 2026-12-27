import { useCallback, useSyncExternalStore } from 'react'
import { PHONE_QUERY } from './theme-choice'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

// จอมือถือที่ธีมจัดหน้าใหม่ จำนวนชิ้นต่อแถวเปลี่ยน ที่เหลือเป็นเรื่องของ CSS
export const useIsPhone = () => useMediaQuery(PHONE_QUERY)

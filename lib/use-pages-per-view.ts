import { useSyncExternalStore } from 'react'

const NARROW_QUERY = '(max-width: 767px)'

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// มือถือดูทีละหน้า จอกว้างดูเป็นหน้าคู่
export function usePagesPerView(): 1 | 2 {
  const isNarrow = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(NARROW_QUERY).matches, () => false)
  return isNarrow ? 1 : 2
}

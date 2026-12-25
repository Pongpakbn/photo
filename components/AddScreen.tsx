'use client'

import { notFound, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import PlaceForm from '@/components/PlaceForm'
import { getPlace, type PlaceWithPhotos } from '@/lib/store'

// โหมดแก้ไขอ่านครั้งเดียว ไม่ใช้ live query ฟอร์มที่กำลังแก้จะได้ไม่ถูกทับ
export default function AddScreen() {
  const params = useSearchParams()
  const id = params.get('id')
  const [loaded, setLoaded] = useState<{ id: string; place: PlaceWithPhotos | null }>()

  useEffect(() => {
    if (id) getPlace(id).then((place) => setLoaded({ id, place }))
  }, [id])

  if (!id) {
    const year = Number(params.get('year')) || undefined
    const month = Number(params.get('month'))
    return <PlaceForm key="new" queryYear={year} queryMonth={month >= 1 && month <= 12 ? month : undefined} />
  }
  if (loaded?.id !== id) return <main className="min-h-dvh" />
  if (!loaded.place) notFound()
  return <PlaceForm key={id} place={loaded.place} />
}

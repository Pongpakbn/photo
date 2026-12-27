// โหลดรายชื่อเมืองเมื่อต้องใช้ แล้วคำนวณค่าที่แอปเติมให้ในฟอร์มสถานที่
import { useEffect, useState } from 'react'
import { autoFill, type AutoFillInput } from './auto-fill'
import { loadCities, type City } from './cities'

export function useAutoFill(input: Omit<AutoFillInput, 'cities'>) {
  const [cities, setCities] = useState<City[]>()
  // รายชื่อเมืองใช้เฉพาะสถานที่ใหม่ โหลดเมื่อมีรูปที่มีพิกัด โหลดไม่ได้ก็แค่ไม่เติมชื่อ
  const locatedCount = input.saved ? 0 : input.photos.filter((photo) => photo.location).length

  useEffect(() => {
    if (locatedCount > 0) loadCities().then(setCities, () => {})
  }, [locatedCount])

  return autoFill({ ...input, cities })
}

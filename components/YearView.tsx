'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import Slideshow, { useSlideshow } from '@/components/Slideshow'
import { useThemeState } from '@/components/ThemeProvider'
import { yearSlides } from '@/lib/slideshow'
import { getYear, getYearColor } from '@/lib/store'
import { usePhotoUrls } from '@/lib/use-photo-urls'

// โหลดข้อมูลและรูปย่อให้ครบก่อนแสดง หน้าตาอยู่ที่ Year ของธีม
export default function YearView({ year }: { year: number }) {
  const { theme } = useThemeState()
  const places = useLiveQuery(() => getYear(year), [year])
  const color = useLiveQuery(() => getYearColor(year), [year])
  const urls = usePhotoUrls(theme && places ? theme.yearThumbIds(places) : undefined, 'thumb')
  const slideshow = useSlideshow()
  const hasPhotos = places?.some((place) => place.photos.length > 0)

  return (
    <>
      {!theme || !places || !urls || !color ? (
        <main className="min-h-dvh" />
      ) : (
        <div inert={slideshow.slides !== undefined}>
          <theme.Year
            year={year}
            color={color}
            places={places}
            thumbUrls={urls}
            onPlay={hasPhotos ? () => slideshow.play(yearSlides(places)) : undefined}
          />
        </div>
      )}
      {/* อยู่นอกเงื่อนไขข้างบน สลับธีมขณะฉายจึงฉายต่อ */}
      {slideshow.slides && <Slideshow slides={slideshow.slides} stage={theme?.slideshow} onClose={slideshow.close} />}
    </>
  )
}

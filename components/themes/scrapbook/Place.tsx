import type { CSSProperties } from 'react'
import DayJump, { dayId } from '@/components/DayJump'
import PhotoTile from '@/components/PhotoTile'
import PlaceActions from '@/components/PlaceActions'
import ThemeHeader from '@/components/ThemeHeader'
import { MONTH_NAMES } from '@/lib/thai-date'
import type { PlaceProps } from '@/lib/themes'
import { useBoxSize, useNearPhotos, useRevealPhoto } from '@/lib/use-near-photos'
import { groupByDay, THUMB_WIDTH } from '@/lib/wall'
import { BRAND } from './brand'
import { GAP, introHeight, layoutBook, PRINT_EDGE, type LayoutPage } from './layout'

const PAGE_PADDING = 44 // ต้องตรงกับ .sb-page

export default function Place({ place, photos, thumbUrls, onNeedThumbs, fullUrls, onNeedFull, onOpenPhoto, viewingPhotoId, onPlay }: PlaceProps) {
  const { element, setElement, size } = useBoxSize()
  const pageHeight = Math.round(Math.max(460, (size?.viewportHeight ?? 0) - 150))
  const pageWidth = size ? size.width / 2 - PAGE_PADDING * 2 : 0
  const groups = groupByDay(photos)
  const pages: LayoutPage<(typeof photos)[number]>[] = size
    ? layoutBook(groups, { width: pageWidth, height: pageHeight - PAGE_PADDING * 2, intro: introHeight(place.story ?? '', pageWidth) })
    : [{ key: 'page-0', rows: [] }]
  const items = pages.flatMap((page) => page.rows.flatMap((row) => row.items))
  const widths = new Map(items.map((item) => [item.photo.id, item.width]))
  const numberOf = new Map(photos.map((photo, index) => [photo.id, index + 1]))
  const rows = pages.map((page) => ({ key: page.key, ids: page.rows.flatMap((row) => row.items.map((item) => item.photo.id)) }))

  useNearPhotos({
    element,
    rows: size ? rows : [],
    onNeed: (ids) => {
      onNeedThumbs(ids)
      onNeedFull(ids.filter((id) => (widths.get(id) ?? 0) > THUMB_WIDTH))
    },
  })
  useRevealPhoto(element, items.length > 0, viewingPhotoId)

  const spreads = Array.from({ length: Math.ceil(pages.length / 2) }, (_, index) => [pages[index * 2], pages[index * 2 + 1]] as const)

  return (
    <main className="th-page">
      <ThemeHeader
        brand={BRAND}
        back={{ href: `/${place.year}?m=${place.month}`, label: String(place.year) }}
        actions={<PlaceActions placeId={place.id} onPlay={onPlay} />}
        add={`/add?year=${place.year}&month=${place.month}`}
      />
      {groups.length > 1 && <DayJump groups={groups} />}

      <div ref={setElement} className="sb-pages">
        {spreads.map(([left, right], spread) => (
          <div key={left.key} className="sb-book sb-spread">
            {[left, right].map((page, side) => (
              <div key={page?.key ?? 'blank'} data-row={page?.key} className={side ? 'sb-page' : 'sb-page sb-grid'} style={{ minHeight: size ? pageHeight : undefined }}>
                {spread === 0 && side === 0 && (
                  <header className="sb-intro">
                    <h1 className="sb-marker" style={{ '--c': place.color } as CSSProperties}>
                      {place.name}
                    </h1>
                    <small>
                      {MONTH_NAMES[place.month - 1]} {place.year} · {photos.length} รูป
                    </small>
                    {place.story && <p>{place.story}</p>}
                  </header>
                )}
                {page?.rows.map((row) => (
                  <div key={row.key}>
                    {row.label && (
                      <h2 id={dayId(row.dayKey!)} className="sb-day" tabIndex={-1}>
                        {row.label}
                      </h2>
                    )}
                    <div className="sb-row" style={{ gap: GAP }}>
                      {row.items.map(({ photo, width, tilt, tape }) => (
                        <PhotoTile
                          key={photo.id}
                          photo={photo}
                          url={fullUrls[photo.id] ?? thumbUrls[photo.id]}
                          onOpen={onOpenPhoto}
                          className="sb-print"
                          style={{ width: width + PRINT_EDGE, rotate: `${tilt}deg` }}
                          frameStyle={{ height: row.height }}
                        >
                          <span aria-hidden className="sb-tape" style={{ left: `${tape.left}%`, rotate: `${tape.angle}deg` }} />
                          <span className="sb-label">{photo.caption || `รูปที่ ${numberOf.get(photo.id)}`}</span>
                        </PhotoTile>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
            <span aria-hidden className="sb-rings" />
          </div>
        ))}
      </div>
    </main>
  )
}

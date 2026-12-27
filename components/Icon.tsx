// ไอคอนเส้นชุดเดียวของทุกธีม ธีมกำหนดขนาดผ่านคลาส
const ICONS = {
  moon: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  plus: 'M12 4v16M4 12h16',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  note: 'M5 3h9l5 5v13H5ZM14 3v5h5M9 13h6m-6 4h6',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.8 12 21 12 21ZM14.500 9.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 1 1 5 0',
}

export type IconName = keyof typeof ICONS

export default function Icon({ name, className = 'th-ic' }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
      <path d={ICONS[name]} />
    </svg>
  )
}

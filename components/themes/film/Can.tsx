import { inkOn } from '@/lib/color'

const NO_COLOR = '#6d6156' // ปีที่ยังไม่มีสีปก
const BARS = [1, 2, 1, 1, 2.5, 1, 1.6]

// กลักฟิล์ม 35mm วาดจากกลักจริง: แกนหมุน ฝาโลหะพับขอบ ฉลากพิมพ์สีประจำปี และปากกลักที่ฟิล์มลอดออกมา
export default function Can({ year, color = NO_COLOR }: { year: number; color?: string }) {
  const id = `fm-can-${year}` // ไล่สีใน SVG อ้างด้วย id จึงต้องไม่ซ้ำกันทั้งหน้า
  const steel = `url(#${id}-steel)`

  return (
    <svg aria-hidden className="fm-can" viewBox="0 0 113 190">
      <defs>
        <linearGradient id={`${id}-wrap`}>
          <stop stopColor="#110c08" stopOpacity="0.65" />
          <stop offset="0.05" stopColor="#281c12" stopOpacity="0.29" />
          <stop offset="0.14" stopColor="#fff6df" stopOpacity="0.1" />
          <stop offset="0.25" stopColor="#fffbea" stopOpacity="0.24" />
          <stop offset="0.39" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.54" stopColor="#251c12" stopOpacity="0" />
          <stop offset="0.79" stopColor="#24150a" stopOpacity="0.18" />
          <stop offset="0.96" stopColor="#120e0b" stopOpacity="0.57" />
          <stop offset="1" stopColor="#080605" stopOpacity="0.76" />
        </linearGradient>
        <linearGradient id={`${id}-steel`}>
          <stop stopColor="#100f0f" />
          <stop offset="0.06" stopColor="#383633" />
          <stop offset="0.1" stopColor="#191918" />
          <stop offset="0.26" stopColor="#474642" />
          <stop offset="0.37" stopColor="#262626" />
          <stop offset="0.66" stopColor="#111112" />
          <stop offset="0.88" stopColor="#070708" />
          <stop offset="0.95" stopColor="#34312e" />
          <stop offset="1" stopColor="#111" />
        </linearGradient>
      </defs>
      <rect x="37" y="3" width="36" height="23" rx="2" fill={steel} />
      <ellipse cx="55" cy="4" rx="18" ry="3" fill="#343330" stroke="#111" />
      <ellipse cx="55" cy="4" rx="12" ry="2" fill="#090909" />
      <rect x="40" y="183" width="30" height="6" rx="2" fill={steel} />
      <rect x="4" y="25" width="102" height="154" fill="#191715" />

      <g transform="translate(4 176) rotate(-90)" fontWeight="700">
        <rect width="150" height="78" fill={color} />
        <g fill={inkOn(color)}>
          <text x="13" y="20" fontSize="13" letterSpacing="1.2">
            VELA
          </text>
          <text x="103" y="20" fontSize="12" letterSpacing="1">
            400
          </text>
          <text x="10" y="69" fontSize="58" textLength="126" lengthAdjust="spacingAndGlyphs">
            {year}
          </text>
        </g>
        <rect y="78" width="150" height="3" fill="#191715" />
        <rect y="82" width="150" height="20" fill="#f4e8cc" />
        <g transform="translate(0 85)" fill="#191715">
          {Array.from({ length: 28 }, (_, index) => (
            <rect key={index} x={11 + index * 3} width={BARS[index % BARS.length]} height="9" />
          ))}
          <text x="100" y="9" fontSize="9">
            36 EXP
          </text>
        </g>
      </g>
      <rect x="4" y="27" width="102" height="149" fill={`url(#${id}-wrap)`} />

      <rect x="100" y="30" width="13" height="143" rx="1" fill="#100f0e" />
      <rect x="101" y="32" width="4" height="139" fill="#37332f" />
      <rect x="106" y="33" width="2" height="137" fill="#080706" />
      <rect x="111" y="33" width="1" height="137" fill="#64574a" />
      {[16, 172].map((y) => (
        <g key={y} transform={`translate(0 ${y})`} fill="none">
          <path d="M1 2Q3 -1 55 -1T109 2V10Q107 14 55 14T1 10Z" fill={steel} stroke="#080808" strokeWidth="0.8" />
          <path d="M2 3Q56 7 108 3" stroke="#eee4ce" opacity="0.35" />
          <path d="M2 10Q56 15 108 10" stroke="#050505" strokeWidth="2" />
        </g>
      ))}
    </svg>
  )
}

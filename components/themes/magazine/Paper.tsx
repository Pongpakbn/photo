// ชิ้นส่วนของหน้ากระดาษที่ใช้หลายหน้าในธีมนิตยสาร

// ขอบกระดาษโค้งเข้าหาสัน ใช้คู่กับ clip-path: url(#mz-pages)
export function PageShape() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <clipPath id="mz-pages" clipPathUnits="objectBoundingBox">
        <path d="M0 .014C.16 .001 .4 -.008 .5 .022C.6 -.008 .84 .001 1 .014V.99C.84 .978 .6 .97 .5 1C.4 .97 .16 .978 0 .99Z" />
      </clipPath>
    </svg>
  )
}

// บรรทัดหัวหน้ากระดาษ
export function Folio({ left, right }: { left: string; right: string }) {
  return (
    <p className="mz-folio">
      <span>{left}</span>
      <span>{right}</span>
    </p>
  )
}

const BARS = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2]

export function Barcode({ year }: { year: number }) {
  return (
    <svg aria-hidden className="mz-barcode" viewBox="0 0 50 36">
      <rect width="50" height="36" fill="#fff" />
      {BARS.map((width, index) => (
        <rect key={index} x={5 + BARS.slice(0, index).reduce((sum, bar) => sum + bar * 0.75 + 0.75, 0)} y="4" width={width * 0.75} height="21" fill="#111" />
      ))}
      <text x="25" y="33" fontSize="7" textAnchor="middle" fill="#111" letterSpacing="1.6">
        {year}
      </text>
    </svg>
  )
}

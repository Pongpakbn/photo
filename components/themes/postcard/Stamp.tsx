import { countLetters } from '@/lib/thai-date'

// ตราประทับไปรษณีย์ ของตกแต่งล้วน ชื่อที่กับวันที่เป็นบรรทัดตรง (ตัวหนังสือโค้งทำให้สระบนล่างของไทยเพี้ยน)
export default function Stamp({ name, date }: { name: string; date: string }) {
  // ชื่อยาวย่อตัวลงให้อยู่ในวงใน (กว้างราว 90 หน่วย)
  const size = Math.min(20, 140 / countLetters(name))

  return (
    <svg aria-hidden className="pc-stamp" viewBox="0 0 170 120">
      <circle cx="110" cy="60" r="56" fill="var(--color-print)" fillOpacity="0.9" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="110" cy="60" r="50" fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <path d="M2 42q12-8 24 0t24 0M2 60q12-8 24 0t24 0M2 78q12-8 24 0t24 0" fill="none" stroke="currentColor" strokeWidth="2" />
      <g fill="currentColor" textAnchor="middle">
        <text x="110" y="57" fontSize={size}>
          {name}
        </text>
        <path d="M76 66h68" stroke="currentColor" />
        <text x="110" y="85" fontSize="12">
          {date}
        </text>
      </g>
    </svg>
  )
}

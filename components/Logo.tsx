// โลโก้ Snapsake: รูปถ่ายหน้ายิ้มเป็นตัว a ตัวแรกของชื่อ ตัวอักษรที่เหลือวาดจากกรอบรูปมุมมนทรงเดียวกัน
// สีชื่อกับตามาจาก --color-logo ธีมพื้นมืดเปลี่ยนค่านี้ ไอคอนแท็บกับไอคอนแอปใช้หน้าเดียวกัน
const LETTERS: [x: number, path: string][] = [
  [0, 'M68 -35Q59 -42 45 -42H30A30 30 0 0 0 30 18H42A30 30 0 0 1 42 78H24Q10 78 0 70'],
  [109, 'M0 78V0H35A27 27 0 0 1 62 27V78'], // ถัดจากตัวนี้คือหน้า
  [352.44, 'M0 78V0H35A27 27 0 0 1 62 27V51A27 27 0 0 1 35 78H0V114'],
  [451.44, 'M54 4Q47 0 38 0H20.5A19.5 19.5 0 0 0 20.5 39H36.5A19.5 19.5 0 0 1 36.5 78H18Q8 78 0 73'],
  [544.44, 'M62 0V78H27A27 27 0 0 1 0 51V27A27 27 0 0 1 27 0Z'],
  [643.44, 'M0 -42V78M53 0L2 45M23 28L57 78'],
  [736.44, 'M2 40H62V27A27 27 0 0 0 35 0H27A27 27 0 0 0 0 27V51A27 27 0 0 0 27 78H48Q55 78 60 76'],
]

// isShort: จอแคบกว่า 1024px เหลือเฉพาะรูปหน้ายิ้ม ใช้ในแถบหัวที่มีปุ่มกลับ
export default function Logo({ isShort = false }: { isShort?: boolean }) {
  const logo = (
    <svg role="img" aria-label="Snapsake" viewBox="-17 -59 832 190" fill="none" strokeLinecap="round" strokeLinejoin="round" className="logo">
      <g stroke="currentColor" strokeWidth="31">
        {LETTERS.map(([x, path]) => (
          <path key={x} transform={`translate(${x} 0)`} d={path} />
        ))}
      </g>
      <g transform="translate(198.5 -27) scale(1.12) rotate(-8 50 55)">
        <path d="M86 60V88Q86 103 103 103" stroke="#e2442f" strokeWidth="24" />
        <rect width="100" height="112" rx="23" fill="#e2442f" />
        <rect x="12" y="12" width="76" height="51" rx="12" fill="#ffd9a8" />
        <path d="M35 30V44M65 30V44" stroke="currentColor" strokeWidth="13" />
        <path d="M25 77Q50 105 75 77" stroke="#fff9ec" strokeWidth="13" />
      </g>
    </svg>
  )
  return isShort ? <span className="logo-short">{logo}</span> : logo
}

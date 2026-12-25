// randomUUID ใช้ได้เฉพาะ https กับ localhost เปิดจากมือถือผ่าน IP ในวง Wi-Fi ต้องใช้ทางสำรอง
export function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

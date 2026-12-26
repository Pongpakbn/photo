// การนำเข้าใช้ค่าที่ใหม่กว่า การแก้ในเครื่องจึงต้องได้ค่ามากกว่าของเดิมเสมอ
// แม้ของเดิมมาจากเครื่องที่นาฬิกาเร็วกว่า
export function nextUpdatedAt(previous: number | undefined, now: number): number {
  return previous === undefined ? now : Math.max(now, previous + 1)
}

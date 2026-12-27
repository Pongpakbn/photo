// เส้นเวลาของฉากฉายรูป เป็น pure function ธีมสร้างเส้นเวลา ส่วนกลางเดินนาฬิกาบนเส้นนั้น
// หน่วยเป็นวินาที ทุกอย่างบนจอคำนวณจากเวลา การหยุด ข้าม และย้อนคือการเปลี่ยนเวลาเท่านั้น

export type Segment = {
  kind: 'intro' | 'title' | 'photo' | 'wide' | 'end'
  slide?: number // ลำดับรูปในชุด มีเมื่อช่วงนี้ต้องมีรูปนั้นก่อนจึงเล่นได้
  at: number // เวลาเริ่มช่วง
  go: number // เวลาที่กระโดดไปเมื่อกดข้าม ต้องอยู่ในช่วงนี้ (at <= go < at + duration)
  duration: number // ต้องมากกว่าก้าวนาฬิกาหนึ่งครั้งที่ความเร็วสูงสุด (MAX_STEP คูณค่ามากสุดใน SPEEDS)
}
export type Timeline = { segments: Segment[]; total: number } // ช่วงต่อกันไม่มีรู เริ่มที่ 0 และมีอย่างน้อยหนึ่งช่วง

export type SlideState = 'ready' | 'waiting' | 'missing' // รูปพร้อมวาด, ยังโหลดอยู่, ถูกลบไปแล้ว

export const MAX_STEP = 0.05 // เฟรมที่มาช้าไม่ทำให้เวลากระโดด
const RESTART_AFTER = 1.4 // กดย้อนหลังผ่านจุดเริ่มเกินเท่านี้ เริ่มช่วงเดิมใหม่
const EDGE = 0.001

// ต่อช่วงตามลำดับ ใช้กับฉากที่รู้แค่ความยาวของแต่ละช่วง
export function toTimeline(parts: Pick<Segment, 'kind' | 'slide' | 'duration'>[]): Timeline {
  let total = 0
  const segments = parts.map((part) => {
    const at = total
    total += part.duration
    return { ...part, at, go: at }
  })
  return { segments, total }
}

export function segmentAt({ segments }: Timeline, time: number): number {
  let low = 0
  let high = segments.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (segments[middle].at <= time) low = middle
    else high = middle - 1
  }
  return low
}

// รูปที่ถือว่ากำลังดูอยู่ ช่วงที่ไม่มีรูปของตัวเอง: การ์ดชื่อนับรูปถัดไป ภาพรวมกับฉากจบนับรูปที่เพิ่งผ่าน
export function slideAt({ segments }: Timeline, index: number): number {
  const { kind, slide } = segments[index]
  if (slide !== undefined) return slide
  const after = segments.slice(index + 1).find((segment) => segment.slide !== undefined)?.slide
  const before = segments.slice(0, index).findLast((segment) => segment.slide !== undefined)?.slide
  return (kind === 'wide' || kind === 'end' ? (before ?? after) : (after ?? before)) ?? 0
}

export function timeOfSlide({ segments }: Timeline, slide: number): number {
  return segments.find((segment) => segment.slide === slide)?.go ?? 0
}

// เดินนาฬิกาหนึ่งก้าว รูปยังไม่มาให้หยุดรอก่อนถึงช่วงนั้น รูปที่ถูกลบข้ามไป
export function advance(timeline: Timeline, time: number, seconds: number, stateOf: (slide: number) => SlideState, speed = 1): number {
  const { segments, total } = timeline
  if (time >= total) return total
  const stateAt = (index: number) => {
    const { slide } = segments[index]
    return slide === undefined ? 'ready' : stateOf(slide)
  }
  const firstPresent = (index: number) => {
    let next = index
    while (next < segments.length && stateAt(next) === 'missing') next += 1
    return next
  }
  const skipFrom = (index: number) => segments[firstPresent(index)]?.at ?? total

  const index = segmentAt(timeline, time)
  if (stateAt(index) === 'missing') return skipFrom(index)
  if (stateAt(index) === 'waiting') return time
  const next = Math.min(total, time + Math.min(seconds, MAX_STEP) * speed)
  const following = segments[index + 1]
  if (!following || next < following.at) return next
  const arriving = firstPresent(index + 1) // ช่วงถัดไปจริงๆ หลังข้ามรูปที่ถูกลบ
  if (arriving < segments.length && stateAt(arriving) === 'waiting') return Math.max(time, following.at - EDGE)
  return arriving === index + 1 ? next : skipFrom(index + 1)
}

// กดข้ามหรือย้อน คืนเวลาใหม่ เท่ากับ total คือจบ
export function stepTime(timeline: Timeline, time: number, direction: -1 | 1, isMissing: (slide: number) => boolean): number {
  const { segments, total } = timeline
  const isGone = ({ slide }: Segment) => slide !== undefined && isMissing(slide)
  if (direction === 1) {
    if (time >= total) return total
    return segments.slice(segmentAt(timeline, time) + 1).find((segment) => !isGone(segment))?.go ?? total
  }
  // จบแล้วย้อนกลับไปรูปสุดท้าย ไม่เล่นฉากจบซ้ำ
  if (time >= total) {
    const last = segments.findLast((segment) => segment.slide !== undefined && !isGone(segment))
    return (last ?? segments[segments.length - 1]).go
  }
  const index = segmentAt(timeline, time)
  const current = segments[index]
  if (time - current.go > RESTART_AFTER) return current.go
  return segments.slice(0, index).findLast((segment) => !isGone(segment))?.go ?? current.go
}

// เส้นเวลาเปลี่ยน (เปิดปิดโน้ต หรือสลับฉาก) ให้อยู่ที่ช่วงเดิม ไม่มีช่วงแบบเดียวกันให้อยู่ที่รูปเดิม
export function sameMoment(from: Timeline, to: Timeline, time: number): number {
  if (time >= from.total) return to.total
  const index = segmentAt(from, time)
  const { kind, slide } = from.segments[index]
  const isAlike = (segment: Segment) => segment.kind === kind && segment.slide === slide
  const nth = from.segments.slice(0, index).filter(isAlike).length
  return to.segments.filter(isAlike)[nth]?.go ?? timeOfSlide(to, slideAt(from, index))
}

// รูปที่ต้องถือไว้เมื่อดูรูปที่ current: รูปเต็มเฉพาะใบที่เห็นกับใบข้างๆ รูปย่อล่วงหน้า 6 ใบ
export function imageWindow(current: number, count: number): { full: number[]; thumbs: number[] } {
  const range = (from: number, to: number) => {
    const start = Math.max(0, from)
    return Array.from({ length: Math.max(0, Math.min(count - 1, to) - start + 1) }, (_, offset) => start + offset)
  }
  return { full: range(current - 1, current + 1), thumbs: range(current - 2, current + 6) }
}

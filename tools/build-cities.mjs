// สร้าง public/cities.json จาก Wikidata (CC0): node tools/build-cities.mjs <โฟลเดอร์เก็บข้อมูลดิบนอก repo>
// แถวละ [ชื่อไทย, lat, lng, ประชากร] ถ้ามีข้อมูลดิบอยู่แล้วในโฟลเดอร์จะไม่ดึงใหม่
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const rawDir = process.argv[2]
if (!rawDir) throw new Error('บอกโฟลเดอร์เก็บข้อมูลดิบด้วย')
mkdirSync(rawDir, { recursive: true })

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const idOf = (binding) => binding.value.split('/').pop()

async function query(text, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { 'User-Agent': 'snapsake-city-list/1.0', Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ query: text }),
      })
      if (!response.ok) throw new Error(`http ${response.status}`)
      return (await response.json()).results.bindings
    } catch (error) {
      if (attempt >= tries) throw error
      await sleep(attempt * 10000)
    }
  }
}

async function cached(name, fetchData) {
  const path = `${rawDir}/${name}.json`
  if (existsSync(path)) return JSON.parse(readFileSync(path, 'utf8'))
  const data = await fetchData()
  writeFileSync(path, JSON.stringify(data))
  return data
}

// คิวรีก้อนเดียวหมดเวลา จึงดึงทีละชุดของชนิด ชุดไหนไม่ผ่านแบ่งครึ่งแล้วลองใหม่
async function fetchPlaces() {
  const classesOf = async (root) => (await query(`SELECT DISTINCT ?k WHERE { ?k wdt:P279* wd:${root} }`)).map((row) => idOf(row.k))
  // city, town, municipality of Japan และอำเภอของไทย
  const classes = [...new Set([...(await classesOf('Q515')), ...(await classesOf('Q3957')), ...(await classesOf('Q1054813')), 'Q475061'])]
  const places = new Map()

  async function fetchBatch(batch) {
    const values = batch.map((id) => `wd:${id}`).join(' ')
    let found
    try {
      found = await query(
        `SELECT ?c ?k ?th ?coord WHERE { VALUES ?k { ${values} } ?c wdt:P31 ?k ; wdt:P625 ?coord ; rdfs:label ?th . FILTER(LANG(?th)='th') MINUS { ?c wdt:P576 [] } }`,
        batch.length > 1 ? 1 : 4,
      )
    } catch (error) {
      if (batch.length === 1) throw error
      const half = Math.ceil(batch.length / 2)
      await fetchBatch(batch.slice(0, half))
      await fetchBatch(batch.slice(half))
      return
    }
    for (const row of found) {
      const id = idOf(row.c)
      const place = places.get(id) ?? { id, th: row.th.value, coord: row.coord.value, classes: [] }
      if (!place.classes.includes(idOf(row.k))) place.classes.push(idOf(row.k))
      places.set(id, place)
    }
    await sleep(500)
  }

  for (let i = 0; i < classes.length; i += 40) await fetchBatch(classes.slice(i, i + 40))

  const ids = [...places.keys()]
  for (let i = 0; i < ids.length; i += 1000) {
    const values = ids.slice(i, i + 1000).map((id) => `wd:${id}`).join(' ')
    const found = await query(`SELECT ?c (MAX(?n) AS ?pop) WHERE { VALUES ?c { ${values} } ?c wdt:P1082 ?n } GROUP BY ?c`)
    for (const row of found) {
      const pop = Math.round(Number(row.pop?.value))
      if (pop >= 0) places.get(idOf(row.c)).pop = pop // ค่าที่ไม่ใช่ตัวเลขถือว่าไม่มี
    }
    await sleep(500)
  }
  return [...places.values()]
}

const places = await cached('places', fetchPlaces)
const provinces = new Set(
  (await cached('provinces', async () => (await query(`SELECT ?th WHERE { ?c wdt:P31 wd:Q50198 ; rdfs:label ?th FILTER(LANG(?th)='th') }`)).map((row) => row.th.value)))
    .map((name) => name.replace(/^จังหวัด/, '')),
)

const SPECIAL_WARD = 'Q5327704' // เขตในโตเกียว ให้ได้ชื่อ "โตเกียว" แทน
// เมืองโบราณ เมืองสมัยโรมัน เมืองหาย กำแพงเมืองหลวงเก่า และอดีตเมืองหลวงญี่ปุ่น ตัดเฉพาะที่ไม่มีชนิดอื่นเลย
const HISTORICAL = new Set(['Q15661340', 'Q2202509', 'Q2974842', 'Q11643523', 'Q1025961'])

const isInThailand = (lat, lng) => lat > 5.6 && lat < 20.5 && lng > 97.3 && lng < 105.7

// ชื่อใน Wikidata มีคำนำหน้าแบบราชการ ตัดให้เหลือชื่อที่คนเรียกกัน
function shortName(label, inThailand) {
  const name = label.replace(/\s*\([^)]*\)/g, '').split(',')[0].trim()
  const capital = name.match(/^อำเภอเมือง(.+)$/) // อำเภอเมืองของจังหวัด หรืออำเภอที่ชื่อขึ้นต้นด้วย "เมือง"
  if (capital) return provinces.has(capital[1].trim()) ? capital[1].trim() : `เมือง${capital[1]}`
  if (name === 'เมืองพัทยา') return 'พัทยา'
  const bare = name.replace(/^(เทศบาลนคร|เทศบาลเมือง|เทศบาลตำบล|เทศบาล|จังหวัด|อำเภอ|ตำบล|หมู่บ้าน|ประเทศ)/, '').trim()
  // "เทศบาลนครศรีธรรมราช" คือจังหวัดนครศรีธรรมราช
  if (!provinces.has(bare) && provinces.has(`นคร${bare}`) && name.startsWith('เทศบาลนคร')) return `นคร${bare}`
  return inThailand ? bare : bare.replace(/^นคร(?!หลวง)/, '')
}

// กฎเดียวกับ isValidPlaceName ใน lib/backup-format.ts (เทสต์ lib/cities-data.test.ts ตรวจซ้ำ)
const fitsNameField = (name) => /[\u0E00-\u0E7F]/.test(name) && name.length <= 30 && name.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length <= 14

const round = (value) => Math.round(value * 1e4) / 1e4

const rows = []
for (const { th, coord, classes, pop = 0 } of places) {
  if (classes.includes(SPECIAL_WARD) || classes.every((id) => HISTORICAL.has(id))) continue
  const point = coord.match(/^Point\((\S+) (\S+)\)$/) // ข้ามพิกัดบนดาวดวงอื่น
  if (!point) continue
  const lat = round(Number(point[2]))
  const lng = round(Number(point[1]))
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) continue
  const name = shortName(th, isInThailand(lat, lng))
  if (name.startsWith('เขต') || !fitsNameField(name)) continue
  rows.push([name, lat, lng, pop])
}

// ชื่อเดียวกันใกล้กัน (อำเภอกับเทศบาล) เก็บแถวที่ประชากรมากกว่า
const isNear = (a, b) => Math.abs(a[1] - b[1]) < 0.3 && Math.abs(a[2] - b[2]) < 0.3
const kept = new Map()
for (const row of rows.sort((a, b) => b[3] - a[3] || a[0].localeCompare(b[0]) || a[1] - b[1] || a[2] - b[2])) {
  const same = kept.get(row[0]) ?? []
  if (!same.some((other) => isNear(row, other))) kept.set(row[0], [...same, row])
}

const output = [...kept.values()].flat()
writeFileSync(new URL('../public/cities.json', import.meta.url), `[\n${output.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`)
console.log(`เขียน ${output.length} แห่งจาก ${places.length}`)

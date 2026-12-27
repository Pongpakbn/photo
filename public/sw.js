// Service Worker แบบเบาสำหรับเปิดดูสมุดตอนไม่มีเน็ต
// แยกแคชระหว่างไฟล์ static, หน้า HTML และ RSC payload เพื่อไม่ให้ปนกัน
const ASSET_CACHE = 'year-book-assets-v1'
const PAGE_CACHE = 'year-book-pages-v1'
const RSC_CACHE = 'year-book-rsc-v1'
const ACTIVE_CACHES = [ASSET_CACHE, PAGE_CACHE, RSC_CACHE]

const PRECACHE_PAGES = ['/', '/book', '/add']
// ภาพตัวอย่างธีมกับไอคอนชื่อไฟล์เดิมเสมอ เปลี่ยนภาพใหม่แล้วต้องแก้วันที่ตรงนี้ เบราว์เซอร์จึงติดตั้งไฟล์นี้ใหม่และเก็บภาพใหม่ทับของเก่า: 2026-12-27 รอบ F สามธีมใหม่
// cities.json (tools/build-cities.mjs) สร้างใหม่แล้วแก้วันที่นี้เหมือนกัน: 2026-12-27
const PRECACHE_ASSETS = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/themes/classic.webp', '/themes/polaroid.webp', '/themes/timeline.webp', '/themes/film.webp', '/themes/postcard.webp', '/themes/scrapbook.webp', '/themes/magazine.webp', '/themes/minimal.webp', '/cities.json']

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(PAGE_CACHE).then((cache) => cache.addAll(PRECACHE_PAGES)),
      caches.open(ASSET_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS)),
    ]).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !ACTIVE_CACHES.includes(key)).map((key) => caches.delete(key))))
      .then(dropQueryEntries)
      .then(() => self.clients.claim()),
  )
})

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/cities.json' ||
    pathname === '/icon.png' ||
    pathname === '/apple-icon.png' ||
    pathname.startsWith('/icon-') ||
    pathname.startsWith('/themes/')
  )
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

// ค่าที่หน้าอ่านจาก URL เองฝั่งเบราว์เซอร์ HTML จึงเหมือนกันทุกค่า
const CLIENT_PARAMS = ['photo', 'm', 'compare', 'country', 'year', 'month', 'id']
const hasClientParam = (url) => CLIENT_PARAMS.some((name) => url.searchParams.has(name))

// หน้าหนึ่งเก็บครั้งเดียว ไม่ว่าเปิดด้วย query แบบไหน
function pageKey(href) {
  const url = new URL(href)
  for (const name of CLIENT_PARAMS) url.searchParams.delete(name)
  url.hash = ''
  return url.href
}

async function putPage(cache, href, response) {
  const contentType = response.headers.get('content-type') || ''
  if (response.ok && !response.redirected && contentType.includes('text/html')) await cache.put(pageKey(href), response)
}

// กดลิงก์ในแอปไม่ได้โหลดหน้า HTML หน้าเว็บจึงส่ง URL ที่กำลังเปิดมาให้เก็บเอง
async function cachePage(href) {
  if (new URL(href).origin !== self.location.origin) return
  try {
    const response = await fetch(pageKey(href), { headers: { Accept: 'text/html' } })
    await putPage(await caches.open(PAGE_CACHE), href, response)
  } catch {
    // ไม่มีเน็ต ใช้ของที่เก็บไว้เดิม
  }
}

// รุ่นก่อนเก็บแยกตาม query ย้ายมาใช้กุญแจเดียว หน้าที่เคยเปิดออฟไลน์ได้จะได้ยังเปิดได้
async function dropQueryEntries() {
  const pages = await caches.open(PAGE_CACHE)
  for (const request of await pages.keys()) {
    if (!hasClientParam(new URL(request.url))) continue
    const key = pageKey(request.url)
    if (!(await pages.match(key, { ignoreVary: true }))) await pages.put(key, await pages.match(request, { ignoreVary: true }))
    await pages.delete(request, { ignoreVary: true })
  }
  const payloads = await caches.open(RSC_CACHE)
  for (const request of await payloads.keys()) {
    if (new URL(request.url).searchParams.has('photo')) await payloads.delete(request, { ignoreVary: true })
  }
}

// ไฟล์ที่โหลดก่อน Service Worker เริ่มทำงานไม่ผ่าน fetch ข้างล่าง หน้าเว็บจึงส่งรายชื่อมาให้เก็บ
async function cacheAssets(urls) {
  const cache = await caches.open(ASSET_CACHE)
  await Promise.all(
    urls.map(async (href) => {
      const url = new URL(href)
      if (url.origin !== self.location.origin || !url.pathname.startsWith('/_next/static/')) return
      if (!(await cache.match(href))) await cache.add(href).catch(() => {})
    }),
  )
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'cache-page') event.waitUntil(cachePage(event.data.url))
  if (event.data?.type === 'cache-assets') event.waitUntil(cacheAssets(event.data.urls))
})

async function pageNetworkFirst(request) {
  const cache = await caches.open(PAGE_CACHE)
  try {
    const response = await fetch(request)
    putPage(cache, request.url, response.clone()).catch(() => {})
    return response
  } catch {
    const cached = await cache.match(pageKey(request.url), { ignoreVary: true })
    if (cached) return cached
    throw new Error('offline')
  }
}

async function rscNetworkFirst(request) {
  const cache = await caches.open(RSC_CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    throw new Error('offline')
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(pageNetworkFirst(request))
    return
  }

  // RSC ของลิงก์ ?photo= ไม่เก็บ ออฟไลน์แล้ว Next จะโหลดทั้งหน้าแทน ซึ่งได้หน้าที่เก็บไว้ข้างบน
  if (request.headers.get('RSC') === '1' && !url.searchParams.has('photo')) {
    event.respondWith(rscNetworkFirst(request))
  }
})

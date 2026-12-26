// Service Worker แบบเบาสำหรับเปิดดูสมุดตอนไม่มีเน็ต
// แยกแคชระหว่างไฟล์ static, หน้า HTML และ RSC payload เพื่อไม่ให้ปนกัน
const ASSET_CACHE = 'year-book-assets-v1'
const PAGE_CACHE = 'year-book-pages-v1'
const RSC_CACHE = 'year-book-rsc-v1'
const ACTIVE_CACHES = [ASSET_CACHE, PAGE_CACHE, RSC_CACHE]

const PRECACHE_PAGES = ['/', '/add']
const PRECACHE_ASSETS = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/themes/classic.webp', '/themes/polaroid.webp']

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
      .then(() => self.clients.claim()),
  )
})

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname === '/manifest.webmanifest' ||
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

// ลิงก์ ?photo= เปลี่ยนไปตามรูปของวัน ออฟไลน์ใช้หน้าของสถานที่เดียวกันที่เก็บไว้แล้วได้ เพราะหน้าอ่านค่าจาก URL เอง
function matchWithoutPhoto(cache, href) {
  const url = new URL(href)
  if (!url.searchParams.has('photo')) return
  url.searchParams.delete('photo')
  return cache.match(url.href, { ignoreVary: true })
}

async function networkFirst(request, cacheName, requireHtml) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    const contentType = response.headers.get('content-type') || ''
    if (response.ok && (!requireHtml || contentType.includes('text/html'))) {
      cache.put(request, response.clone())
    }
    return response
  } catch {
    const cached = (await cache.match(request)) || (requireHtml && (await matchWithoutPhoto(cache, request.url)))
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
    event.respondWith(networkFirst(request, PAGE_CACHE, true))
    return
  }

  if (request.headers.get('RSC') === '1') {
    event.respondWith(networkFirst(request, RSC_CACHE, false))
  }
})

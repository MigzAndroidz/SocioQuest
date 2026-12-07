/* SocioQuest Lightweight Offline Service Worker (v1) */
const CACHE_NAME = 'socioquest-shell-v3'

const PRECACHE_URLS = [
  '/',
  '/play',
  '/vs-ai',
  '/multiplayer',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/assets/branding/socioquest-logo-master.jpg',
  '/assets/branding/compass-watermark.svg',
  '/assets/branding/archipelago-watermark.svg',
  '/assets/branding/cover/welcome-640.avif',
  '/assets/branding/cover/welcome-960.avif',
  '/assets/branding/cover/welcome-1280.avif',
  '/assets/branding/cover/welcome-1920.avif',
  '/assets/branding/cover/welcome-640.webp',
  '/assets/branding/cover/welcome-960.webp',
  '/assets/branding/cover/welcome-1280.webp',
  '/assets/branding/cover/welcome-1920.webp',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  )
})

function shouldBypassRequest(request, url) {
  if (request.method !== 'GET') return true
  if (url.origin !== self.location.origin) return true
  if (
    url.hostname.includes('supabase.co') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/realtime/') ||
    url.pathname.startsWith('/gradebook')
  ) {
    return true
  }
  return false
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (shouldBypassRequest(request, url)) {
    return
  }

  // Navigation requests: network-first, fall back to cached page or '/'
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          if (cached) return cached
          const homeFallback = await caches.match('/')
          return homeFallback || Response.error()
        })
    )
    return
  }

  // Static Next.js & branding assets: cache-first with background refresh
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/assets/')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          })
          .catch(() => cached)

        return cached || networkFetch
      })
    )
    return
  }

  // Other same-origin GET assets: network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request))
  )
})

/**
 * ───────────────────── سرویس‌ورکر ریاضی‌یار ─────────────────────
 * هدف: برنامه بعد از یک بار باز شدن، بدون اینترنت هم کار کند.
 *
 * استراتژی‌ها:
 *   ۱) ناوبری (index.html)  → شبکه اول، در نبود شبکه از کش
 *      اگر نسخهٔ تازه بیاید، کاربر بدون «گیر کردن روی کش» آن را می‌گیرد.
 *   ۲) فایل‌های /assets/ با هش در نام → کش اول (تغییرناپذیرند)
 *   ۳) بقیهٔ درخواست‌های هم‌مبدأ → کش اول با به‌روزرسانی پس‌زمینه‌ای
 *
 * ⚠️ هنگام تغییر این فایل، CACHE_VERSION را بالا ببر؛ وگرنه مرورگر
 * نسخهٔ قدیمی را نگه می‌دارد.
 * ─────────────────────────────────────────────────────────────────
 */

const CACHE_VERSION = 'v13'
const CACHE_NAME = `riazi-yar-${CACHE_VERSION}`

/** پرونده‌های پایه که در نصب کش می‌شوند. بقیه با اولین بازدید می‌آیند. */
const PRECACHE = ['./', './index.html']
/** کلید ثابت برای پوستهٔ برنامه — همهٔ آدرس‌ها به همین یک صفحه می‌رسند. */
const SHELL_URL = new URL('./index.html', self.location.href).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE.map((p) => new URL(p, self.location.href).href)))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  // فقط دارایی‌های همین سایت؛ درخواست‌های بیرونی دست‌نخورده می‌مانند.
  if (url.origin !== self.location.origin) return

  // ۱) ناوبری: شبکه اول
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((c) => c.put(SHELL_URL, copy))
          return res
        })
        .catch(() =>
          caches
            .match(SHELL_URL, { ignoreSearch: true })
            .then((hit) => hit || caches.match(new URL('./', self.location.href).href, { ignoreSearch: true })),
        ),
    )
    return
  }

  // ۲) دارایی‌های نسخه‌دار: کش اول
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(CACHE_NAME).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  // ۳) بقیه: کش اول با به‌روزرسانی پس‌زمینه‌ای
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((c) => c.put(req, copy))
          }
          return res
        })
        .catch(() => hit)
      return hit || network
    }),
  )
})

/** پیام از سمت صفحه برای فعال‌سازی فوری نسخهٔ تازه. */
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting()
})

/**
 * ─────────────── ثبت سرویس‌ورکر و وضعیت آفلاین ───────────────
 * ثبت فقط در نسخهٔ ساخته‌شده انجام می‌شود؛ در محیط توسعه سرویس‌ورکر
 * کش‌های قدیمی می‌سازد و کار توسعه را خراب می‌کند.
 * مسیر نسبی (`./sw.js`) تا هم در ریشه و هم زیر /<repo>/ کار کند.
 * ─────────────────────────────────────────────────────────────
 */

import { useSyncExternalStore } from 'react'

export type OfflineStatus = 'unsupported' | 'installing' | 'ready' | 'failed' | 'dev'

let status: OfflineStatus = 'installing'
const listeners = new Set<() => void>()

function set(next: OfflineStatus) {
  status = next
  listeners.forEach((l) => l())
}

export function getOfflineStatus(): OfflineStatus {
  return status
}

export function subscribeOffline(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function registerServiceWorker() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return

  if (!('serviceWorker' in navigator)) {
    set('unsupported')
    return
  }
  // در dev، vite سرور ماژول‌ها را بدون هش سرو می‌کند؛ کش کردنش گیج‌کننده است.
  if (import.meta.env.DEV) {
    set('dev')
    return
  }

  const swUrl = new URL('sw.js', document.baseURI).href

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(swUrl, { scope: './' })
      .then(() => set('ready'))
      .catch(() => set('failed'))
  })

  navigator.serviceWorker.addEventListener('controllerchange', () => set('ready'))
}

/** قلاب React برای نمایش وضعیت آفلاین در رابط کاربر. */
export function useOffline(): OfflineStatus {
  return useSyncExternalStore(subscribeOffline, getOfflineStatus, () => 'installing' as OfflineStatus)
}

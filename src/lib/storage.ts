import { useEffect, useRef, useState } from 'react'

/**
 * ─────────────────── ذخیره‌سازی محلی با یک قاعده ───────────────────
 * همهٔ چیزهای شخصی روی همین دستگاه می‌مانند. این ماژول تنها جایی است که
 * `localStorage` خوانده و نوشته می‌شود تا کلیدها پراکنده نشوند و هیچ
 * صفحه‌ای کلید دلخواه نسازد.
 *
 * قاعدهٔ حریم خصوصی: هیچ‌چیز هویتی (نام واقعی، شماره، نشانی، کد ملی)
 * اینجا نوشته نمی‌شود؛ فقط نام مستعار اختیاری و دادهٔ آموزشی.
 * ────────────────────────────────────────────────────────────────────
 */

export const STORAGE = {
  prefs: 'ryn:prefs:v1',
  checks: 'ryn:checks:v1',
  progress: 'ryn:progress:v1',
  examActive: 'ryn:exam-active:v1',
  examHistory: 'ryn:exam-history:v1',
  notes: 'ryn:notes:v1',
  /* ویژگی‌های تازهٔ سامانه */
  profile: 'ryn:profile:v1',
  study: 'ryn:study:v1',
  planner: 'ryn:planner:v1',
  lab: 'ryn:lab:v1',
  tutor: 'ryn:tutor:v1',
  assistant: 'ryn:assistant:v1',
  llm: 'ryn:llm:v1',
  submissions: 'ryn:submissions:v1',
  reader: 'ryn:reader:v1',
  games: 'ryn:games:v1',
  calendar: 'ryn:calendar:v1',
} as const

export function readValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeValue(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* حافظه پر است یا دسترسی نیست — بی‌صدا رد شو؛ دادهٔ آموزشی حیاتی نیست. */
  }
}

/**
 * حالت همگام با حافظهٔ محلی. برای هر بخش تازه یک خط، نه یک بارخانهٔ جدا.
 */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    /* اگر دادهٔ ذخیره‌شده از جنس مورد انتظار نباشد (فایل دست‌کاری‌شده یا
       نسخهٔ قدیمی)، به مقدار آغازین و سالم برمی‌گردیم تا هیچ صفحه‌ای با
       مقدار غلط نشکند. */
    const stored = readValue<T>(key, initial)
    return sameShape(stored, initial) ? stored : initial
  })
  const initialRef = useRef(initial)
  initialRef.current = initial
  useEffect(() => {
    writeValue(key, value)
  }, [key, value])
  /* همگام‌سازی میان تب‌ها: اگر تب دیگری همین کلید را عوض کرد، بخوان. */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return
      const next = readValue<T>(key, initialRef.current)
      setValue(sameShape(next, initialRef.current) ? next : initialRef.current)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])
  return [value, setValue] as const
}

/**
 * آیا مقدار ذخیره‌شده هم‌جنس مقدار آغازین است؟ برای آرایه فقط آرایه بودن
 * بررسی می‌شود، برای شیء فقط شیء بودن؛ برای عدد/رشته دقیق‌تر.
 */
export function sameShape(value: unknown, sample: unknown): boolean {
  if (Array.isArray(sample)) return Array.isArray(value)
  const t = typeof sample
  if (t === 'number') return typeof value === 'number' && Number.isFinite(value)
  if (t === 'string') return typeof value === 'string'
  if (t === 'boolean') return typeof value === 'boolean'
  if (sample && t === 'object') return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  return true
}

/** تاریخ امروز به شکل YYYY-MM-DD، برای کلیدهای روزانه. */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

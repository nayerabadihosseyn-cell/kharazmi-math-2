import { useEffect, useState } from 'react'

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
  const [value, setValue] = useState<T>(() => readValue(key, initial))
  useEffect(() => {
    writeValue(key, value)
  }, [key, value])
  return [value, setValue] as const
}

/** تاریخ امروز به شکل YYYY-MM-DD، برای کلیدهای روزانه. */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

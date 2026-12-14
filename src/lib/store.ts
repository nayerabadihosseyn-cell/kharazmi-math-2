/**
 * لایهٔ ذخیره‌سازی.
 * پیش‌فرض: localStorage (حالت نمایشی، بدون نیاز به سرور).
 * اگر Supabase تنظیم شود، همگام‌سازی از طریق src/lib/supabase.ts فعال می‌شود.
 */

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return fallback
    // ادغام کم‌عمق برای سازگاری با نسخه‌های قدیمی‌تر
    if (Array.isArray(fallback) || typeof fallback !== 'object') return parsed as T
    return { ...(fallback as object), ...(parsed as object) } as T
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* سهمیهٔ حافظه پر شده — بی‌صدا رد می‌شویم */
  }
}

export function clear(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

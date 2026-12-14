/**
 * پل هوش مصنوعی.
 * ⛔ هرگز کلید API در کد سمت مرورگر قرار نمی‌گیرد.
 * درخواست‌ها باید از یک Edge Function (Supabase) با کلید سمت سرور عبور کنند.
 */
export const AI_ENABLED = Boolean(import.meta.env.VITE_AI_PROXY_URL)
export const AI_PROXY_URL: string | undefined = import.meta.env.VITE_AI_PROXY_URL
export const AI_PROVIDER_LABEL = (import.meta.env.VITE_AI_PROVIDER as string) || 'سرویس امن سمت سرور'

export async function askAI(prompt: string): Promise<{ ok: boolean; text: string }> {
  if (!AI_ENABLED || !AI_PROXY_URL) {
    return { ok: false, text: 'اتصال هوش مصنوعی تنظیم نشده است.' }
  }
  try {
    const res = await fetch(AI_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    })
    if (!res.ok) return { ok: false, text: `سرویس پاسخ نداد (${res.status})` }
    const data = (await res.json()) as { text?: string }
    return { ok: true, text: data.text ?? '' }
  } catch {
    return { ok: false, text: 'ارتباط با سرویس برقرار نشد.' }
  }
}

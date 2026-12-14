import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * پل اختیاری Supabase.
 * حالت نمایشی: بدون متغیرهای محیطی، سامانه با localStorage کامل کار می‌کند.
 * ⚠️ فقط anon key در مرورگر مجاز است. service_role key هرگز اینجا قرار نمی‌گیرد.
 */
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

let client: SupabaseClient | null = null

export function isSupabaseConfigured(): boolean {
  return Boolean(url && key)
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (!client) client = createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } })
  return client
}

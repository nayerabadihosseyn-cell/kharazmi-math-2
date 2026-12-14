/**
 * Edge Function: پروکسی امن هوش مصنوعی.
 * کلید واقعی AI فقط در Secrets این تابع قرار می‌گیرد، هرگز در مرورگر.
 *
 * اجرا:
 *   supabase secrets set AI_API_KEY=... AI_MODEL=... AI_ENDPOINT=...
 *   supabase functions deploy ai-tutor
 * سپس در .env پروژه:  VITE_AI_PROXY_URL=https://<project>.supabase.co/functions/v1/ai-tutor
 */

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') ?? '*'

const SYSTEM_PROMPT = `تو راهنمای ریاضی پایهٔ نهم ایران هستی.
قواعد سخت:
۱) پاسخ نهایی را فوراً نده؛ با سؤال راهنما و قدم اول شروع کن.
۲) اگر کاربر برای امتحان یا تکلیف نمره‌دار جواب نهایی خواست، روش را توضیح بده و از جواب نهایی خودداری کن.
۳) هیچ ادعای علمی بی‌منبع نکن. اگر مطمئن نیستی، صریح بگو.
۴) هرگز دربارهٔ هوش، شخصیت یا توانایی دانش‌آموز قضاوت نکن.
۵) پاسخ فارسی، کوتاه و مرحله‌ای باشد.`

const cors = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (req.method !== 'POST') {
    return json({ error: 'فقط POST مجاز است' }, 405)
  }

  const apiKey = Deno.env.get('AI_API_KEY')
  const endpoint = Deno.env.get('AI_ENDPOINT')
  const model = Deno.env.get('AI_MODEL') ?? 'gpt-4o-mini'

  if (!apiKey || !endpoint) {
    return json({ error: 'سرویس AI تنظیم نشده است. AI_API_KEY و AI_ENDPOINT را در Secrets بگذار.' }, 503)
  }

  let prompt = ''
  try {
    const body = (await req.json()) as { prompt?: unknown }
    if (typeof body.prompt !== 'string') throw new Error('bad input')
    prompt = body.prompt.slice(0, 2000)
  } catch {
    return json({ error: 'ورودی نامعتبر' }, 400)
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 600,
      }),
    })

    if (!upstream.ok) {
      const detail = await upstream.text()
      // ⚠️ متن خام خطا را به کاربر نده؛ ممکن است اطلاعات داخلی داشته باشد
      console.error('upstream error', upstream.status, detail.slice(0, 400))
      return json({ error: 'سرویس هوش مصنوعی پاسخ نداد. بعداً تلاش کن.' }, 502)
    }

    const data = (await upstream.json()) as { choices?: { message?: { content?: string } }[] }
    const text = data.choices?.[0]?.message?.content ?? ''
    return json({ text })
  } catch (e) {
    console.error('proxy failure', e instanceof Error ? e.message : 'unknown')
    return json({ error: 'ارتباط با سرویس برقرار نشد.' }, 502)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

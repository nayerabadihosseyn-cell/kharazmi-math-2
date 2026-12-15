/**
 * اتصال اختیاری به مدل زبانی (LLM) — با کلید خودِ کاربر.
 *
 * چرا این‌طور؟ سایت استاتیک است (GitHub Pages) و سرور واسط نداریم؛
 * پس کلید فقط روی همین دستگاه ذخیره می‌شود و درخواست مستقیم از مرورگر
 * به همان شرکت سازندهٔ مدل می‌رود — نه به سرور سایت، نه به جای دیگر.
 * بدون کلید، همان مغز آفلاین (nlp / classifier / bm25 / brain) کار می‌کند
 * و اگر اتصال LLM هم شکست بخورد، پاسخ از مغز محلی می‌آید.
 *
 * همهٔ ارائه‌دهنده‌های فهرست‌شده پروتکل OpenAI-compatible
 * (POST ‏`…/chat/completions`) دارند؛ فقط آدرس پایه و مدل پیش‌فرض فرق دارد.
 */

export type LlmProviderId = 'groq' | 'openrouter' | 'gemini' | 'openai' | 'custom'

export type LlmRole = 'system' | 'user' | 'assistant'

export type LlmMessage = { role: LlmRole; content: string }

export type LlmProvider = {
  id: LlmProviderId
  label: string
  baseUrl: string
  models: string[]
  keyHint: string
  keyUrl: string
}

/** ارائه‌دهنده‌های آماده — کلید را کاربر از پنل خودشان می‌گیرد. */
export const LLM_PROVIDERS: LlmProvider[] = [
  {
    id: 'groq',
    label: 'Groq — رایگان و سریع',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyHint: 'کلید رایگان از پنل Groq',
    keyUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter — ده‌ها مدل',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'meta-llama/llama-3.3-70b-instruct', 'google/gemini-2.0-flash-001'],
    keyHint: 'کلید رایگان از پنل OpenRouter',
    keyUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-2.0-flash', 'gemini-1.5-flash'],
    keyHint: 'کلید از Google AI Studio',
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o'],
    keyHint: 'کلید از پنل OpenAI',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'custom',
    label: 'سفارشی — Ollama یا LM Studio',
    baseUrl: 'http://localhost:11434/v1',
    models: ['llama3.2', 'qwen2.5'],
    keyHint: 'برای Ollama کلید لازم نیست؛ هر مقداری بنویس یا خالی بگذار',
    keyUrl: 'https://ollama.com/download',
  },
]

export type LlmConfig = {
  enabled: boolean
  provider: LlmProviderId
  baseUrl: string
  model: string
  apiKey: string
}

export const EMPTY_LLM: LlmConfig = {
  enabled: false,
  provider: 'groq',
  baseUrl: 'https://api.groq.com/openai/v1',
  model: 'llama-3.3-70b-versatile',
  apiKey: '',
}

const PROVIDER_IDS: LlmProviderId[] = LLM_PROVIDERS.map((p) => p.id)

export function providerById(id: LlmProviderId): LlmProvider {
  return LLM_PROVIDERS.find((p) => p.id === id) ?? LLM_PROVIDERS[0]
}

/** هر ورودی ناقص یا کهنه را به پیکربندی سالم برمی‌گرداند. */
export function sanitizeLlmConfig(raw: unknown): LlmConfig {
  if (typeof raw !== 'object' || raw === null) return { ...EMPTY_LLM }
  const o = raw as Record<string, unknown>
  const provider =
    typeof o.provider === 'string' && PROVIDER_IDS.includes(o.provider as LlmProviderId)
      ? (o.provider as LlmProviderId)
      : EMPTY_LLM.provider
  const preset = providerById(provider)
  const baseUrl = typeof o.baseUrl === 'string' && o.baseUrl.trim() ? o.baseUrl.trim() : preset.baseUrl
  const model = typeof o.model === 'string' && o.model.trim() ? o.model.trim() : preset.models[0]
  const apiKey = typeof o.apiKey === 'string' ? o.apiKey.trim() : ''
  return { enabled: o.enabled === true, provider, baseUrl, model, apiKey }
}

/** آیا امکان فرستادن درخواست واقعی هست؟ برای آدرس سفارشی، کلید اجباری نیست. */
export function isLlmReady(cfg: LlmConfig): boolean {
  if (!cfg.enabled || !cfg.baseUrl || !cfg.model) return false
  if (cfg.provider === 'custom') return true
  return cfg.apiKey.length > 0
}

/** برچسب موتور روی پیام چت — تا کاربر ببیند جواب از کجا آمده. */
export function llmEngineLabel(cfg: LlmConfig): string {
  return `llm · ${cfg.model}`
}

export class LlmError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'LlmError'
    this.status = status
  }
}

function isAbort(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'name' in err && (err as { name: string }).name === 'AbortError'
}

/** پیام خطای فارسی و صادقانه برای نمایش به کاربر. */
export function llmErrorMessage(err: unknown): string {
  if (err instanceof LlmError) {
    if (err.status === 401 || err.status === 403) return 'کلید پذیرفته نشد (نادرست یا منقضی). کلید را بررسی کن.'
    if (err.status === 404) return 'آدرس یا نام مدل پیدا نشد؛ مدل را عوض کن.'
    if (err.status === 429) return 'سهمیه یا نرخ درخواست تمام شد؛ کمی بعد دوباره بفرست.'
    if (err.status >= 500) return 'سمت ارائه‌دهنده مشکل دارد؛ کمی بعد دوباره امتحان کن.'
    if (err.status === 0) return 'اتصال برقرار نشد یا پاسخ خالی آمد.'
    return err.message
  }
  if (isAbort(err)) return 'زمان پاسخ تمام شد؛ دوباره بفرست.'
  if (err instanceof TypeError) return 'به شبکه یا آدرس سرور دسترسی نیست.'
  return 'اتصال برقرار نشد؛ بعداً دوباره امتحان کن.'
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${path}`
}

type ChatOptions = { maxTokens?: number; timeoutMs?: number }

type ChatResponse = {
  choices?: { message?: { content?: unknown } }[]
  error?: { message?: string }
}

function extractText(data: ChatResponse | null): string {
  const content = data?.choices?.[0]?.message?.content
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .map((part: unknown) =>
        typeof part === 'object' &&
        part !== null &&
        'text' in part &&
        typeof (part as { text: unknown }).text === 'string'
          ? (part as { text: string }).text
          : '',
      )
      .join('')
      .trim()
  }
  return ''
}

const DEFAULT_TIMEOUT = 45_000

/**
 * یک درخواست chat/completions به ارائه‌دهنده.
 * خطاها با LlmError (و کد وضعیت) برمی‌گردند تا رابط، پیام فارسی بسازد.
 */
export async function llmChat(cfg: LlmConfig, messages: LlmMessage[], opts: ChatOptions = {}): Promise<string> {
  if (!isLlmReady(cfg)) throw new LlmError('پیکربندی مدل زبانی کامل نیست', 0)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    const res = await fetch(joinUrl(cfg.baseUrl, 'chat/completions'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.3,
        max_tokens: opts.maxTokens ?? 800,
      }),
      signal: ctrl.signal,
    })
    const data = (await res.json().catch(() => null)) as ChatResponse | null
    if (!res.ok) {
      const serverMsg = data?.error?.message ? ` — ${data.error.message.slice(0, 160)}` : ''
      throw new LlmError(`پاسخ ${res.status} از سرور${serverMsg}`, res.status)
    }
    const text = extractText(data)
    if (!text) throw new LlmError('مدل پاسخ خالی فرستاد', 0)
    return text
  } finally {
    clearTimeout(timer)
  }
}

/** آزمایش کوتاه اتصال — یک درخواست کوچک با ده توکن خروجی. */
export async function llmTest(cfg: LlmConfig): Promise<string> {
  return llmChat(cfg, [{ role: 'user', content: 'فقط بگو: سلام' }], { maxTokens: 10, timeoutMs: 20_000 })
}

/** سندی که به‌عنوان زمینهٔ سایت به مدل داده می‌شود (برگرفته از BM25). */
export type GroundHit = { label: string; text: string }

/** پیام system با قواعد فارسی + نزدیک‌ترین قطعه‌های محتوای سایت، سپس تاریخچه. */
export function buildLlmMessages(history: LlmMessage[], hits: GroundHit[]): LlmMessage[] {
  const excerpts = hits
    .slice(0, 3)
    .map((h, i) => `### ${i + 1}) ${h.label}\n${h.text.slice(0, 500)}`)
    .join('\n\n')
  const system = [
    'تو دستیار ریاضی پایهٔ نهم (کتاب «ریاضی‌یار نهم») هستی و در چت همین سایت پاسخ می‌دهی.',
    'قواعد: به فارسی ساده و کوتاه جواب بده؛ حل را قدم‌به‌قدم بیاور؛ اگر مطمئن نیستی بگو نمی‌دانی و چیزی نساز.',
    excerpts
      ? `بخشی از محتوای همین سایت که به پرسش نزدیک است:\n\n${excerpts}`
      : 'قطعهٔ مرتبطی از سایت برای این پرسش پیدا نشد؛ صادق باش و از دانش عمومی خودت کمک بگیر.',
    'اگر محتوای سایت کمکت کرد، در پایان یک خط «برای تمرین بیشتر: …» با لینک نسبی بخش مربوط (مثل /practice یا /learn/…) بنویس.',
  ].join('\n\n')
  return [{ role: 'system', content: system }, ...history.slice(-12)]
}

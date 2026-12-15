#!/usr/bin/env node
/**
 * بازبین هستهٔ هوش مصنوعی آفلاین — `npm run aicheck`
 *
 * چیزی که سنجیده می‌شود، دقیقاً همان ادعاهای صفحهٔ دستیار است:
 *   ۱) نرمال‌سازی فارسی: ي→ی، ك→ک، ارقام، نیم‌فاصله و پسوندها.
 *   ۲) طبقه‌بند Naive Bayes: جمله‌های نمونه باید به نیت درست بروند.
 *   ۳) بازیابی BM25: پرسش‌های واقعی باید به درس‌نامه/سؤال درست برسند.
 *   ۴) مغز `ask()`: سلام، توضیح، تمرین، تشخیص خطا، مسیریابی، حساب،
 *      و حالت «پیدا نکردم» — بدون exception و بدون پاسخ ساختگی.
 *   ۵) اتصال اختیاری مدل زبانی: پیکربندی، آدرس درخواست، هدر کلید،
 *      نگاشت خطاها به پیام فارسی و پیام system با زمینهٔ سایت.
 *
 * اسکریپت ماژول‌ها را با vite (همان الگوی geocheck) بارگذاری می‌کند
 * تا به هیچ وابستگی تازه‌ای نیاز نداشته باشد.
 * ───────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const NLP = await server.ssrLoadModule('/src/lib/ai/nlp.ts')
const CLF = await server.ssrLoadModule('/src/lib/ai/classifier.ts')
const BM25 = await server.ssrLoadModule('/src/lib/ai/bm25.ts')
const CORPUS = await server.ssrLoadModule('/src/lib/ai/corpus.ts')
const BRAIN = await server.ssrLoadModule('/src/lib/ai/brain.ts')

let fail = 0
const ok = (m) => console.log(`  ✓ ${m}`)
const bad = (m) => {
  fail++
  console.log(`  ✗ ${m}`)
}

/* ═══ ۱) نرمال‌سازی و توکن‌سازی فارسی ═══ */
console.log('\n— نرمال‌سازی فارسی')
{
  const cases = [
    ['كتاب', 'کتاب'],
    ['مي‌روم', 'می روم'],
    ['۱۲ و 34', '12 و 34'],
    ['مجموعه‌ی اعضاء', 'مجموعه ی اعضاء'],
  ]
  const wrong = cases.filter(([src, want]) => NLP.normalize(src) !== want)
  if (!wrong.length) ok(`${cases.length} مورد نرمال‌سازی (عربی→فارسی، ارقام، نیم‌فاصله)`)
  else bad(`نرمال‌سازی غلط: ${wrong.map((c) => `${c[0]}→${NLP.normalize(c[0])}`).join('، ')}`)

  const t1 = NLP.tokenize('کتاب‌های مجموعه‌ها تر')
  if (t1.includes('کتاب') && !t1.includes('ها')) ok('پسوندکَنی و حذف واژهٔ ایستا («ها») کار می‌کند')
  else bad(`توکن‌ها: ${t1.join('، ')}`)

  const t2 = NLP.tokenize('۴ ∈ A', { keepStopwords: true })
  if (t2.includes('4') && t2.includes('∈')) ok('نشانهٔ ریاضی ∈ و عدد به‌صورت توکن نگه داشته می‌شوند')
  else bad(`توکن‌های ریاضی: ${t2.join('، ')}`)
}

/* ═══ ۲) طبقه‌بند نیت — Naive Bayes ═══ */
console.log('\n— طبقه‌بند نیت (Naive Bayes)')
{
  const samples = [
    ['سلام', 'greet'],
    ['صبح بخیر', 'greet'],
    ['اصل شمول را توضیح بده', 'explain'],
    ['مجموعه تهی چیست', 'explain'],
    ['تمرین بده', 'practice'],
    ['چند سؤال حل کنم', 'practice'],
    ['چرا غلط شد', 'diagnose'],
    ['اشتباه کردم', 'diagnose'],
    ['صفحه پیشرفت کجاست', 'navigate'],
    ['چطور وارد استودیو شوم', 'navigate'],
    ['۱۲+۹ چند است', 'calculate'],
    ['حساب کن ۲۵×۴', 'calculate'],
    ['تو چی هستی', 'meta'],
    ['از چه الگوریتمی استفاده می‌کنی', 'meta'],
  ]
  const wrong = samples.filter(([text, want]) => CLF.classify(text).intent !== want)
  if (!wrong.length) ok(`${samples.length} جملهٔ نمونه به نیت درست رفت`)
  else bad(`نیت غلط: ${wrong.map((c) => `${c[0]}→${CLF.classify(c[0]).intent}`).join('، ')}`)

  const g = CLF.detectIntent('سلام')
  if (g.intent === 'greet' && g.confidence >= 0.9) ok('قانون پردوقت سلام بر NB مقدم است')
  else bad(`detectIntent(سلام) = ${g.intent} (${g.confidence})`)

  const d = CLF.detectIntent('چرا پاسخم نادرست درآمد')
  if (d.intent === 'diagnose') ok('قانون پردوقت تشخیص خطا (نادرست/غلط) کار می‌کند')
  else bad(`نیت تشخیص: ${d.intent}`)

  if (CLF.TRAINING_SIZE >= 60) ok(`مجموعهٔ آموزشی: ${CLF.TRAINING_SIZE} جملهٔ برچسب‌خورده`)
  else bad(`مجموعهٔ آموزشی کوچک است: ${CLF.TRAINING_SIZE}`)
}

/* ═══ ۳) پیکره و بازیابی BM25 ═══ */
console.log('\n— پیکره و بازیابی BM25')
let corpus = null
let index = null
{
  corpus = CORPUS.buildCorpus()
  const stats = CORPUS.statsOf(corpus)
  const need = { lesson: 11, question: 169, error: 28, module: 40, calc: 5 }
  const short = Object.entries(need).filter(
    ([k, v]) =>
      stats[
        k === 'lesson'
          ? 'lessons'
          : k === 'question'
            ? 'questions'
            : k === 'error'
              ? 'errors'
              : k === 'module'
                ? 'modules'
                : 'calcs'
      ] < v,
  )
  if (!short.length)
    ok(
      `پیکره کامل است: ${stats.total} سند (${stats.lessons} درس، ${stats.questions} سؤال، ${stats.errors} خطا، ${stats.modules} ماژول، ${stats.calcs} محاسبه‌گر)`,
    )
  else bad(`پیکره ناقص: ${short.map(([k]) => k).join('، ')}`)

  index = BM25.buildIndex(corpus)

  const q1 = index.search('اصل شمول', 3)
  if (q1.length && q1[0].doc.to === '/learn/inclusion-exclusion') ok('«اصل شمول» به درس‌نامهٔ inclusion-exclusion رسید')
  else bad(`نتیجهٔ «اصل شمول»: ${q1.map((h) => h.doc.id).join('، ') || 'بدون نتیجه'}`)

  const q2 = index.search('مجموعه تهی چیست', 3, (d) => d.kind === 'lesson')
  if (q2.length && q2[0].doc.to === '/learn/sets-intro')
    ok('بهترین درس‌نامه برای «مجموعه تهی»، sets-intro است (فیلتر مفهومی)')
  else bad(`نتیجهٔ «مجموعه تهی»: ${q2.map((h) => h.doc.id).join('، ') || 'بدون نتیجه'}`)

  const q3 = index.search('جابه‌جا کردن تفاضل مجموعه', 4, (d) => d.kind === 'error')
  if (q3.length && q3[0].doc.id === 'err:subtraction-order') ok('خطای «جابه‌جا کردن تفاضل» با BM25 پیدا شد')
  else bad(`نتیجهٔ تشخیص خطا: ${q3.map((h) => h.doc.id).join('، ') || 'بدون نتیجه'}`)

  const q4 = index.search('تعداد اعضای مجموعه', 5, (d) => d.kind === 'question')
  if (q4.length && q4[0].doc.kind === 'question') ok('پرسش «تعداد اعضای مجموعه» به بانک سؤال رسید')
  else bad('بازیابی سؤال شکست خورد')

  const q5 = index.search('zxcvbnm qwerty', 3)
  if (!q5.length) ok('متن بی‌معنا هیچ نتیجه‌ای نمی‌سازد (بدون حدس)')
  else bad(`برای متن بی‌معنا نتیجه آمد: ${q5.map((h) => h.doc.id).join('، ')}`)
}

/* ═══ ۴) مغز ask() ═══ */
console.log('\n— مغز دستیار (ask)')
{
  const r1 = BRAIN.ask('سلام')
  if (r1.kind === 'greet' && r1.text.includes('دستیار')) ok('سلام → پاسخ استقبال')
  else bad(`سلام → ${r1.kind}`)

  const r2 = BRAIN.ask('اصل شمول را توضیح بده')
  if (r2.kind === 'explain' && r2.sources.some((s) => s.to === '/learn/inclusion-exclusion') && r2.text.length > 40)
    ok('توضیح «اصل شمول» → متن درس‌نامه + پیوند منبع')
  else bad(`توضیح → ${r2.kind}، منابع: ${r2.sources.map((s) => s.to).join('، ')}`)

  const r3 = BRAIN.ask('۱۲+۹×۳ چند است؟')
  if (r3.kind === 'calculate' && r3.text.includes('۳۹')) ok('حساب ۱۲+۹×۳ = ۳۹ با مفسر عبارت')
  else bad(`حساب → ${r3.kind}: ${r3.text.slice(0, 60)}`)

  const r4 = BRAIN.ask('چرا ۱۲+۹=۲۱ غلط است؟')
  if (r4.kind === 'diagnose') ok('پرسش «چرا غلط است» → مسیر تشخیص خطا')
  else bad(`تشخیص → ${r4.kind}`)

  const r2b = BRAIN.ask('مجموعه تهی چیست')
  if (r2b.kind === 'explain' && r2b.sources.some((s) => s.to === '/learn/sets-intro'))
    ok('پرسش مفهومی «مجموعه تهی چیست» از درس‌نامه جواب می‌گیرد')
  else bad(`مجموعه تهی → ${r2b.kind}: ${r2b.sources.map((s) => s.to).join('، ')}`)

  const r5 = BRAIN.ask('برای مجموعه تهی تمرین بده')
  if (r5.kind === 'practice' && r5.text.includes('سؤال')) ok('تمرین خواستن → فهرست سؤال‌های نزدیک')
  else bad(`تمرین → ${r5.kind}`)

  const r6 = BRAIN.ask('صفحه پیشرفت کجاست؟')
  if (r6.kind === 'navigate' && r6.sources.some((s) => s.to.includes('progress') || s.to === '/modules'))
    ok('مسیریابی → پیوند بخش واقعی')
  else bad(`مسیریابی → ${r6.kind}: ${r6.sources.map((s) => s.to).join('، ')}`)

  const r7 = BRAIN.ask('تو چطور کار می‌کنی؟')
  if (r7.kind === 'meta' && r7.text.includes('BM25') && r7.text.includes('Naive Bayes'))
    ok('دربارهٔ خودش → گزارش صادقانهٔ الگوریتم‌ها')
  else bad(`متا → ${r7.kind}`)

  const r8 = BRAIN.ask('qzxjwv hfqkdf')
  if (r8.kind === 'fallback' || r8.kind === 'greet') ok('متن بی‌معنا → پاسخ احتیاطی صادقانه')
  else bad(`بی‌معنا → ${r8.kind}: ${r8.text.slice(0, 50)}`)

  const r9 = BRAIN.ask('')
  if (r9.text.length > 10 && r9.sources.length > 0) ok('ورودی خالی → پیام راهنما، بدون crash')
  else bad('ورودی خالی درست مدیریت نشد')

  const engines = [r1, r2, r3, r4, r5, r6, r7, r8].every((r) => r.engine && r.engine.length > 3)
  if (engines) ok('هر پاسخ نام الگوریتم سازنده‌اش را دارد (شفافیت)')
  else bad('برخی پاسخ‌ها engine ندارند')
}

/* ═══ ۶) اتصال اختیاری مدل زبانی (LLM) ═══ */
console.log('\n— اتصال مدل زبانی (اختیاری)')
{
  const LLM = await server.ssrLoadModule('/src/lib/ai/llm.ts')
  const need = [
    'sanitizeLlmConfig',
    'isLlmReady',
    'llmChat',
    'llmErrorMessage',
    'buildLlmMessages',
    'llmTest',
    'LLM_PROVIDERS',
    'EMPTY_LLM',
    'providerById',
    'llmEngineLabel',
  ]
  if (need.every((k) => k in LLM)) ok('llm.ts همهٔ صورت‌های لازم را صادر می‌کند')
  else bad(`llm.ts صادرات ناقص: ${need.filter((k) => !(k in LLM)).join('، ')}`)

  const providers = LLM.LLM_PROVIDERS
  if (
    Array.isArray(providers) &&
    providers.length >= 4 &&
    providers.every((p) => p.baseUrl.startsWith('http') && Array.isArray(p.models) && p.models.length > 0)
  ) {
    ok(`${providers.length} ارائه‌دهنده با آدرس پایه و مدل پیش‌فرض`)
  } else bad('فهرست ارائه‌دهنده‌ها ناقص است')
  if (providers.every((p) => !('apiKey' in p) && !JSON.stringify(p).includes('sk-'))) {
    ok('هیچ ارائه‌دهنده‌ای کلید آماده در سورس ندارد')
  } else bad('کلید یا apiKey در پیش‌فرض‌ها پیدا شد')

  const base = { ...LLM.EMPTY_LLM }
  if (!LLM.isLlmReady(base)) ok('پیش‌فرض: غیرفعال → مغز محلی')
  else bad('EMPTY_LLM آمادهٔ اتصال است!')
  const noKey = {
    ...base,
    enabled: true,
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  }
  if (!LLM.isLlmReady(noKey)) ok('فعال بدون کلید → آماده نیست')
  else bad('فعال بدون کلید آماده شد!')
  const local = {
    ...base,
    enabled: true,
    provider: 'custom',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.2',
    apiKey: '',
  }
  if (LLM.isLlmReady(local)) ok('آدرس سفارشی (Ollama) بدون کلید پذیرفته می‌شود')
  else bad('سفارشی بدون کلید رد شد')

  const sc = LLM.sanitizeLlmConfig({
    enabled: true,
    provider: 'groq',
    baseUrl: ' https://api.groq.com/openai/v1 ',
    model: ' llama-3.3-70b-versatile ',
    apiKey: ' gsk_test ',
  })
  if (
    sc.baseUrl === 'https://api.groq.com/openai/v1' &&
    sc.model === 'llama-3.3-70b-versatile' &&
    sc.apiKey === 'gsk_test' &&
    sc.enabled
  ) {
    ok('sanitize: رشته‌ها مرتب و بریده می‌شوند')
  } else bad(`sanitize خروجی عجیب: ${JSON.stringify(sc)}`)
  const junk = LLM.sanitizeLlmConfig('junk')
  if (junk.provider === LLM.EMPTY_LLM.provider && junk.enabled === false) ok('ورودی زباله → پیکربندی سالم پیش‌فرض')
  else bad('sanitize با ورودی زباله خراب شد')

  /* درخواست واقعی — با fetch ساختگی (در این محیط دسترسی شبکه به ارائه‌دهنده نیست) */
  const realFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init })
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'پاسخ آزمایشی' } }] }) }
  }
  const cfg = { ...noKey, apiKey: 'sk-unit-test' }
  try {
    const out = await LLM.llmChat(cfg, [{ role: 'user', content: '۱+۱ چند می‌شود؟' }])
    if (out === 'پاسخ آزمایشی') ok('llmChat پاسخ را از choices[0].message.content درمی‌آورد')
    else bad(`خروجی عجیب: ${out}`)
    const c = calls[0]
    if (c && c.url === 'https://api.openai.com/v1/chat/completions') ok('آدرس درخواست: baseUrl + chat/completions')
    else bad(`آدرس درخواست: ${c ? c.url : 'هیچ'}`)
    if (c && c.init.headers.Authorization === 'Bearer sk-unit-test') ok('کلید فقط در هدر Authorization می‌رود')
    else bad('هدر Authorization ساخته نشد')
    const body = JSON.parse(c.init.body)
    if (body.model === 'gpt-4o-mini' && Array.isArray(body.messages) && body.messages.length === 1) {
      ok('بدنهٔ درخواست: model و messages درست‌اند')
    } else bad('بدنهٔ درخواست ناقص است')
  } catch (e) {
    bad(`llmChat با fetch ساختگی شکست خورد: ${e.message}`)
  }

  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid key' } }) })
  try {
    await LLM.llmChat(cfg, [{ role: 'user', content: 'x' }])
    bad('401 نباید موفق حساب شود')
  } catch (e) {
    if (LLM.llmErrorMessage(e).includes('کلید')) ok('خطای 401 → پیام فارسی «کلید پذیرفته نشد»')
    else bad(`پیام 401: ${LLM.llmErrorMessage(e)}`)
  }
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed')
  }
  try {
    await LLM.llmChat(cfg, [{ role: 'user', content: 'x' }])
    bad('خطای شبکه نباید موفق حساب شود')
  } catch (e) {
    if (LLM.llmErrorMessage(e).includes('دسترسی')) ok('خطای شبکه → پیام فارسی «دسترسی نیست»')
    else bad(`پیام شبکه: ${LLM.llmErrorMessage(e)}`)
  }
  globalThis.fetch = realFetch

  const msgs = LLM.buildLlmMessages(
    [{ role: 'user', content: 'سؤال قبلی' }],
    [{ label: 'درس: مجموعه چیست', text: 'مجموعه مجموعه‌ای از اشیاست…' }],
  )
  if (msgs[0].role === 'system' && msgs[0].content.includes('مجموعه چیست') && msgs[0].content.includes('فارسی')) {
    ok('پیام system: قواعد فارسی + قطعه‌های زمینه از سایت')
  } else bad('پیام system ساخته نشد')
  if (msgs.some((m) => m.role === 'user' && m.content === 'سؤال قبلی')) ok('تاریخچهٔ گفت‌وگو بعد از system می‌آید')
  else bad('تاریخچه در پیام‌ها نیست')

  const page = read('src/pages/Assistant.tsx')
  if (page.includes('اتصال مدل زبانی') && page.includes('مغز محلی (جایگزین)')) {
    ok('صفحهٔ دستیار: کارت اتصال + پیام fallback به مغز محلی')
  } else bad('صفحهٔ دستیار اتصال LLM را نشان نمی‌دهد')
  if (read('src/lib/storage.ts').includes("'ryn:llm:v1'")) ok('کلید ذخیره‌سازی ryn:llm:v1 ثبت است')
  else bad('کلید storage.llm نیست')
  const helpHome = read('src/pages/Help.tsx') + read('src/pages/Home.tsx')
  if (helpHome.includes('مدل زبانی')) ok('راهنما و خانه به اتصال مدل زبانی اشاره می‌کنند')
  else bad('متن راهنما/خانه به مدل زبانی اشاره ندارد')
  if (!/sk-[A-Za-z0-9]{20,}/.test(page + read('src/lib/ai/llm.ts'))) ok('هیچ کلید واقعی‌شکلی در سورس نیست')
  else bad('کلید واقعی‌شکل در سورس پیدا شد')
}

console.log(fail === 0 ? '\n✓ هستهٔ دستیار هوشمند سالم است.' : `\n✗ ${fail} مورد ناموفق.`)
await server.close()
process.exit(fail === 0 ? 0 : 1)

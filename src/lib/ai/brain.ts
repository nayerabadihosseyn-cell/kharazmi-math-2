/**
 * مغز دستیار هوشمند — نقطهٔ ورود `ask()`.
 *
 * لولهٔ کار:
 *   ۱) تشخیص نیت (قواعد فارسی + Naive Bayes)
 *   ۲) اگر عبارت حسابی خالص باشد، با مفسر عبارت امن جواب می‌دهد
 *   ۳) وگرنه با BM25 روی پیکرهٔ واقعی سایت بازیابی می‌کند و پاسخ را
 *      از همان اسناد می‌چیند — با «چرا این پاسخ؟» و امتیاز شفاف.
 *
 * قاعدهٔ صداقت: هیچ پاسخی از خارج پیکره ساخته نمی‌شود؛ اگر چیزی
 * پیدا نشود، صریح می‌گوید پیدا نکرده‌ام.
 */

import { buildIndex } from './bm25'
import type { Hit } from './bm25'
import { buildCorpus, statsOf } from './corpus'
import { detectIntent, TRAINING_SIZE } from './classifier'
import type { Intent } from './classifier'
import { normalize, overlapCount, tokenize, tokensToSet } from './nlp'
import { evaluate, parse } from '../geo/expr'

const CORPUS = buildCorpus()
const INDEX = buildIndex(CORPUS)
const STATS = statsOf(CORPUS)

/** آمار پیکره، برای نمایش صادقانه در صفحه. */
export const CORPUS_STATS = STATS

/** جست‌وجوی مستقیم BM25 در همان INDEX داخلی — برای زمینهٔ مدل زبانی. */
export function searchCorpus(query: string, k = 3): Hit[] {
  return INDEX.search(query, k)
}

export type SourceChip = { label: string; to: string }
export type ScoreBar = { label: string; value: number }

export type ReplyKind = Intent | 'fallback'

export type AssistantReply = {
  kind: ReplyKind
  /** الگوریتمی که واقعاً این پاسخ را ساخت — برای نمایش صادقانه */
  engine: string
  text: string
  sources: SourceChip[]
  /** امتیازهای بازیابی، برای جزئیات «چرا این پاسخ؟» */
  scores?: ScoreBar[]
  /** پیشنهادهای بعدی کاربر */
  suggest: string[]
}

/** برچسب فارسی هر نیت، برای نشان کوچک روی پیام. */
export const INTENT_LABEL: Record<ReplyKind, string> = {
  greet: 'سلام',
  explain: 'توضیح مفهوم',
  practice: 'تمرین',
  diagnose: 'تشخیص خطا',
  navigate: 'مسیریابی',
  calculate: 'حساب',
  meta: 'دربارهٔ من',
  fallback: 'پاسخ احتیاطی',
}

/** پیشنهادهای اولیهٔ گفت‌وگو. */
export const STARTERS: string[] = [
  'اصل شمول را توضیح بده',
  '۱۲+۹×۳ چند است؟',
  'چرا ۱۲+۹=۲۱ غلط است؟',
  'برای مجموعه تهی تمرین بده',
  'کجا بروم تا پیشرفتم را ببینم؟',
  'تو چطور کار می‌کنی؟',
]

/* ─────────────────────── ابزارهای کمکی ─────────────────────── */

/** ارقام لاتین → فارسی، برای نمایش پاسخ. */
function fa(s: string): string {
  return s.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

/** عدد → رشتهٔ خوانا (بی‌قسم اعشار، حداکثر ۴ رقم). */
function faNum(n: number): string {
  const r = Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : String(Math.round(n * 10000) / 10000)
  return fa(r)
}

/** بریدن متن برای نمایش در پیام. */
function clip(s: string, max = 300): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const stops = [
    cut.lastIndexOf('۔'),
    cut.lastIndexOf('.'),
    cut.lastIndexOf('،'),
    cut.lastIndexOf('؛'),
    cut.lastIndexOf('!'),
  ]
  const stop = Math.max(...stops)
  return (stop > max * 0.5 ? cut.slice(0, stop) : cut).trim() + '…'
}

/** نوارهای امتیاز از نتایج بازیابی (نرمال‌شده روی بهترین نتیجه). */
function bars(hits: Hit[]): ScoreBar[] | undefined {
  if (!hits.length) return undefined
  const max = hits[0].score || 1
  return hits.slice(0, 3).map((h) => ({ label: clip(h.doc.title, 36), value: Math.max(0.08, h.score / max) }))
}

function dedupeChips(chips: SourceChip[]): SourceChip[] {
  const seen = new Set<string>()
  return chips.filter((c) => {
    if (!c.to || seen.has(c.to)) return false
    seen.add(c.to)
    return true
  })
}

/* ─────────────────── استخراج و حل عبارت حسابی ─────────────────── */

const FILLERS = /(چند است|چند می‌شود|چند میشه|چقدر|محاسبه کن|حساب کن|این عبارت|عبارت|جواب|بده|کن|شود|است|رو بده|لطفا)/g

/**
 * اگر متن، پس از حذف پرکننده‌ها فقط یک عبارت ریاضی خالص باشد
 * همان را برمی‌گرداند؛ وگرنه null تا پاسخ‌های مفهومی دست‌نخورده بمانند.
 */
function extractArithmetic(input: string): string | null {
  let s = normalize(input)
  s = s.replace(FILLERS, ' ')
  s = s.replace(/[؟?!،,]/g, ' ')
  s = s.replace(/\s+/g, ' ').trim()
  if (!/[0-9]/.test(s)) return null
  if (!/[+\-−*/×÷^=]/.test(s)) return null
  // اگر حتی یک حرف فارسی/لاتین ماند، عبارتِ خالص نیست.
  if (/[\u0600-\u06FF]/.test(s)) return null
  if (/[a-zA-Z]/.test(s) && !/^[0-9+\-−*/×÷^=().\s]+$/.test(s)) return null
  return s
}

function evalSide(expr: string): number | null {
  try {
    const p = parse(expr)
    if (!p.node) return null
    const v = evaluate(p.node, {})
    return Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

function calculateReply(raw: string): AssistantReply | null {
  const expr = extractArithmetic(raw)
  if (!expr) return null
  const sources: SourceChip[] = [{ label: 'محاسبه‌گر مرحله‌دار', to: '/calculators' }]
  const engine = 'مفسر عبارت امن خودمان (بدون eval)'

  if (expr.includes('=')) {
    const [ls, rs] = expr.split('=', 2)
    const left = evalSide(ls.trim())
    const right = rs && rs.trim() ? evalSide(rs.trim()) : null
    if (left === null) return null
    if (right === null) {
      return {
        kind: 'calculate',
        engine,
        text: `حساب کردم:\n${fa(ls.trim())} = ${faNum(left)}\nطرف دیگر را نتوانستم بخوانم؛ اگر می‌خواهی مقایسه کنی، هر دو طرف را کامل بنویس.`,
        sources,
        suggest: ['۱۲+۹×۳ چند است؟', '۲^۵ چند است؟', 'تمرین بده', 'تو چطور کار می‌کنی؟'],
      }
    }
    const ok = Math.abs(left - right) < 1e-9
    return {
      kind: 'calculate',
      engine,
      text: ok
        ? `درست است:\n${fa(ls.trim())} = ${faNum(left)} و طرف دیگر هم ${faNum(right)} است.`
        : `غلط است:\nسمت چپ می‌شود ${faNum(left)} ولی سمت راست ${faNum(right)} را نوشته‌ای.`,
      sources,
      suggest: ['چرا اشتباه شد؟', '۱۰۰−۳۷ چند است؟', 'تمرین بده', 'تو چطور کار می‌کنی؟'],
    }
  }

  const v = evalSide(expr)
  if (v === null) return null
  return {
    kind: 'calculate',
    engine,
    text: `حساب کردم:\n${fa(expr)} = ${faNum(v)}`,
    sources,
    suggest: ['۱۲+۹×۳ چند است؟', '۲^۵ چند است؟', '۱۰۰−۳۷ چند است؟', 'تمرین بده'],
  }
}

/* ─────────────────────── پاسخ‌های هر نیت ─────────────────────── */

function greetReply(): AssistantReply {
  return {
    kind: 'greet',
    engine: 'قاعدهٔ استقبال + طبقه‌بند نیت',
    text: `سلام! من دستیار هوشمند ریاضی‌یارم.
روی همین دستگاه کار می‌کنم: پاسخ را از درس‌نامه‌ها، بانک سؤال و برچسب‌های خطای خود سایت درمی‌آورم — بدون سرور، بدون کلید و بدون اینترنت.
از این‌ها بپرس:`,
    sources: [{ label: 'درس‌نامه', to: '/learn' }],
    suggest: STARTERS.slice(0, 4),
  }
}

function metaReply(): AssistantReply {
  const s = STATS
  return {
    kind: 'meta',
    engine: 'گزارش شفاف معماری',
    text: `صادقانه، همین‌طور کار می‌کنم:
۱) متن فارسی‌ات را یکدست می‌کنم: ي به ی، ك به ک، ارقام فارسی به لاتین، حذف نیم‌فاصلهٔ اضافه و پسوندهایی مثل «ها» و «تر».
۲) منظورت را با یک طبقه‌بند Naive Bayes حدس می‌زنم — همین حالا روی ${fa(String(TRAINING_SIZE))} جملهٔ نمونهٔ فارسی «آموزش» دیده و احتمال هر واژه را در هر نیت شمرده است.
۳) بعد روی ${fa(String(s.total))} سند (${fa(String(s.lessons))} درس‌نامه، ${fa(String(s.questions))} سؤال، ${fa(String(s.errors))} برچسب خطا، ${fa(String(s.modules))} ماژول و ${fa(String(s.calcs))} محاسبه‌گر) با الگوریتم BM25 می‌گردم و نزدیک‌ترین را می‌آورم؛ امتیازش را هم با «چرا این پاسخ؟» نشان می‌دهم.
۴) عبارت‌های حسابی را مفسر عبارت امن خودمان حل می‌کند — نه eval، نه سرور.
هرگز چیزی را که در سایت نیست از خودم درنمی‌آورم؛ اگر پیدا نکنم، می‌گویم پیدا نکرده‌ام.`,
    sources: [{ label: 'نقشهٔ سامانه', to: '/modules' }],
    suggest: ['اصل شمول را توضیح بده', '۱۲+۹×۳ چند است؟', 'تمرین بده', 'چرا غلط شد؟'],
  }
}

function diagnoseReply(input: string): AssistantReply {
  const qTokens = tokenize(input)
  const qSet = tokensToSet(qTokens)

  let errHits = INDEX.search(input, 4, (d) => d.kind === 'error')
  if (!errHits.length || errHits[0].score === 0) {
    // پشتیبان: هم‌پوشانی مستقیم واژه‌ها با متن برچسب‌ها
    const overlaps: Hit[] = []
    for (const d of CORPUS) {
      if (d.kind !== 'error') continue
      const sc = overlapCount(tokenize(`${d.title} ${d.text}`), qSet)
      if (sc > 0) overlaps.push({ doc: d, score: sc })
    }
    overlaps.sort((a, b) => b.score - a.score)
    errHits = overlaps.slice(0, 4)
  }

  const sources: SourceChip[] = []
  const lines: string[] = []
  const tops = errHits.filter((h) => h.score > 0).slice(0, 2)
  for (const h of tops) {
    const hint = h.doc.parts?.[0] ?? ''
    lines.push(`• ${h.doc.title}${hint ? ` — ${hint}` : ''}`)
    if (h.doc.to) sources.push({ label: `درس‌نامهٔ ${h.doc.meta ?? ''}`.trim(), to: h.doc.to })
  }

  // سؤال‌هایی که همین خطا را در گزینه‌هایشان دارند
  const qHits = INDEX.search(input, 6, (d) => d.kind === 'question').filter(
    (h) => h.score > 0 && overlapCount(tokenize(h.doc.text), qSet) >= 1,
  )
  const qLines = qHits.slice(0, 2).map((h) => `• ${clip(h.doc.title, 110)}`)

  let text: string
  if (lines.length) {
    text = `به احتمال زیاد یکی از این‌هاست:\n${lines.join('\n')}`
    if (qLines.length) text += `\n\nاین خطا در این سؤال‌ها هم آمده:\n${qLines.join('\n')}`
    text += `\n\nاگر پاسخ خودت را هم بنویسی، دقیق‌تر می‌توانم بگویم کجای کار اشتباه رفت.`
  } else {
    text = `برچسب خطایی با این توصیف پیدا نکردم — این یکی از آن جاهایی است که صادق می‌مانم.
جملهٔ کامل‌تری بنویس (مثلاً خودِ پاسخ و جوابی که دادی) یا از یار راهنما بخواه قدم‌به‌قدم سرنخ بدهد.`
    sources.push({ label: 'یار راهنما', to: '/tutor' })
  }
  sources.push({ label: 'بانک سؤال', to: '/bank' })

  return {
    kind: 'diagnose',
    engine: `تطابق با ${fa(String(STATS.errors))} برچسب خطا (BM25 + هم‌پوشانی واژه)`,
    text,
    sources: dedupeChips(sources),
    scores: bars(tops),
    suggest: ['درس‌نامهٔ همین مبحث', 'تمرین برای این خطا', 'مثال حل‌شده ببینم', 'بانک سؤال'],
  }
}

function explainReply(input: string): AssistantReply {
  const hits = INDEX.search(input, 8)
  if (!hits.length) return fallbackReply()

  const bestLesson = hits.find((h) => h.doc.kind === 'lesson')
  const bestQuestion = hits.find((h) => h.doc.kind === 'question')
  const bestModule = hits.find((h) => h.doc.kind === 'module' && h.doc.to)

  // پرسش مفهومی («چیست؟»، «توضیح بده») همیشه اول از درس‌نامه جواب می‌گیرد؛
  // در این حالت جست‌وجو فقط روی درس‌نامه‌ها فیلتر می‌شود تا «کوتاه بودن
  // یک برچسب خطا» جای «بلند بودن یک درس‌نامه» را نگیرد.
  const conceptQuestion = /(چیست|چیه|توضیح|شرح|یاد بگیر|معنی|مفهوم|تعریف|هدف|بگو|معرفی)/.test(normalize(input))
  const lessonOnly = conceptQuestion ? INDEX.search(input, 3, (d) => d.kind === 'lesson') : []
  const preferredLesson = lessonOnly.length ? lessonOnly[0] : bestLesson
  if (preferredLesson && (conceptQuestion || !bestQuestion || preferredLesson.score >= bestQuestion.score * 0.6)) {
    const doc = preferredLesson.doc
    const qSet = tokensToSet(tokenize(input))
    let snippet = doc.parts?.[0] ?? doc.text
    let bestOv = -1
    for (const p of doc.parts ?? []) {
      const ov = overlapCount(tokenize(p), qSet)
      if (ov > bestOv) {
        bestOv = ov
        snippet = p
      }
    }
    const sources: SourceChip[] = [
      { label: 'درس‌نامه', to: doc.to ?? '/learn' },
      { label: 'تمرین', to: '/practice' },
    ]
    if (bestQuestion?.doc.to) sources.push({ label: 'سؤال‌های مشابه', to: bestQuestion.doc.to })
    return {
      kind: 'explain',
      engine: `بازیابی BM25 روی ${fa(String(STATS.total))} سند`,
      text: `از درس‌نامهٔ «${doc.title}»:\n${clip(snippet, 320)}`,
      sources: dedupeChips(sources),
      scores: bars(lessonOnly.length ? lessonOnly : hits),
      suggest: ['برای همین مبحث تمرین بده', 'خطاهای رایج همین مبحث', 'مثال حل‌شدهٔ دیگری بده', 'تو چطور کار می‌کنی؟'],
    }
  }

  if (bestQuestion) {
    const doc = bestQuestion.doc
    const solution = doc.parts?.[0] ?? ''
    const sources: SourceChip[] = [
      { label: 'بانک سؤال', to: '/bank' },
      { label: 'تمرین', to: '/practice' },
    ]
    if (doc.topic) sources.push({ label: 'درس‌نامهٔ مرتبط', to: `/learn/${doc.topic}` })
    return {
      kind: 'explain',
      engine: `بازیابی BM25 روی ${fa(String(STATS.total))} سند`,
      text: `نزدیک‌ترین سؤال بانک این است:\n«${clip(doc.title, 200)}»\n\nراه‌حلش: ${clip(solution, 240)}`,
      sources: dedupeChips(sources),
      scores: bars(hits),
      suggest: ['خودم حل می‌کنم، تمرین بده', 'این مبحث را توضیح بده', 'خطای مشابهش را بگو', 'آزمون کجاست؟'],
    }
  }

  if (bestModule && bestModule.score > 0) {
    return navigateReply(input)
  }
  return fallbackReply()
}

function practiceReply(input: string): AssistantReply {
  const qHits = INDEX.search(input, 8, (d) => d.kind === 'question')
  const tops = qHits.filter((h) => h.score > 0).slice(0, 3)
  if (!tops.length) {
    return {
      kind: 'practice',
      engine: `بازیابی BM25 روی ${fa(String(STATS.questions))} سؤال`,
      text: `سؤالی با این توصیف پیدا نکردم.
می‌توانی مبحث را نام ببری (مثلاً «اصل شمول») یا مستقیم برو سراغ تمرین و بانک سؤال.`,
      sources: [
        { label: 'تمرین', to: '/practice' },
        { label: 'بانک سؤال', to: '/bank' },
      ],
      suggest: ['اصل شمول را توضیح بده', 'از مجموعه سؤال بده', 'آزمون کجاست؟', 'تو چطور کار می‌کنی؟'],
    }
  }
  const lines = tops.map((h, i) => `${fa(String(i + 1))}) ${clip(h.doc.title, 120)}`)
  const sources: SourceChip[] = [
    { label: 'تمرین', to: '/practice' },
    { label: 'بانک سؤال', to: '/bank' },
  ]
  const firstTopic = tops[0].doc.topic
  if (firstTopic) sources.push({ label: 'درس‌نامهٔ مرتبط', to: `/learn/${firstTopic}` })
  return {
    kind: 'practice',
    engine: `بازیابی BM25 روی ${fa(String(STATS.questions))} سؤال`,
    text: `چند سؤال نزدیک به پرسشت:\n${lines.join('\n')}\n\nخودت حل کن؛ برای هر گزینهٔ نادرست دلیل خطا نوشته شده تا بعد از پاسخ بدانی کجا لغزیدی.`,
    sources: dedupeChips(sources),
    scores: bars(tops),
    suggest: ['این سؤال‌ها را نشانم بده', 'درس‌نامهٔ همین مبحث', 'خطاهای همین مبحث', 'آزمون بده'],
  }
}

function navigateReply(input: string): AssistantReply {
  const mHits = INDEX.search(input, 5, (d) => d.kind === 'module' && !!d.to)
  const tops = mHits.filter((h) => h.score > 0).slice(0, 3)
  if (!tops.length) {
    return {
      kind: 'navigate',
      engine: `جست‌وجو در ${fa(String(STATS.modules))} ماژول رجیستری`,
      text: `بخشی با این توصیف پیدا نکردم.
پرکاربردترین‌ها این‌هاست: تمرین، آزمون زمان‌دار، پنل پیشرفت، بانک سؤال و نقشهٔ سامانه (فهرست همهٔ بخش‌ها).`,
      sources: [
        { label: 'تمرین', to: '/practice' },
        { label: 'آزمون', to: '/exam' },
        { label: 'پیشرفت', to: '/progress' },
        { label: 'نقشهٔ سامانه', to: '/modules' },
      ],
      suggest: ['نقشه سامانه کجاست؟', 'صفحه پیشرفت کجاست؟', 'اصل شمول را توضیح بده', 'تمرین بده'],
    }
  }
  const lines = tops.map((h) => `• ${h.doc.title}`)
  const sources: SourceChip[] = tops.map((h) => ({ label: h.doc.title, to: h.doc.to ?? '/modules' }))
  sources.push({ label: 'نقشهٔ سامانه', to: '/modules' })
  return {
    kind: 'navigate',
    engine: `جست‌وجو در ${fa(String(STATS.modules))} ماژول رجیستری`,
    text: `نزدیک‌ترین بخش‌ها:\n${lines.join('\n')}\n\nاز نقشهٔ سامانه هم می‌توانی همهٔ ${fa(String(STATS.modules))} بخش را با وضعیتشان ببینی.`,
    sources: dedupeChips(sources),
    scores: bars(tops),
    suggest: ['پیشرفت کجاست؟', 'آزمون کجاست؟', 'دستیار چه کارهایی می‌کند؟', 'اصل شمول را توضیح بده'],
  }
}

function fallbackReply(): AssistantReply {
  return {
    kind: 'fallback',
    engine: 'راستی‌آزمایی پیکره — چیزی پیدا نشد',
    text: `با این پرسش چیزی در محتوای سایت پیدا نکردم؛ به‌جای حدس زدن، صریح می‌گویم.
سؤال را ساده‌تر یا با واژه‌های کلیدی‌تر بنویس (نام مبحث، نماد یا عدد)، یا از این‌ها شروع کن:`,
    sources: [
      { label: 'درس‌نامه', to: '/learn' },
      { label: 'بانک سؤال', to: '/bank' },
    ],
    suggest: STARTERS.slice(0, 4),
  }
}

function calculateFailReply(): AssistantReply {
  return {
    kind: 'calculate',
    engine: 'تشخیص نیت حسابی — عبارت قابل حل نبود',
    text: `این را نتوانستم به‌صورت یک عبارت حسابی ساده حل کنم (شاید «درصد» یا واحدی در میان باشد).
برای درصد، کسر، معادلهٔ خطی، رادیکال و بخش‌پذیری، محاسبه‌گرهای مرحله‌دار سایت هر گام را با دلیلش نشان می‌دهند.`,
    sources: [{ label: 'محاسبه‌گر مرحله‌دار', to: '/calculators' }],
    suggest: ['۱۲+۹×۳ چند است؟', '۲^۵ چند است؟', 'تمرین بده', 'اصل شمول را توضیح بده'],
  }
}

/* ─────────────────────── نقطهٔ ورود ─────────────────────── */

/** پاسخ دستیار به یک پیام کاربر — خالص، بدون side-effect، آفلاین. */
export function ask(input: string): AssistantReply {
  const raw = input.trim()
  if (!raw) {
    return {
      kind: 'greet',
      engine: 'راستی‌آزمایی ورودی',
      text: 'چیزی ننوشتی. سؤالت را بنویس تا در درس‌نامه‌ها، بانک سؤال و برچسب‌های خطا دنبالش بگردم.',
      sources: [{ label: 'درس‌نامه', to: '/learn' }],
      suggest: STARTERS.slice(0, 4),
    }
  }

  const { intent, confidence } = detectIntent(raw)

  if (intent === 'greet') return greetReply()
  if (intent === 'meta') return metaReply()
  if (intent === 'diagnose') return diagnoseReply(raw)

  // عبارت حسابی خالص را همیشه اول امتحان می‌کنیم (جز حالت تشخیص خطا).
  const solved = calculateReply(raw)
  if (solved) return solved
  if (intent === 'calculate') return calculateFailReply()

  switch (intent) {
    case 'practice':
      return practiceReply(raw)
    case 'navigate':
      return navigateReply(raw)
    case 'explain':
      return explainReply(raw)
    default:
      // اطمینان طبقه‌بند پایین است؛ اول بازیابی، وگرنه پاسخ احتیاطی.
      return confidence < 0.4 ? fallbackReply() : explainReply(raw)
  }
}

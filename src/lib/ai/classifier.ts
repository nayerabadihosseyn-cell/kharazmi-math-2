/**
 * طبقه‌بند نیت کاربر — Naive Bayes چندجمله‌ای (Multinomial).
 *
 * مدل روی همان دستگاه و در همان لحظهٔ باز شدن صفحه «آموزش» می‌بیند:
 * یک مجموعهٔ کوچک جملهٔ فارسی برچسب‌خورده، سپس با هموارسازی لاپلاس
 * احتمال هر واژه در هر نیت را می‌شمارد. در پیش‌بینی، لگاریتم احتمال
 *‌ها جمع می‌شود تا عدد سرریز نکند و سپس با softmax به اطمینان ۰ تا ۱
 * تبدیل می‌شود.
 *
 * چرا خودمان؟ نصب هیچ بسته‌ای مجاز نیست و کل سایت باید آفلاین کار کند.
 * این همان الگوریتم کلاسیک است، بی‌واسطه و قابل بازبینی.
 */

import { normalize, tokenize } from './nlp'

export type Intent = 'greet' | 'explain' | 'practice' | 'diagnose' | 'navigate' | 'calculate' | 'meta'

export type Guess = { intent: Intent; confidence: number }

type Sample = { intent: Intent; text: string }

/** مجموعهٔ آموزشی — جمله‌های واقعی که دانش‌آموز می‌نویسد. */
const TRAINING: Sample[] = [
  // سلام
  { intent: 'greet', text: 'سلام' },
  { intent: 'greet', text: 'سلام علیکم' },
  { intent: 'greet', text: 'درود' },
  { intent: 'greet', text: 'های' },
  { intent: 'greet', text: 'هلو' },
  { intent: 'greet', text: 'صبح بخیر' },
  { intent: 'greet', text: 'عصر بخیر' },
  { intent: 'greet', text: 'خداحافظ' },
  { intent: 'greet', text: 'خسته نباشید' },
  { intent: 'greet', text: 'سلام وقت بخیر' },
  // توضیح مفهوم
  { intent: 'explain', text: 'اصل شمول را توضیح بده' },
  { intent: 'explain', text: 'مجموعه تهی چیست' },
  { intent: 'explain', text: 'تفاوت اجتماع و اشتراک چیست' },
  { intent: 'explain', text: 'عددهای گویا را شرح بده' },
  { intent: 'explain', text: 'قضیه تالس را بگو' },
  { intent: 'explain', text: 'چگونه مجموعه را نمایش بدهیم' },
  { intent: 'explain', text: 'هدف این مبحث چیست' },
  { intent: 'explain', text: 'این درس را کامل شرح بده' },
  { intent: 'explain', text: 'رادیکال یعنی چه' },
  { intent: 'explain', text: 'قدر مطلق چیست' },
  { intent: 'explain', text: 'هم‌نهشتی چیست' },
  { intent: 'explain', text: 'می‌خواهم یاد بگیرم مجموعه چیست' },
  // تمرین
  { intent: 'practice', text: 'تمرین بده' },
  { intent: 'practice', text: 'چند سؤال حل کنم' },
  { intent: 'practice', text: 'سؤال بده تا حل کنم' },
  { intent: 'practice', text: 'از فصل اول سؤال بده' },
  { intent: 'practice', text: 'تمرین سطح متوسط بده' },
  { intent: 'practice', text: 'می‌خواهم تمرین کنم' },
  { intent: 'practice', text: 'یک سؤال از مبحث مجموعه بده' },
  { intent: 'practice', text: 'کاربرگ تمرین داری' },
  { intent: 'practice', text: 'می‌خواهم خودم را بسنجم' },
  { intent: 'practice', text: 'چند تا سؤال از بانک سؤال' },
  // تشخیص خطا
  { intent: 'diagnose', text: 'چرا غلط شد' },
  { intent: 'diagnose', text: 'اشتباه کردم' },
  { intent: 'diagnose', text: 'پاسخ من نادرست درآمد' },
  { intent: 'diagnose', text: 'چرا جوابم غلط است' },
  { intent: 'diagnose', text: 'برچسب خطای من چیست' },
  { intent: 'diagnose', text: 'کجا را اشتباه فهمیدم' },
  { intent: 'diagnose', text: 'دلیل خطایم را بگو' },
  { intent: 'diagnose', text: 'جوابم را بررسی کن نادرست است' },
  { intent: 'diagnose', text: 'اشتباهم را پیدا کن' },
  { intent: 'diagnose', text: 'چرا ۲۱ غلط درآمد' },
  // مسیریابی
  { intent: 'navigate', text: 'کجا بروم' },
  { intent: 'navigate', text: 'چطور بروم به بانک سؤال' },
  { intent: 'navigate', text: 'صفحه پیشرفت کجاست' },
  { intent: 'navigate', text: 'صفحه آزمون کجاست' },
  { intent: 'navigate', text: 'چطور وارد استودیو شوم' },
  { intent: 'navigate', text: 'نقشه سامانه کجاست' },
  { intent: 'navigate', text: 'مسیر یادگیری کجاست' },
  { intent: 'navigate', text: 'می‌خواهم به محاسبه‌گر بروم' },
  { intent: 'navigate', text: 'دفترچه نکته کجاست' },
  { intent: 'navigate', text: 'کدام بخش برای آزمون ساختن است' },
  // حساب
  { intent: 'calculate', text: '۱۲+۹ چند است' },
  { intent: 'calculate', text: 'حساب کن ۲۵×۴' },
  { intent: 'calculate', text: '۱۰۰−۳۷ چند است' },
  { intent: 'calculate', text: 'این عبارت را حساب کن ۲+۲' },
  { intent: 'calculate', text: '۲^۵ چند است' },
  { intent: 'calculate', text: 'محاسبه کن ۵۰÷۴' },
  { intent: 'calculate', text: '۳۰ درصد ۲۰۰ چند است' },
  // دربارهٔ خودش
  { intent: 'meta', text: 'تو چی هستی' },
  { intent: 'meta', text: 'چطور کار می‌کنی' },
  { intent: 'meta', text: 'از چه الگوریتمی استفاده می‌کنی' },
  { intent: 'meta', text: 'هوش مصنوعی هستی' },
  { intent: 'meta', text: 'کی هستی' },
  { intent: 'meta', text: 'چه کاری می‌توانی بکنی' },
  { intent: 'meta', text: 'نام تو چیست' },
  { intent: 'meta', text: 'آیا آفلاین کار می‌کنی' },
  { intent: 'meta', text: 'از چه ساخته شده‌ای' },
  { intent: 'meta', text: 'خودت را معرفی کن' },
]

const INTENTS: Intent[] = ['greet', 'explain', 'practice', 'diagnose', 'navigate', 'calculate', 'meta']

/** تعداد جمله‌های مجموعهٔ آموزشی — برای گزارش صادقانه به کاربر. */
export const TRAINING_SIZE = TRAINING.length

type Model = {
  /** لگاریتم احتمال پیشین هر نیت */
  logPrior: Map<Intent, number>
  /** شمارش واژه در هر نیت */
  counts: Map<Intent, Map<string, number>>
  /** مجموع طول هر نیت */
  totals: Map<Intent, number>
  vocabSize: number
}

/** آموزش مدل با هموارسازی لاپلاس (α = 1). */
function train(samples: Sample[]): Model {
  const counts = new Map<Intent, Map<string, number>>()
  const totals = new Map<Intent, number>()
  const docsPer = new Map<Intent, number>()
  const vocab = new Set<string>()
  for (const i of INTENTS) {
    counts.set(i, new Map())
    totals.set(i, 0)
    docsPer.set(i, 0)
  }
  for (const s of samples) {
    const bag = counts.get(s.intent)!
    docsPer.set(s.intent, (docsPer.get(s.intent) ?? 0) + 1)
    for (const t of tokenize(s.text, { keepStopwords: true })) {
      bag.set(t, (bag.get(t) ?? 0) + 1)
      totals.set(s.intent, (totals.get(s.intent) ?? 0) + 1)
      vocab.add(t)
    }
  }
  const logPrior = new Map<Intent, number>()
  const totalDocs = samples.length
  for (const i of INTENTS) logPrior.set(i, Math.log((docsPer.get(i) ?? 0) / totalDocs))
  return { logPrior, counts, totals, vocabSize: vocab.size }
}

const MODEL = train(TRAINING)

/** پیش‌بینی نیت با جمع لگاریتم احتمال‌ها و softmax. */
export function classify(text: string): Guess {
  const tokens = tokenize(text, { keepStopwords: true })
  const V = MODEL.vocabSize || 1
  const scores = new Map<Intent, number>()
  for (const intent of INTENTS) {
    const bag = MODEL.counts.get(intent)!
    const total = MODEL.totals.get(intent) ?? 0
    let logp = MODEL.logPrior.get(intent) ?? -20
    for (const t of tokens) {
      const f = bag.get(t) ?? 0
      logp += Math.log((f + 1) / (total + V))
    }
    scores.set(intent, logp)
  }
  // softmax پایدار
  let max = -Infinity
  for (const v of scores.values()) if (v > max) max = v
  let sum = 0
  const exps = new Map<Intent, number>()
  for (const [i, v] of scores) {
    const e = Math.exp(v - max)
    exps.set(i, e)
    sum += e
  }
  let best: Intent = 'explain'
  let bestV = -Infinity
  for (const [i, v] of exps) {
    if (v > bestV) {
      bestV = v
      best = i
    }
  }
  return { intent: best, confidence: sum > 0 ? bestV / sum : 0 }
}

/* ───────────── قواعد پردوقت برای فارسی محاوره‌ای ───────────── */

const GREET_WORDS = new Set(['سلام', 'سلا', 'های', 'هلو', 'درود', 'خداحافظ', 'فعلا', 'خداحافظی'])
const GREET_RE = /^(سلام|درود|های|هلو|صبح بخیر|عصر بخیر|شب بخیر|خداحافظ|خسته نباشید|سلا)/
const META_RE =
  /(الگوریتم|هوش مصنوعی|چطور کار می‌کنی|چگونه کار می‌کنی|تو چی|تو کی|خودت|از چه ساخته|نام تو|چه کاری می‌توانی|معرفی کن|آفلاین هستی)/
const DIAGNOSE_RE = /(غلط|نادرست|اشتباه|برچسب خطا|دلیل خطا|خراب درآمد|پیدا کن)/

/**
 * تشخیص نیت: اول قواعد پردوقت فارسی، بعد Naive Bayes.
 * خروجی همان Guess است تا مصرف‌کننده یک راه داشته باشد.
 */
export function detectIntent(text: string): Guess {
  const t = normalize(text).trim()
  const words = t.split(/\s+/).filter(Boolean)
  if (
    words.length &&
    words.length <= 4 &&
    (GREET_RE.test(t) || words.every((w) => GREET_WORDS.has(w.replace(/[؟!.,]/g, ''))))
  ) {
    return { intent: 'greet', confidence: 1 }
  }
  if (META_RE.test(t)) return { intent: 'meta', confidence: 0.95 }
  if (DIAGNOSE_RE.test(t)) return { intent: 'diagnose', confidence: 0.95 }
  return classify(text)
}

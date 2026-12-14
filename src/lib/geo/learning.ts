/**
 * ─────────────────── مسیر یادگیری کارگاه ───────────────────
 * چالش‌های «بساز که…» را به مبحث‌های درس‌نامه گره می‌زند و پیشرفت
 * دانش‌آموز را روی همین دستگاه نگه می‌دارد.
 *
 * چرا این لایه؟
 *   چالش بدون مقصد، بازی است؛ مبحث بدون تمرین، خواندن. اینجا هر چالش
 *   یک «ایستگاه» است: هدفش، مبحثی که به آن وصل است، درس‌نامه‌ای که
 *   باید مرور شود، و نشان «حل شد / در جریان».
 *
 * همهٔ تابع‌ها خالص‌اند و `localStorage` را نمی‌بینند؛ خواندن و نوشتن
 * در کامپوننت با `useStored` انجام می‌شود تا این فایل در `geocheck`
 * بی‌مرورگر هم آزمون‌پذیر بماند.
 * ────────────────────────────────────────────────────────────────
 */

import type { TopicId } from '../../data/types'
import { TOPIC_LABEL } from '../../data/types'
import { lessonHref } from '../../data/topics'
import { CHALLENGES, evaluateChallenge } from './challenges'
import type { Scene } from './scene'

/* ───────────────────── ایستگاه‌ها ───────────────────── */

/** یک ایستگاه از مسیر: یک چالش، مبحثش و گام‌های مرور. */
export type PathStage = {
  id: string
  /** شمارهٔ ایستگاه، از یک */
  order: number
  /** عنوان کوتاه برای فهرست مسیر */
  title: string
  /** چه چیزی باید ساخته شود، یک‌خطی */
  goal: string
  /** شناسهٔ چالش در `challenges.ts` */
  challengeId: string
  /** مبحث درس‌نامه که این چالش تمرینش است */
  topic: TopicId
  /** چرا این تمرین به این مبحث وصل است */
  link: string
  /** پیش‌نیاز این ایستگاه (اختیاری) */
  needs?: string
  /** چه وقت باید برگشت و درس‌نامه را مرور کرد */
  reviewWhen: string
}

/**
 * ترتیب مسیر از آسان به سخت و از ثابت‌بودن به تغییر شکل:
 *   نقطه↔خط → عمود و موازی → مثلث → دایره‌ها.
 */
export const LEARNING_PATH: PathStage[] = [
  {
    id: 'stage-midpoint',
    order: 1,
    title: 'وسط پاره',
    goal: 'وسط پارهٔ AB را با هر روشی بساز.',
    challengeId: 'midpoint',
    topic: 'geo-congruence',
    link: 'وسط پاره، پایهٔ هم‌نهشتی است: دو مثلثی که وسط و رأس مشترک دارند، با دو ضلع و زاویه برابر می‌شوند.',
    reviewWhen: 'اگر نقطهٔ ساخته‌شده با کشیدنِ A یا B جابه‌جا نشد، به بخش «رسم وابسته» برگرد.',
  },
  {
    id: 'stage-parallel',
    order: 2,
    title: 'خط موازی',
    goal: 'از نقطهٔ P خطی موازی d بساز.',
    challengeId: 'parallel',
    topic: 'geo-reasoning',
    link: 'موازی‌سازی همان استدلال «زاویه‌های تبادلی برابر» است؛ ساختنش یعنی دیدنِ آن استدلال در عمل.',
    needs: 'stage-midpoint',
    reviewWhen: 'اگر خط ساخته‌شده با چرخاندن صفحه موازی نماند، ابزار «موازی» را دوباره امتحان کن.',
  },
  {
    id: 'stage-perpendicular',
    order: 3,
    title: 'عمود از نقطه',
    goal: 'از P خطی عمود بر d بساز.',
    challengeId: 'perpendicular',
    topic: 'geo-proof',
    link: 'عمود، کوتاه‌ترین فاصله به خط است؛ اثبات قضیهٔ فیثاغورس و مساحت مثلث روی همین بنا شده.',
    needs: 'stage-parallel',
    reviewWhen: 'اگر عمود و موازی را با هم اشتباه گرفتی، درس‌نامهٔ «آشنایی با اثبات» را مرور کن.',
  },
  {
    id: 'stage-equilateral',
    order: 4,
    title: 'مثلث متساوی‌الاضلاع',
    goal: 'روی پارهٔ AB مثلث متساوی‌الاضلاع بساز.',
    challengeId: 'equilateral',
    topic: 'geo-congruence',
    link: 'دو کمان هم‌شعاع، رأس سوم را می‌سازد — همان معیار «سه ضلع برابر» که در هم‌نهشتی می‌خوانیم.',
    needs: 'stage-midpoint',
    reviewWhen: 'اگر رأس سوم به اندازهٔ AB نرسید، شعاع کمان را دوباره اندازه بگیر.',
  },
  {
    id: 'stage-bisector',
    order: 5,
    title: 'نیمساز زاویه',
    goal: 'خطی بساز که زاویهٔ A را دو نیم کند.',
    challengeId: 'bisector',
    topic: 'geo-proof',
    link: 'هر نقطهٔ نیمساز از دو بازو به یک اندازه دور است؛ همین ویژگی، پایهٔ اثبات قضیهٔ نیمساز است.',
    needs: 'stage-equilateral',
    reviewWhen: 'اگر نیمساز دو بازو را مساوی تقسیم نکرد، ترتیب انتخاب نقطه‌ها را عوض کن: بازو، رأس، بازو.',
  },
  {
    id: 'stage-circumcircle',
    order: 6,
    title: 'دایرهٔ محیطی',
    goal: 'دایره‌ای بساز که از هر سه رأس مثلث بگذرد.',
    challengeId: 'circumcircle',
    topic: 'geo-problem-solving',
    link: 'مرکز دایرهٔ محیطی، تقاطع دو عمودمنصف است؛ پرسشی که در حل مسئلهٔ هندسه بسیار پیش می‌آید.',
    needs: 'stage-perpendicular',
    reviewWhen: 'اگر دایره از یک رأس رد شد و از دو رأس دیگر نه، مرکز را از تقاطع عمودمنصف‌ها بگیر.',
  },
  {
    id: 'stage-incircle',
    order: 7,
    title: 'دایرهٔ محاطی',
    goal: 'دایره‌ای بساز که بر هر سه ضلع مماس باشد.',
    challengeId: 'incircle',
    topic: 'geo-problem-solving',
    link: 'مرکز دایرهٔ محاطی، تقاطع نیمسازهاست؛ منطق آن مثل دایرهٔ محیطی است، با «فاصله از ضلع» به‌جای «فاصله از رأس».',
    needs: 'stage-bisector',
    reviewWhen: 'اگر دایره از ضلع‌ها گذشته نه مماس، شعاع را از فاصلهٔ مرکز تا ضلع حساب کن.',
  },
  {
    id: 'stage-thales',
    order: 8,
    title: 'زاویهٔ قائمه با تالس',
    goal: 'نقطه‌ای روی دایره بساز که زاویهٔ آن با دو سر قطر ۹۰° شود.',
    challengeId: 'thales',
    topic: 'geo-similarity',
    link: 'قضیهٔ تالس: زاویهٔ محاطی روی قطر، قائمه است. کشیدنِ شکل، حدس زدن را به دیدن تبدیل می‌کند.',
    needs: 'stage-circumcircle',
    reviewWhen: 'اگر نقطه روی دو سر قطر افتاد، آن را کمی روی کمان جابه‌جا کن؛ روی سرهای قطر، زاویه تعریف نمی‌شود.',
  },
]

/** ایستگاه‌هایی که ایستگاه داده‌شده به آن‌ها نیاز دارد (زنجیرهٔ پیش‌نیاز). */
export function prerequisitesOf(id: string): string[] {
  const stage = LEARNING_PATH.find((s) => s.id === id)
  if (!stage) return []
  const out: string[] = []
  let cur = stage
  while (cur.needs) {
    out.unshift(cur.needs)
    const next = LEARNING_PATH.find((s) => s.id === cur.needs)
    if (!next) break
    cur = next
  }
  return out
}

/** ایستگاه‌های بی‌پیش‌نیاز، برای شروع. */
export function starterStages(): PathStage[] {
  return LEARNING_PATH.filter((s) => !s.needs)
}

/** پیدا کردن ایستگاه با شناسه. */
export function stageById(id: string): PathStage | undefined {
  return LEARNING_PATH.find((s) => s.id === id)
}

/** ایستگاهی که یک چالش را می‌پوشاند. */
export function stageForChallenge(challengeId: string): PathStage | undefined {
  return LEARNING_PATH.find((s) => s.challengeId === challengeId)
}

/** نشانی درس‌نامهٔ مربوط به ایستگاه؛ `null` اگر درس‌نامه ندارد. */
export function lessonOf(stage: PathStage): string | null {
  return lessonHref(stage.topic)
}

/* ───────────────────── پیشرفت ───────────────────── */

/** وضعیت یک ایستگاه برای کاربر. */
export type StageStatus = 'locked' | 'open' | 'solved'

/** آنچه از پیشرفت کاربر نگه داشته می‌شود. */
export type PathProgress = {
  /** شناسهٔ چالش‌های حل‌شده */
  solved: string[]
  /** آخرین تلاش برای هر چالش: «نزدیک‌ترین درصد» */
  best: Record<string, number>
  /** تعداد بازکردن هر چالش */
  tries: Record<string, number>
  /** آخرین چالشی که کاربر باز کرده بود */
  last: string | null
  /** زمان آخرین تغییر، میلی‌ثانیهٔ اپوک */
  updatedAt: number
}

/** پیشرفت خالی. */
export function emptyProgress(): PathProgress {
  return { solved: [], best: {}, tries: {}, last: null, updatedAt: 0 }
}

/** آیا این مقدار شکل معتبر پیشرفت دارد؟ (ورودی localStorage ممکن است خراب باشد) */
export function isPathProgress(v: unknown): v is PathProgress {
  if (!v || typeof v !== 'object') return false
  const p = v as Record<string, unknown>
  return (
    Array.isArray(p.solved) &&
    p.solved.every((x) => typeof x === 'string') &&
    typeof p.best === 'object' &&
    p.best !== null &&
    typeof p.tries === 'object' &&
    p.tries !== null &&
    (p.last === null || typeof p.last === 'string') &&
    typeof p.updatedAt === 'number'
  )
}

/**
 * پاک‌سازی پیشرفت خوانده‌شده: فقط چالش‌های واقعی می‌مانند تا دادهٔ
 * کهنه یا دست‌کاری‌شده درصدها را باد نکند.
 */
export function sanitizeProgress(raw: unknown): PathProgress {
  if (!isPathProgress(raw)) return emptyProgress()
  const known = new Set(CHALLENGES.map((c) => c.id))
  const solved = [...new Set(raw.solved)].filter((id) => known.has(id))
  const best: Record<string, number> = {}
  const tries: Record<string, number> = {}
  for (const [id, v] of Object.entries(raw.best)) {
    if (!known.has(id) || typeof v !== 'number' || !Number.isFinite(v)) continue
    best[id] = Math.max(0, Math.min(100, Math.round(v)))
  }
  for (const [id, v] of Object.entries(raw.tries)) {
    if (!known.has(id) || typeof v !== 'number' || !Number.isFinite(v)) continue
    tries[id] = Math.max(0, Math.round(v))
  }
  return {
    solved,
    best,
    tries,
    last: raw.last && known.has(raw.last) ? raw.last : null,
    updatedAt: typeof raw.updatedAt === 'number' && raw.updatedAt > 0 ? raw.updatedAt : 0,
  }
}

/**
 * ثبت یک تلاش: اگر درصد از بهترین قبلی بیشتر باشد جای آن را می‌گیرد،
 * و اگر ۱۰۰ باشد چالش «حل‌شده» ثبت می‌شود. نتیجه شیء نو است.
 */
export function recordAttempt(
  progress: PathProgress,
  challengeId: string,
  percent: number,
  now = Date.now(),
): PathProgress {
  const pct = Math.max(0, Math.min(100, Math.round(percent)))
  const prevBest = progress.best[challengeId] ?? 0
  const solved = pct >= 100 && !progress.solved.includes(challengeId)
  return {
    solved: solved ? [...progress.solved, challengeId] : progress.solved,
    best: { ...progress.best, [challengeId]: Math.max(prevBest, pct) },
    tries: { ...progress.tries, [challengeId]: (progress.tries[challengeId] ?? 0) + 1 },
    last: challengeId,
    updatedAt: now,
  }
}

/** ثبت بازکردن یک چالش، بدون شمردن تلاش. */
export function setLast(progress: PathProgress, challengeId: string | null, now = Date.now()): PathProgress {
  if (progress.last === challengeId) return progress
  return { ...progress, last: challengeId, updatedAt: now }
}

/** پاک‌کردن حل‌شدن یک چالش؛ برای وقتی کاربر می‌خواهد دوباره از اول برود. */
export function resetStage(progress: PathProgress, challengeId: string, now = Date.now()): PathProgress {
  const best = { ...progress.best }
  delete best[challengeId]
  const tries = { ...progress.tries }
  delete tries[challengeId]
  return {
    ...progress,
    solved: progress.solved.filter((id) => id !== challengeId),
    best,
    tries,
    last: progress.last === challengeId ? null : progress.last,
    updatedAt: now,
  }
}

/** وضعیت ایستگاه: قفل، باز، حل‌شده. */
export function statusOf(stage: PathStage, progress: PathProgress): StageStatus {
  if (progress.solved.includes(stage.challengeId)) return 'solved'
  if (!stage.needs) return 'open'
  const need = stageById(stage.needs)
  if (!need) return 'open'
  return statusOf(need, progress) === 'solved' ? 'open' : 'locked'
}

/** گام بعدی پیشنهادی: نخستین ایستگاه باز؛ اگر نبود، نخستین ایستگاه قفل. */
export function nextStage(progress: PathProgress): PathStage | null {
  const open = LEARNING_PATH.find((s) => statusOf(s, progress) === 'open')
  if (open) return open
  const locked = LEARNING_PATH.find((s) => statusOf(s, progress) === 'locked')
  return locked ?? null
}

/** خلاصهٔ کلی مسیر. */
export type PathSummary = {
  total: number
  solved: number
  open: number
  locked: number
  /** درصد حل‌شده‌ها، ۰ تا ۱۰۰ */
  percent: number
  /** ایستگاه‌های حل‌شده به ترتیب مسیر */
  solvedStages: PathStage[]
  /** بهترین درصدها برای ایستگاه‌های ناتمام */
  inProgress: { stage: PathStage; best: number }[]
}

/** خلاصهٔ مسیر از روی پیشرفت. */
export function summarizePath(progress: PathProgress): PathSummary {
  const statuses = LEARNING_PATH.map((s) => ({ stage: s, status: statusOf(s, progress) }))
  const solvedStages = statuses.filter((x) => x.status === 'solved').map((x) => x.stage)
  const open = statuses.filter((x) => x.status === 'open').length
  const locked = statuses.filter((x) => x.status === 'locked').length
  const inProgress = statuses
    .filter((x) => x.status !== 'solved' && (progress.best[x.stage.challengeId] ?? 0) > 0)
    .map((x) => ({ stage: x.stage, best: progress.best[x.stage.challengeId] ?? 0 }))
  return {
    total: LEARNING_PATH.length,
    solved: solvedStages.length,
    open,
    locked,
    percent: LEARNING_PATH.length ? Math.round((solvedStages.length / LEARNING_PATH.length) * 100) : 0,
    solvedStages,
    inProgress,
  }
}

/* ───────────────────── آزمون یک مرحله روی صحنه ───────────────────── */

/** نتیجهٔ آزمون یک ایستگاه روی صحنهٔ کنونی. */
export type StageProbe = {
  stage: PathStage
  passed: boolean
  /** درصد سنجه‌های برقرار، ۰ تا ۱۰۰ */
  percent: number
  /** نخستین سنجهٔ برقرارنشده، برای راهنمایی */
  hint: string
}

/**
 * سنجش یک ایستگاه روی صحنه؛ از همان `evaluateChallenge` استفاده
 * می‌کند تا دو جای برنامه دو تعریف از «حل شد» نداشته باشند.
 */
export function probeStage(stage: PathStage, scene: Scene): StageProbe | null {
  const challenge = CHALLENGES.find((c) => c.id === stage.challengeId)
  if (!challenge) return null
  const r = evaluateChallenge(challenge, scene)
  const firstFail = r.checks.find((c) => !c.ok)
  return {
    stage,
    passed: r.passed,
    percent: r.progress,
    hint: r.passed ? 'حل شد' : (firstFail?.title ?? r.checks[0]?.title ?? 'هنوز کامل نشده'),
  }
}

/** سنجش همهٔ ایستگاه‌های باز و حل‌شده روی یک صحنه. */
export function probeAll(scene: Scene): StageProbe[] {
  return LEARNING_PATH.map((s) => probeStage(s, scene)).filter((p): p is StageProbe => p !== null)
}

/* ───────────────────── خروجی متنی ───────────────────── */

/** متن خوانا از وضعیت مسیر، برای رونوشت یا چاپ. */
export function pathToText(progress: PathProgress): string {
  const sum = summarizePath(progress)
  const lines: string[] = [`مسیر یادگیری کارگاه هندسه — ${sum.solved} از ${sum.total} ایستگاه`, '']
  for (const s of LEARNING_PATH) {
    const st = statusOf(s, progress)
    const mark = st === 'solved' ? '✓' : st === 'open' ? '○' : '×'
    lines.push(`${mark} ${s.order}. ${s.title} — ${s.goal}`)
    if (st === 'solved') lines.push(`    حل شد — ${TOPIC_LABEL[s.topic]}`)
    else if (st === 'open') lines.push(`    باز — ${s.reviewWhen}`)
    else lines.push('    قفل: اول ایستگاه پیش‌نیاز را حل کن')
  }
  return lines.join('\n')
}

/** چالش‌های حل‌شده‌ای که هنوز در مسیر آمده‌اند ولی ایستگاه ندارند. */
export function unplacedSolved(progress: PathProgress): string[] {
  const placed = new Set(LEARNING_PATH.map((s) => s.challengeId))
  return progress.solved.filter((id) => !placed.has(id))
}

/**
 * ─────────────────── بازبینی خودکار دادهٔ محتوا ───────────────────
 * این اسکریپت همان چیزهایی را می‌سنجد که ادعا می‌کنیم، تا هیچ ادعایی
 * بدون اجرا نماند. عمداً بدون هیچ وابستگی تازه نوشته شده و فقط
 * از `node` استفاده می‌کند.
 *
 * اجرا:  node scripts/audit.mjs
 * (به‌صورت خودکار در `npm run audit` و در گام «بررسی کیفیت» اجرا می‌شود.)
 * ──────────────────────────────────────────────────────────────────
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, extname } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = new URL('..', import.meta.url).pathname
const failures = []
const notes = []

function ok(msg) {
  notes.push(`  ✓ ${msg}`)
}
function bad(msg) {
  failures.push(msg)
}

/** ساخت یک ماژول موقت که دادهٔ تایپ‌اسکریپت را به جاوااسکریپت تبدیل می‌کند. */
function loadData() {
  const entry = join(root, 'audit-entry.ts')
  const out = join(root, 'audit-out')
  writeFileSync(
    entry,
    `import { questions } from './src/data/questions'
import { allTopics } from './src/data/curriculum'
import { ERROR_TAGS } from './src/data/types'
import { lessonHref, hasOwnLesson } from './src/data/topics'
export const data = { questions, allTopics, ERROR_TAGS, lessonHref, hasOwnLesson }
`,
  )
  const r = spawnSync(
    'npx',
    ['vite', 'build', '--ssr', 'audit-entry.ts', '--outDir', 'audit-out', '--emptyOutDir', '--logLevel', 'error'],
    { cwd: root, encoding: 'utf8' },
  )
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr)
    throw new Error('ساخت ماژول داده شکست خورد')
  }
  return { entry, out }
}

const { entry, out } = loadData()
const { data } = await import(join(out, 'audit-entry.js'))
const { questions, allTopics, ERROR_TAGS, lessonHref, hasOwnLesson } = data

/* ─────────────── ۱) هر گزینهٔ نادرست یک خطای مشخص دارد ─────────────── */

let guessTags = 0
let badTagShape = 0
for (const q of questions) {
  if (q.wrongNotes.length !== q.choices.length - 1) badTagShape++
  for (const n of q.wrongNotes) {
    if (!(n.tag in ERROR_TAGS)) bad(`برچسب ناشناخته در ${q.id}: ${n.tag}`)
    if (n.tag === 'no-error-just-guess') guessTags++
  }
}
if (badTagShape) bad(`${badTagShape} سؤال تعداد یادداشت خطا با تعداد گزینه‌ها نمی‌خواند`)
if (guessTags) bad(`${guessTags} گزینه با برچسب «حدس بدون مبنا» مانده است`)
else ok(`در هر ${questions.length} سؤال، هر گزینهٔ نادرست برچسب خطای واقعی دارد (صفر «حدس بدون مبنا»)`)
if (!badTagShape) ok('تعداد یادداشت خطا با تعداد گزینه‌های نادرست در همهٔ سؤال‌ها برابر است')

/* ─────────────── ۲) هر برچسب تعریف‌شده به کار رفته است ─────────────── */

const used = new Set(questions.flatMap((q) => q.wrongNotes.map((n) => n.tag)))
const unused = Object.keys(ERROR_TAGS).filter((t) => t !== 'no-error-just-guess' && !used.has(t))
if (unused.length) bad(`برچسب تعریف‌شده ولی بی‌استفاده: ${unused.join(', ')}`)
else ok('همهٔ برچسب‌های خطا (به‌جز برچسب احتیاطی) در بانک سؤال استفاده شده‌اند')

/* ─────────────── ۳) لینک درس‌نامه برای هر مبحث ─────────────── */

const curriculumIds = new Set(allTopics.map((t) => t.id))
const questionTopics = [...new Set(questions.map((q) => q.topic))]
for (const t of questionTopics) {
  const href = lessonHref(t)
  const id = href ? href.replace('/learn/', '') : null
  if (href && !curriculumIds.has(id)) bad(`لینک درس‌نامهٔ ${t} به مبحث ناموجود ${id} می‌رود`)
  if (href && !href.startsWith('/learn/')) bad(`لینک درس‌نامهٔ ${t} شکل درستی ندارد: ${href}`)
  if (!hasOwnLesson(t) && href === `/learn/${t}`) bad(`${t} درس‌نامه ندارد ولی لینک به خودش می‌رود`)
}
ok(`${questionTopics.length} مبحث دارای سؤال، همه به یک درس‌نامهٔ موجود resolve می‌شوند`)

/* ─────────────── ۴) هیچ شناسهٔ تسک در متن کاربر ─────────────── */

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, acc)
    else if (['.ts', '.tsx'].includes(extname(p))) acc.push(p)
  }
  return acc
}
const srcFiles = walk(join(root, 'src'))
const taskRefs = []
for (const f of srcFiles) {
  const text = readFileSync(f, 'utf8')
  text.split('\n').forEach((line, i) => {
    // شناسهٔ تسک فقط در کامنت‌های بالای فایل مجاز است، آن هم برای ردیابی داخلی.
    const inComment = /^\s*(\*|\/\/|\/\*)/.test(line)
    if (/T-\d{3}/.test(line) && !inComment) taskRefs.push(`${f.replace(root, '')}:${i + 1}`)
  })
}
if (taskRefs.length) bad(`شناسهٔ تسک در متن دیده‌شده به کاربر: ${taskRefs.join(', ')}`)
else ok('هیچ شناسهٔ تسکی در متن کاربرپسند باقی نمانده است')

/* ─────────────── ۵) لینک دستی درس‌نامه ممنوع ─────────────── */

const manualLinks = []
// خودِ `src/data/topics.ts` تنها جایی است که این نگاشت مجاز است.
const SOURCE_OF_TRUTH = join(root, 'src/data/topics.ts')
for (const f of srcFiles) {
  if (f === SOURCE_OF_TRUTH) continue
  const text = readFileSync(f, 'utf8')
  if (/=== 'applied' \?/.test(text) || /topic === 'applied'/.test(text)) manualLinks.push(f.replace(root, ''))
}
if (manualLinks.length) bad(`نگاشت دستی مبحث به درس‌نامه در: ${manualLinks.join(', ')}`)
else ok('هیچ صفحه‌ای نگاشت دستی «مبحث ← درس‌نامه» ندارد؛ همه از lessonHref می‌آیند')

/* ─────────────── ۶) هر مبحث هر سه سطح را دارد ─────────────── */

const levelGaps = []
for (const t of allTopics) {
  const counts = { basic: 0, mid: 0, advanced: 0 }
  for (const s of t.sections) counts[s.level ?? 'basic']++
  const missing = Object.entries(counts)
    .filter(([, n]) => n === 0)
    .map(([l]) => l)
  if (missing.length) levelGaps.push(`${t.id}: ${missing.join(', ')}`)
}
if (levelGaps.length) bad(`مبحث بدون همهٔ سطح‌ها: ${levelGaps.join(' | ')}`)
else ok('هر شش مبحث دست‌کم یک بخش پایه، یک متوسط و یک پیشرفته دارد')

const multiLevelChecks = allTopics.filter((t) => new Set(t.checks.map((c) => c.level ?? 'basic')).size > 1)
if (multiLevelChecks.length !== allTopics.length) bad('بعضی مبحث‌ها خودآزمایی چندسطحی ندارند')
else ok('خودآزمایی هر مبحث بیش از یک سطح دارد، پس دانش‌آموز می‌تواند خودش را بسنجد')

/* ─────────────── ۶.۵) نشانه‌گذاری markdown در متن ممنوع ─────────────── */

/**
 * رندر متن درس‌نامه فقط `$…$` را می‌شناسد. ستارهٔ دوتایی یا آکولاد مربعی
 * در متن، عیناً روی صفحه دیده می‌شود — یک بار همین اتفاق افتاد و در
 * نسخهٔ منتشرشده دیده شد. این گیت جلوی تکرارش را می‌گیرد.
 */
const mdLeaks = []
const walkText = (obj, where) => {
  if (typeof obj === 'string') {
    if (/\*\*|\[/.test(obj)) mdLeaks.push(`${where}: ${obj.slice(0, 40)}…`)
    return
  }
  if (Array.isArray(obj)) obj.forEach((v, i) => walkText(v, `${where}[${i}]`))
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) walkText(v, `${where}.${k}`)
}
for (const t of allTopics) {
  walkText(t.sections, t.id)
  walkText(t.checks, t.id)
  walkText(t.goals, t.id)
  walkText(t.mistakes, t.id)
  walkText(t.examples, t.id)
}
if (mdLeaks.length) bad(`نشانهٔ markdown در متن: ${mdLeaks.slice(0, 5).join(' | ')}`)
else ok('هیچ ستارهٔ دوتایی یا براکت markdown در متن درس‌نامه نمانده')

/* ─────────────── ۶.۶) هر مبحث در هر سطح سؤال دارد ─────────────── */

const Q_LEVELS = ['basic', 'mid', 'advanced']
const levelOfQ = (q) => q.level ?? 'basic'
const perTopicLevels = []
for (const t of allTopics) {
  const qs = questions.filter((q) => q.topic === t.id)
  if (!qs.length) continue
  const missing = Q_LEVELS.filter((lv) => !qs.some((q) => levelOfQ(q) === lv))
  if (missing.length) perTopicLevels.push(`${t.id}: ${missing.join(', ')}`)
}
if (perTopicLevels.length) bad(`مبحث بدون سؤال در بعضی سطح‌ها: ${perTopicLevels.join(' | ')}`)
else {
  const table = allTopics
    .filter((t) => questions.some((q) => q.topic === t.id))
    .map((t) => {
      const qs = questions.filter((q) => q.topic === t.id)
      const c = Q_LEVELS.map((lv) => qs.filter((q) => levelOfQ(q) === lv).length)
      return `${t.id} ${c.join('/')}`
    })
  ok(`هر مبحث در هر سه سطح سؤال دارد (پایه/متوسط/پیشرفته): ${table.join(' · ')}`)
}

const unknownLevel = questions.filter((q) => q.level && !Q_LEVELS.includes(q.level))
if (unknownLevel.length) bad(`سطح ناشناخته در: ${unknownLevel.map((q) => q.id).join(', ')}`)

/* ─────────────── ۶.۷) شناسهٔ سؤال یکتا ─────────────── */

const ids = questions.map((q) => q.id)
const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
if (dup.length) bad(`شناسهٔ سؤال تکراری: ${[...new Set(dup)].join(', ')}`)
else ok(`شناسهٔ هر ${ids.length} سؤال یکتاست`)

/* ─────────────── ۷) هر مبحث درس‌نامه سؤال دارد ─────────────── */

const orphan = allTopics.filter((t) => !questionTopics.includes(t.id))
if (orphan.length) bad(`مبحث بدون سؤال: ${orphan.map((t) => t.id).join(', ')}`)
else ok('هر مبحث درس‌نامه دست‌کم یک سؤال تمرین دارد')

/* ─────────────── گزارش ─────────────── */

spawnSync('rm', ['-rf', out, entry])
console.log(notes.join('\n'))
if (failures.length) {
  console.error('\n✗ بازبینی داده شکست خورد:')
  for (const f of failures) console.error(`  • ${f}`)
  process.exit(1)
}
console.log('\n✓ همهٔ بازبینی‌های داده سبز است.')

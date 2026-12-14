/**
 * ─────────────────── بازبینی ریاضی سؤال‌های عددی ───────────────────
 * برای سؤال‌هایی که صورت مسئله و گزینه‌هایشان عددی است، این اسکریپت
 * جواب را از روی خود صورت مسئله دوباره حساب می‌کند و با گزینهٔ
 * علامت‌خورده مقایسه می‌کند. اگر یکی نخواند، انتشار متوقف می‌شود.
 *
 * چرا؟ چون در همین پروژه سؤالی پیدا شد که پاسخ درستش علامت نخورده بود
 * و ادعای «همه را بازبینی کردم» کافی نیست. هرجا دستی نوشته شده، این
 * اسکریپت مستقل حساب می‌کند.
 * ──────────────────────────────────────────────────────────────────
 */

import { writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = new URL('..', import.meta.url).pathname
const entry = join(root, 'mathcheck-entry.ts')
const out = join(root, 'mathcheck-out')

writeFileSync(
  entry,
  `import { questions } from './src/data/questions'
export const all = questions
`,
)
const build = spawnSync(
  'npx',
  ['vite', 'build', '--ssr', 'mathcheck-entry.ts', '--outDir', 'mathcheck-out', '--emptyOutDir', '--logLevel', 'error'],
  { cwd: root, encoding: 'utf8' },
)
if (build.status !== 0) {
  console.error(build.stdout, build.stderr)
  process.exit(1)
}
const { all } = await import(join(out, 'mathcheck-entry.js'))

/**
 * گزینه را به عدد تبدیل می‌کند. اگر گزینه شکل بستهٔ جبری داشته باشد
 * (کسر یا ضریب رادیکال) هم خوانده می‌شود، چون بعضی پاسخ‌های درست
 * عمداً به شکل ساده‌شده نوشته شده‌اند: `$2√5$` یا `$5/6$`.
 * اگر قابل خواندن نبود null برمی‌گردد و آن سؤال از این بازبینی رد می‌شود.
 */
function num(choice) {
  const plain = choice
    .replace(/\$/g, '')
    // گزینه‌ای که خودش یک تساوی است (مثل «|6 − (−4)| = 10») → سمت راست
    .replace(/^[^=]+=\s*/, '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٫،]/g, '.')
    .replace(/(متر|درجه|سانتی‌متر|نفر)/g, '')
    .replace(/\s+/g, '')
    .trim()

  // عدد ساده
  if (/^-?\d+(\.\d+)?$/.test(plain)) return Number(plain)

  // کسر ساده: a/b
  const frac = plain.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
  if (frac) return Number(frac[1]) / Number(frac[2])

  // ضریب رادیکال: a√b یا a√{b}
  const rad = plain.match(/^(-?\d+(?:\.\d+)?)?√\{?(\d+(?:\.\d+)?)\}?$/)
  if (rad) return Number(rad[1] ?? 1) * Math.sqrt(Number(rad[2]))

  // رادیکال تنها
  const bare = plain.match(/^√\{?(\d+(?:\.\d+)?)\}?$/)
  if (bare) return Math.sqrt(Number(bare[1]))

  return null
}

/**
 * هر قاعده: شناسهٔ سؤال + تابعی که از خود صورت مسئله جواب را حساب می‌کند.
 * عمداً صریح و دستی نوشته شده‌اند؛ هیچ حدسی از روی گزینه‌ها زده نمی‌شود.
 */
const CASES = {
  'q-s3-01': () => 12 + 9 - 4,
  'q-s3-02': () => 25 - (12 + 10 - 5),
  'q-s3-04': () => 25 + 20 - 30,
  'q-s3-06': () => 18 + 15 - 8,
  'q-s3-07': () => 7 + 5 - 10,
  'q-s3-09': () => 14 + 11 - 20,
  'q-s3-10': () => 25 + 20 - (40 - 10),
  'q-ap-01': () => 200 - (120 + 80 - 40),
  'q-ap-02': () => 20 - 8,
  'q-ap-04': () => 30 + 25 - 50,
  'q-ap-06': () => 40 + 35 - 15 - 15,
  'q-ra-06': () => 32 + 28 - 50,
  'q-r2-02': () => Math.sqrt(9) + Math.sqrt(16),
  'q-r2-09': () => Math.sqrt(2) * Math.sqrt(8),
  'q-r3-05': () => Math.abs(-2 - 6),
  'q-r3-07': () => Math.abs(3 - 10),
  'q-ra-02': () => Math.abs(6 - -4),
  'q-ra-05': () => Math.sqrt(6 ** 2 + 8 ** 2),
  'q-r1-10': () => 5 / 6,
  'q-ra-03': () => Math.sqrt(20),
}

const failures = []
const checked = []

for (const q of all) {
  const rule = CASES[q.id]
  if (!rule) continue
  const expected = rule()
  const given = num(q.choices[q.correct])
  const ok = given !== null && Math.abs(given - expected) < 1e-9
  checked.push(q.id)
  if (!ok) failures.push(`${q.id}: حساب مستقل ${expected} می‌دهد، ولی گزینهٔ علامت‌خورده «${q.choices[q.correct]}» است`)
}

/* بررسی ساختاری اضافه: پاسخ باید در بازهٔ گزینه‌ها باشد و چهار گزینه یکتا */
for (const q of all) {
  if (new Set(q.choices).size !== q.choices.length) failures.push(`${q.id}: گزینهٔ تکراری دارد`)
  if (q.correct < 0 || q.correct >= q.choices.length) failures.push(`${q.id}: شمارهٔ پاسخ بیرون بازه است`)
  if (q.wrongNotes.length !== q.choices.length - 1) failures.push(`${q.id}: یادداشت خطا کم یا زیاد است`)
}

/* بررسی گزینه‌ها با حساب: هیچ گزینهٔ نادرستِ عددی نباید برابر جواب باشد */
for (const q of all) {
  const rule = CASES[q.id]
  if (!rule) continue
  const expected = rule()
  q.choices.forEach((c, i) => {
    if (i === q.correct) return
    const v = num(c)
    if (v !== null && Math.abs(v - expected) < 1e-9) failures.push(`${q.id}: گزینهٔ نادرست ${i} هم برابر جواب است`)
  })
}

rmSync(out, { recursive: true, force: true })
rmSync(entry, { force: true })

console.log(`  ✓ ${checked.length} سؤال عددی با حساب مستقل بازبینی شد`)
const skipped = all.filter((q) => !CASES[q.id]).length
console.log(`  · ${skipped} سؤال کیفی/استدلالی از این بازبینی بیرون است (حساب خودکار ندارد)`)
if (failures.length) {
  console.error('\n✗ بازبینی ریاضی شکست خورد:')
  for (const f of failures) console.error(`  • ${f}`)
  process.exit(1)
}
console.log('✓ پاسخ همهٔ سؤال‌های عددی با حساب مستقل می‌خواند.')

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
 * ─────────────────── خواندن گزینه به‌صورت عبارت ریاضی ───────────────────
 * گزینه‌ها همیشه عدد خالی نیستند: «$2√5 / 5$»، «$(12 − 4√2)/7$»،
 * «گویا، برابر ۰٫۳». به‌جای الگو‌های جدا برای هر شکل، یک پارسر کوچک
 * نوشته شده که عبارت را با همان اولویت حساب مدرسه می‌خواند.
 * اگر نتوانست بخواند، null برمی‌گرداند تا آن سؤال از این بازبینی رد شود
 * (و همان‌جا در گزارش شمرده شود، نه بی‌صدا).
 * ────────────────────────────────────────────────────────────────────────
 */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

function normalize(text) {
  return (
    text
      // ارقام فارسی و عربی
      .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      // علامت‌های ریاضی هم‌معنی
      .replace(/[−–—]/g, '-')
      .replace(/[×∗]/g, '*')
      .replace(/[÷∕]/g, '/')
      .replace(/[٫،]/g, (m) => (m === '٫' ? '.' : ' '))
      .replace(/\$/g, '')
      // براکت‌های نمایشی
      .replace(/[{}]/g, '')
      // واژه‌های فارسی را بردار (گزینه‌هایی مثل «گویا، برابر ۰٫۳»)
      .replace(/[\u0600-\u06FF]+/g, ' ')
      .replace(/\s+/g, '')
  )
}

/**
 * گزینه‌هایی مثل «$|6 − (−4)| = 10$» یا «x = ۵» مقدار را سمت راست «=» دارند.
 * میله‌های قدر مطلق هم برای حساب حذف می‌شوند (پرانتز کار همان را می‌کند).
 */
function numericPart(text) {
  const normalized = normalize(text)
  const tail = normalized.includes('=') ? normalized.slice(normalized.lastIndexOf('=') + 1) : normalized
  return tail.replace(/\|/g, '')
}

/** عبارت را می‌خواند؛ هر خطا یعنی null. */
function parseExpr(src, pos = { i: 0 }) {
  const peek = () => src[pos.i]

  function parseSum() {
    let value = parseProduct()
    if (value === null) return null
    while (peek() === '+' || peek() === '-') {
      const op = src[pos.i++]
      const right = parseProduct()
      if (right === null) return null
      value = op === '+' ? value + right : value - right
    }
    return value
  }

  function parseProduct() {
    let value = parseUnary()
    if (value === null) return null
    for (;;) {
      const ch = peek()
      if (ch === '*' || ch === '/') {
        pos.i++
        const right = parseUnary()
        if (right === null) return null
        value = ch === '*' ? value * right : value / right
      } else if (ch === '(' || ch === '√' || /[0-9.]/.test(ch ?? '')) {
        // ضرب پنهان: 2√5 یا 3(4) یا 2 3
        const right = parseUnary()
        if (right === null) return null
        value = value * right
      } else break
    }
    return value
  }

  function parseUnary() {
    if (peek() === '-') {
      pos.i++
      const v = parseUnary()
      return v === null ? null : -v
    }
    if (peek() === '+') {
      pos.i++
      return parseUnary()
    }
    return parseAtom()
  }

  function parseAtom() {
    const ch = peek()
    if (ch === '√') {
      pos.i++
      const inner = parseUnary()
      return inner === null || inner < 0 ? null : Math.sqrt(inner)
    }
    if (ch === '(') {
      pos.i++
      const v = parseSum()
      if (v === null || peek() !== ')') return null
      pos.i++
      return v
    }
    const m = /^(\d+(\.\d+)?|\.\d+)/.exec(src.slice(pos.i))
    if (!m) return null
    pos.i += m[0].length
    return Number(m[0])
  }

  const value = parseSum()
  if (value === null || pos.i !== src.length) return null
  return value
}

/** گزینه را به عدد تبدیل می‌کند؛ اگر قابل خواندن نبود null. */
function num(choice) {
  const src = numericPart(choice)
  if (!src) return null
  try {
    return parseExpr(src, { i: 0 })
  } catch {
    return null
  }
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
  /* ── گسترش دوم ── */
  'q-s3-11': () => 18 + 15 - (30 - 5),
  'q-s3-12': () => 18 - 8,
  'q-s3-13': () => 20 + 15 - 30,
  'q-s3-14': () => 10 + 10 + 10 - (3 + 3 + 3) + 1,
  'q-s3-15': () => 40 - (25 + 22 - 8),
  'q-s3-16': () => 18 + 15 - 2 * 8,
  'q-s3-17': () => 45 + 30 - 60,
  'q-s2-13': () => 6 + 4 - 2,
  'q-s2-17': () => 2 ** (7 - 2),
  'q-r1-13': () => Math.sqrt(0.25),
  'q-r1-14': () => 19 / 30,
  'q-r1-15': () => 7 / 20,
  'q-r1-17': () => Math.sqrt(0.09),
  'q-r1-18': () => Math.sqrt(45),
  'q-r2-12': () => Math.sqrt(48),
  'q-r2-13': () => Math.sqrt(8) * Math.sqrt(2),
  'q-r2-14': () => Math.sqrt(75) - Math.sqrt(27),
  'q-r2-15': () => 3 / Math.sqrt(5),
  'q-r2-16': () => 4 / (3 + Math.sqrt(2)),
  'q-r2-17': () => Math.sqrt((-9) ** 2),
  'q-r2-18': () => Math.sqrt(5 + Math.sqrt(16)),
  'q-r2-19': () => (Math.sqrt(3) + 1) * (Math.sqrt(3) - 1),
  'q-r3-11': () => Math.abs(-5) + Math.abs(3),
  'q-r3-13': () => Math.abs(-7 - -2),
  'q-r3-17': () => Math.abs(-4) - Math.abs(-9),
  'q-ra-07': () => 200 - (120 + 90 - 50),
  'q-ra-08': () => 20 + 18 - 2 * 7,
  'q-ra-09': () => Math.sqrt(9 ** 2 + 12 ** 2),
  'q-ra-10': () => Math.sqrt(5 ** 2 + 12 ** 2),
  'q-ra-11': () => Math.sqrt(50),
  'q-ra-12': () => 50 + 45 - 80,
  /* ── فصل هندسه ── */
  'q-g2-02': () => 180 - 50 - 60,
  'q-g2-03': () => 180 - (180 - 40 - 75),
  'q-g2-09': () => 120 - 50,
  'q-g3-09': () => 180 - 2 * 70,
  'q-g4-08': () => Math.sqrt(13 ** 2 - 5 ** 2),
  'q-g5-05': () => 12 * 3,
  'q-g5-07': () => 80 / 4,
}

/**
 * چند سؤال درست‌شان یک عدد نیست (بازه، مقایسه، مجموعه). برای این‌ها
 * قاعدهٔ حساب کافی نیست و به‌جایش همان گزاره‌ای که سؤال می‌سنجد بررسی می‌شود.
 */
const SPECIALS = {
  'q-r1-12': (q) => {
    const v = 1 + Math.sqrt(5)
    const right = q.choices[q.correct]
    return v > 3 && v < 4 && right.includes('۳') && right.includes('۴')
      ? null
      : `q-r1-12: $1+√5$ بین ۳ و ۴ است، ولی گزینهٔ علامت‌خورده «${right}» است`
  },
}

const failures = []
const checked = []

for (const [id, check] of Object.entries(SPECIALS)) {
  const q = all.find((item) => item.id === id)
  if (!q) {
    failures.push(`${id}: سؤال در بانک نیست`)
    continue
  }
  const problem = check(q)
  checked.push(id)
  if (problem) failures.push(problem)
}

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

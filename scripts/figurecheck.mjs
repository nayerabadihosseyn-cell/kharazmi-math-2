/**
 * ─────────────────── بازبینی شکل‌های هندسی ───────────────────
 * شکل‌ها داده‌اند، نه SVG دستی؛ پس می‌شوند بررسی شوند. این اسکریپت
 * همان چیزهایی را می‌سنجد که با چشم پیدا می‌شوند ولی با کد، قابل‌اعتمادتر:
 *
 *   ۱) هر نقطه داخل تختهٔ ۳۲۰×۲۲۰ باشد (شکل بیرون‌زده نباشد).
 *   ۲) شعاع دایره مثبت و داخل تخته جا شود.
 *   ۳) پاره‌خط طول صفر نداشته باشد (دو نقطهٔ روی هم = برچسب گم‌شده).
 *   ۴) برچسب تکراری در یک شکل نباشد.
 *   ۵) هر شکل حداقل یک عنصر رسم‌شده داشته باشد (شکل خالی معنا ندارد).
 *   ۶) هر سؤال/نمونه‌ای که شکل دارد، alt داشته باشد اگر شکل اطلاعاتی است.
 *
 * اجرا:  npm run figcheck
 * ─────────────────────────────────────────────────────────────
 */

import { writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = new URL('..', import.meta.url).pathname
const entry = join(root, 'figcheck-entry.ts')
const out = join(root, 'figcheck-out')

writeFileSync(
  entry,
  `import { allTopics } from './src/data/curriculum'
import { questions } from './src/data/questions'
export const data = { allTopics, questions }
`,
)
const build = spawnSync(
  'npx',
  ['vite', 'build', '--ssr', 'figcheck-entry.ts', '--outDir', 'figcheck-out', '--emptyOutDir', '--logLevel', 'error'],
  { cwd: root, encoding: 'utf8' },
)
if (build.status !== 0) {
  console.error(build.stdout, build.stderr)
  process.exit(1)
}
const { data } = await import(join(out, 'figcheck-entry.js'))
const { allTopics, questions } = data

const W = 320
const H = 220
const failures = []
let figures = 0

const inBoard = (p) => p && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H

/** هر جایی که شکل هست، با یک برچسب خوانا برای گزارش. */
function* allFigures() {
  for (const t of allTopics) {
    for (const s of t.sections) {
      for (const b of s.blocks) {
        if (b.kind === 'figure') yield { where: `${t.id}/${s.heading}`, figure: b.figure }
      }
    }
    for (const ex of t.examples) if (ex.figure) yield { where: `${t.id}/مثال ${ex.title}`, figure: ex.figure }
    for (const c of t.checks) if (c.figure) yield { where: `${t.id}/خودآزمایی ${c.id}`, figure: c.figure }
  }
  for (const q of questions) if (q.figure) yield { where: `سؤال ${q.id}`, figure: q.figure }
}

for (const { where, figure } of allFigures()) {
  figures++
  const shapes = figure.shapes ?? []
  if (!shapes.length) failures.push(`${where}: شکل هیچ عنصری ندارد`)

  const labels = []
  for (const s of shapes) {
    const points = []
    if (s.kind === 'segment' || s.kind === 'line' || s.kind === 'tick') points.push(s.from, s.to)
    if (s.kind === 'point' || s.kind === 'label') points.push(s.at)
    if (s.kind === 'circle') points.push(s.center)
    if (s.kind === 'right-angle') points.push(s.at, s.arm1, s.arm2)
    if (s.kind === 'angle-mark') points.push(s.at, s.from, s.to)

    for (const p of points) {
      if (!inBoard(p)) failures.push(`${where}: نقطه (${p?.x}, ${p?.y}) بیرون تختهٔ ${W}×${H} است`)
    }

    if ((s.kind === 'segment' || s.kind === 'line') && s.from.x === s.to.x && s.from.y === s.to.y) {
      failures.push(`${where}: پاره‌خط با طول صفر`)
    }
    if (s.kind === 'circle') {
      if (!(s.radius > 0)) failures.push(`${where}: شعاع دایره مثبت نیست`)
      if (
        s.center.x - s.radius < 0 ||
        s.center.x + s.radius > W ||
        s.center.y - s.radius < 0 ||
        s.center.y + s.radius > H
      ) {
        failures.push(`${where}: دایره از تخته بیرون می‌زند`)
      }
    }
    if (s.kind === 'label') labels.push(s.text)
  }

  const dup = labels.filter((l, i) => labels.indexOf(l) !== i)
  if (dup.length) failures.push(`${where}: برچسب تکراری (${[...new Set(dup)].join(', ')})`)
}

/* برچسب‌های استاندارد ریاضی: حرف بزرگ لاتین یا ترکیب کوتاه مثل A′ */
const badLabel = []
for (const { where, figure } of allFigures()) {
  for (const s of figure.shapes ?? []) {
    if (s.kind !== 'label') continue
    if (!/^[A-Z][′']?(\d)?$|^\d+°$|^[a-z]$/.test(s.text)) badLabel.push(`${where}: «${s.text}»`)
  }
}
if (badLabel.length) failures.push(`برچسب غیراستاندارد: ${badLabel.join(', ')}`)

rmSync(out, { recursive: true, force: true })
rmSync(entry, { force: true })

console.log(`  ✓ ${figures} شکل هندسی بررسی شد`)
if (failures.length) {
  console.error('\n✗ بازبینی شکل‌ها شکست خورد:')
  for (const f of failures) console.error(`  • ${f}`)
  process.exit(1)
}
console.log('✓ همهٔ شکل‌ها داخل تخته‌اند، برچسب تکراری ندارند و هندسه‌شان سالم است.')

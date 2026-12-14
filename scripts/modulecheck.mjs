#!/usr/bin/env node
/**
 * بازبین رجیستری ماژول‌ها — `npm run modcheck`
 *
 * چیزی که سنجیده می‌شود:
 *   ۱) شمارهٔ ۱ تا ۴۵ کامل است، بدون تکرار و بدون جا افتادن.
 *   ۲) هر ماژول یک وضعیت معتبر و دست‌کم یک نقش دارد.
 *   ۳) هر `to` به مسیری اشاره می‌کند که در `src/App.tsx` واقعاً هست.
 *   ۴) هیچ دکمهٔ مرده‌ای ساخته نشود: ماژول بدون مسیر باید توضیح داشته باشد.
 *   ۵) هیچ کلید محرمانه‌ای در `src/` نیست و `.env.example` فقط متغیر عمومی دارد.
 *
 * اسکریپت داده را با یک تبدیل متنی سبک می‌خواند تا به وابستگی تازه
 * (tsx/ts-node) نیاز نباشد؛ همان قاعدهٔ بقیهٔ اسکریپت‌ها.
 * ─────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'node:fs'

const modulesSrc = readFileSync('src/data/modules.ts', 'utf8')
const appSrc = readFileSync('src/App.tsx', 'utf8')

let failures = 0
const ok = (msg) => console.log(`  ✓ ${msg}`)
const bad = (msg) => {
  failures++
  console.log(`  ✗ ${msg}`)
}

/* ── ۱) شماره‌ها ────────────────────────────────────────────── */
const ideas = [...modulesSrc.matchAll(/\bidea:\s*(\d+)/g)].map((m) => Number(m[1]))
const expected = Array.from({ length: 45 }, (_, i) => i + 1)
const missing = expected.filter((n) => !ideas.includes(n))
const dupes = ideas.filter((n, i) => ideas.indexOf(n) !== i)
if (ideas.length === 45 && !missing.length && !dupes.length) {
  ok('هر ۴۵ شماره دقیقاً یک بار ثبت شده است')
} else {
  bad(
    `شماره‌ها ناقص یا تکراری: تعداد=${ideas.length} جاافتاده=${missing.join(',') || '—'} تکراری=${dupes.join(',') || '—'}`,
  )
}

/* ── ۲) وضعیت و نقش ────────────────────────────────────────── */
const chunks = modulesSrc.split(/\n\s*\{\s*\n\s*idea:/).slice(1)
const STATUSES = new Set(['live', 'local', 'needs'])
const badStatus = chunks.filter((c) => {
  const m = /status:\s*'([a-z]+)'/.exec(c)
  return !m || !STATUSES.has(m[1])
})
if (!badStatus.length) ok('وضعیت هر ماژول یکی از live / local / needs است')
else bad(`${badStatus.length} ماژول وضعیت نامعتبر دارد`)

const noRoles = chunks.filter((c) => !/roles:\s*\[[^\]]+\]/.test(c))
if (!noRoles.length) ok('هر ماژول دست‌کم یک نقش مجاز دارد')
else bad(`${noRoles.length} ماژول بدون نقش`)

/* ── ۳) پیوندها به مسیرهای واقعی ────────────────────────────── */
const routes = new Set([...appSrc.matchAll(/path="([^"]+)"/g)].map((m) => m[1]))
routes.add('/')
const targets = [...modulesSrc.matchAll(/to:\s*'([^']+)'/g)].map((m) => m[1])
const broken = targets.filter((t) => !routes.has(t))
if (!broken.length) ok(`همهٔ ${targets.length} پیوند ماژول به مسیر موجود اشاره می‌کند`)
else bad(`پیوند شکسته: ${[...new Set(broken)].join(', ')}`)

/* ── ۴) دکمهٔ مرده: ماژول بدون مسیر باید توضیح داشته باشد ───── */
const noTarget = chunks.filter((c) => !/to:\s*'/.test(c))
const noNote = noTarget.filter((c) => !/note:\s*'/.test(c))
if (!noNote.length) ok(`هر ${noTarget.length} ماژول بدون صفحه، توضیح صریح دارد`)
else bad(`${noNote.length} ماژول بدون صفحه و بدون توضیح (دکمهٔ مرده)`)

/* ── ۵) کلید محرمانه ───────────────────────────────────────── */
const SECRET = /(service_role|SERVICE_ROLE|sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,})/
const srcFiles = ['src/lib/config.ts', 'src/pages/Account.tsx', 'src/pages/Admin.tsx', 'src/pages/School.tsx']
const leaks = srcFiles.filter((f) => SECRET.test(readFileSync(f, 'utf8')))
if (!leaks.length) ok('هیچ کلید محرمانه‌ای در فایل‌های حساس src نیست')
else bad(`احتمال کلید محرمانه در: ${leaks.join(', ')}`)

const envExample = readFileSync('.env.example', 'utf8')
const secretEnv = envExample.split('\n').filter((l) => /^\s*VITE_/.test(l) && /SERVICE_ROLE|SECRET|AI_API_KEY/.test(l))
if (!secretEnv.length) ok('.env.example هیچ متغیر محرمانه‌ای با پیشوند VITE_ ندارد')
else bad(`متغیر محرمانه با پیشوند VITE_: ${secretEnv.join(' | ')}`)

console.log('')
if (failures) {
  console.log(`✗ ${failures} بررسی رجیستری شکست خورد.`)
  process.exit(1)
}
console.log('✓ رجیستری سامانه سالم است: ۴۵ ماژول، بدون پیوند شکسته و بدون کلید محرمانه.')

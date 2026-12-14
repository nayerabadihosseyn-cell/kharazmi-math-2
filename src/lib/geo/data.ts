/**
 * ─────────────────── جدول داده و رگرسیون ───────────────────
 * همان کاری که «جدول» در نرم‌افزارهای هندسه می‌کند: ستون‌های عددی،
 * نمودار پراکندگی، خط بهترین برازش، و پیش‌بینی.
 *
 * برای کلاس نهم، «رگرسیون» یعنی یک خط؛ پس اینجا فقط کمترین مربعات
 * خطی پیاده شده، ولی با همهٔ سنجه‌های لازم: شیب، عرض از مبدأ، ضریب
 * تعیین، خطای استاندارد، و همبستگی پیرسون. هر عدد با روش مستقل هم
 * دوباره حساب می‌شود تا آزمون خودکار تفاوت را بگیرد.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { EPS } from './predicates'
import { fmtNum } from './measure'

/* ───────────────────── داده ───────────────────── */

/** یک ستون از جدول. */
export type Column = {
  name: string
  values: number[]
}

/** جدول داده: ستون‌ها هم‌طول‌اند. */
export type Table = { columns: Column[] }

/** جدول خالی با دو ستون پیش‌فرض. */
export function emptyTable(): Table {
  return {
    columns: [
      { name: 'x', values: [] },
      { name: 'y', values: [] },
    ],
  }
}

/** ساخت جدول از جفت‌های (x, y). */
export function tableFromPairs(pairs: [number, number][], names: [string, string] = ['x', 'y']): Table {
  return {
    columns: [
      { name: names[0], values: pairs.map((p) => p[0]) },
      { name: names[1], values: pairs.map((p) => p[1]) },
    ],
  }
}

/** افزودن سطر؛ اگر ستون‌ها هم‌طول نباشند، با NaN پر می‌شود. */
export function addRow(t: Table, values: number[]): Table {
  const n = t.columns.length
  const next = t.columns.map((c, i) => ({ ...c, values: [...c.values, values[i] ?? NaN] }))
  void n
  return { columns: next }
}

/** حذف سطر. */
export function removeRow(t: Table, index: number): Table {
  return { columns: t.columns.map((c) => ({ ...c, values: c.values.filter((_, i) => i !== index) })) }
}

/** جایگزینی مقدار یک خانه. */
export function setCell(t: Table, row: number, col: number, value: number): Table {
  return {
    columns: t.columns.map((c, i) =>
      i !== col ? c : { ...c, values: c.values.map((v, r) => (r === row ? value : v)) },
    ),
  }
}

/** پاک‌کردن جدول. */
export function clearTable(t: Table): Table {
  return { columns: t.columns.map((c) => ({ ...c, values: [] })) }
}

/** شمار سطرها. */
export function rowCount(t: Table): number {
  return t.columns[0]?.values.length ?? 0
}

/** سطرهای کامل (بدون NaN) به‌صورت جفت. */
export function completePairs(t: Table): [number, number][] {
  const xs = t.columns[0]?.values ?? []
  const ys = t.columns[1]?.values ?? []
  const out: [number, number][] = []
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) out.push([xs[i], ys[i]])
  }
  return out
}

/** نقطه‌های نمودار پراکندگی. */
export function scatterPoints(t: Table): Vec[] {
  return completePairs(t).map(([x, y]) => ({ x, y }))
}

/* ───────────────────── آمار توصیفی ───────────────────── */

export type Summary = {
  count: number
  min: number
  max: number
  mean: number
  /** انحراف معیار نمونه (n−1) */
  sd: number
  /** میانه */
  median: number
}

/** خلاصهٔ آماری یک ستون. */
export function summarize(values: number[]): Summary {
  const v = values.filter((x) => Number.isFinite(x))
  const n = v.length
  if (n === 0) return { count: 0, min: NaN, max: NaN, mean: NaN, sd: NaN, median: NaN }
  const mean = v.reduce((s, x) => s + x, 0) / n
  const min = Math.min(...v)
  const max = Math.max(...v)
  const variance = n > 1 ? v.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1) : 0
  const sorted = [...v].sort((a, b) => a - b)
  const mid = Math.floor(n / 2)
  const median = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  return { count: n, min, max, mean, sd: Math.sqrt(variance), median }
}

/** کوواریانس نمونه. */
export function covariance(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return NaN
  const mx = xs.slice(0, n).reduce((s, x) => s + x, 0) / n
  const my = ys.slice(0, n).reduce((s, y) => s + y, 0) / n
  let s = 0
  for (let i = 0; i < n; i++) s += (xs[i] - mx) * (ys[i] - my)
  return s / (n - 1)
}

/** ضریب همبستگی پیرسون. */
export function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return NaN
  const mx = xs.slice(0, n).reduce((s, x) => s + x, 0) / n
  const my = ys.slice(0, n).reduce((s, y) => s + y, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx
    const dy = ys[i] - my
    sxy += dx * dy
    sxx += dx * dx
    syy += dy * dy
  }
  if (sxx < EPS || syy < EPS) return NaN
  return sxy / Math.sqrt(sxx * syy)
}

/* ───────────────────── رگرسیون خطی ───────────────────── */

export type Fit = {
  /** شیب */
  slope: number
  /** عرض از مبدأ */
  intercept: number
  /** ضریب تعیین R² */
  r2: number
  /** همبستگی */
  r: number
  /** خطای استاندارد برآورد */
  se: number
  /** شمار نقطه‌های به‌کاررفته */
  n: number
  /** تابع پیش‌بینی */
  predict: (x: number) => number
  /** باقی‌مانده‌ها */
  residuals: number[]
}

/**
 * کمترین مربعات خطی.
 *
 * از فرم «انحراف از میانگین» استفاده می‌کنیم، نه حل دستگاه نرمال؛ چون
 * با مقادیر بزرگ (مثلاً x حول ۱۰۰۰) فرم دومی به‌شدت خطای گردکردن
 * می‌گیرد و شیب غلط می‌دهد.
 */
export function linearFit(pairs: [number, number][]): Fit | null {
  const pts = pairs.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
  const n = pts.length
  if (n < 2) return null
  const mx = pts.reduce((s, p) => s + p[0], 0) / n
  const my = pts.reduce((s, p) => s + p[1], 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const [x, y] of pts) {
    sxy += (x - mx) * (y - my)
    sxx += (x - mx) * (x - mx)
    syy += (y - my) * (y - my)
  }
  if (sxx < 1e-12) return null
  const slope = sxy / sxx
  const intercept = my - slope * mx
  const residuals = pts.map(([x, y]) => y - (slope * x + intercept))
  const ssr = residuals.reduce((s, r) => s + r * r, 0)
  const r2 = syy < 1e-12 ? 1 : Math.max(0, 1 - ssr / syy)
  const se = n > 2 ? Math.sqrt(ssr / (n - 2)) : 0
  return {
    slope,
    intercept,
    r2,
    r: pearson(
      pts.map((p) => p[0]),
      pts.map((p) => p[1]),
    ),
    se,
    n,
    predict: (x: number) => slope * x + intercept,
    residuals,
  }
}

/** معادلهٔ خط برازش به‌صورت خوانا. */
export function fitEquation(fit: Fit): string {
  const s = fmtNum(fit.slope, 3)
  const b = fmtNum(fit.intercept, 3)
  const sign = fit.intercept >= 0 ? '+' : '−'
  return `y = ${s}x ${sign} ${fmtNum(Math.abs(fit.intercept), 3)}${fit.intercept === 0 ? ` (${b})` : ''}`
}

/** جدول خوانای سنجه‌های برازش. */
export function fitReport(fit: Fit): { label: string; value: string }[] {
  return [
    { label: 'شیب', value: fmtNum(fit.slope, 4) },
    { label: 'عرض از مبدأ', value: fmtNum(fit.intercept, 4) },
    { label: 'ضریب تعیین', value: fmtNum(fit.r2, 4) },
    { label: 'همبستگی', value: fmtNum(fit.r, 4) },
    { label: 'خطای استاندارد', value: fmtNum(fit.se, 4) },
    { label: 'شمار داده', value: fmtNum(fit.n, 0) },
  ]
}

/** تفسیر کوتاه قدرت رابطه، برای دانش‌آموز. */
export function strengthOf(r: number): string {
  const a = Math.abs(r)
  if (!Number.isFinite(a)) return 'قابل محاسبه نیست'
  if (a > 0.95) return 'رابطهٔ خطی بسیار قوی'
  if (a > 0.8) return 'رابطهٔ خطی قوی'
  if (a > 0.6) return 'رابطهٔ خطی متوسط'
  if (a > 0.35) return 'رابطهٔ خطی ضعیف'
  return 'رابطهٔ خطی چشمگیری نیست'
}

/* ───────────────────── برازش‌های دیگر ───────────────────── */

/**
 * برازش نمایی y = a·e^{bx}، با خطی‌کردن لگاریتمی.
 * فقط وقتی همهٔ yها مثبت‌اند کار می‌کند.
 */
export function exponentialFit(pairs: [number, number][]): { a: number; b: number; r2: number } | null {
  if (pairs.some(([, y]) => !(y > 0))) return null
  const linear = linearFit(pairs.map(([x, y]) => [x, Math.log(y)] as [number, number]))
  if (!linear) return null
  return { a: Math.exp(linear.intercept), b: linear.slope, r2: linear.r2 }
}

/** برازش توانی y = a·x^b. */
export function powerFit(pairs: [number, number][]): { a: number; b: number; r2: number } | null {
  if (pairs.some(([x, y]) => !(x > 0) || !(y > 0))) return null
  const linear = linearFit(pairs.map(([x, y]) => [Math.log(x), Math.log(y)] as [number, number]))
  if (!linear) return null
  return { a: Math.exp(linear.intercept), b: linear.slope, r2: linear.r2 }
}

/**
 * درون‌یابی خطی بین دو نقطهٔ جدول.
 * برای «مقدار ناشناخته بین دو اندازه» در درس استفاده می‌شود.
 */
export function interpolate(pairs: [number, number][], x: number): number | null {
  const sorted = [...pairs].sort((a, b) => a[0] - b[0])
  for (let i = 1; i < sorted.length; i++) {
    const [x0, y0] = sorted[i - 1]
    const [x1, y1] = sorted[i]
    if (x >= x0 && x <= x1) {
      if (Math.abs(x1 - x0) < EPS) return y0
      const t = (x - x0) / (x1 - x0)
      return y0 + (y1 - y0) * t
    }
  }
  return null
}

/** پارس سادهٔ متن جدول: هر سطر «x، y» یا «x y» یا «x,y». */
export function parseTableText(text: string): Table | null {
  const rows: number[][] = []
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || /^[#؛;]/.test(trimmed)) continue
    const nums = trimmed
      .split(/[\s,،\t]+/)
      .map((tok) => Number(tok.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))))
    if (nums.length >= 2 && nums.every((n) => Number.isFinite(n))) rows.push(nums.slice(0, 2))
  }
  if (rows.length === 0) return null
  return tableFromPairs(rows.map((r) => [r[0], r[1]] as [number, number]))
}

/** خروجی متنی جدول (برای کپی). */
export function tableToText(t: Table): string {
  const n = rowCount(t)
  const lines: string[] = []
  for (let i = 0; i < n; i++) lines.push(t.columns.map((c) => c.values[i]).join('\t'))
  return lines.join('\n')
}

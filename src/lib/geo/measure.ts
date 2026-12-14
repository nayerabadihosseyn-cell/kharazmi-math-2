/**
 * ─────────────────── سنجش و عدد ───────────────────
 * هر عددی که در پنل جبر یا روی بوم نشان داده می‌شود، از اینجا می‌آید.
 *
 * چرا جدا؟
 *   نمایش عدد فارسی، گردکردن، واحد و مقیاس، و «چه وقت عدد تعریف
 *   نمی‌شود» چهار تصمیم جدا هستند که همه‌جا تکرار می‌شدند. اینجا یک‌جا
 *   شده‌اند تا هم قابل آزمودن باشند و هم یکدست بمانند.
 * ─────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mid, sub } from './vec'
import { EPS, angleBetweenVectors, clamp, polygonArea, polygonPerimeter, round, slopeOf } from './predicates'

/* ───────────────────── قالب نمایش ───────────────────── */

/** یک رقم اعشار پیش‌فرض نمایش است؛ بیشتر از آن برای کلاس نهم لازم نیست. */
export const DISPLAY_DIGITS = 2

/** عدد فارسی با گردکردن؛ NaN و Infinity پیام روشن می‌گیرند. */
export function fmtNum(n: number, digits = DISPLAY_DIGITS): string {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '−∞' : 'تعریف‌نشده'
  const r = round(n, digits)
  return r.toLocaleString('fa-IR', { maximumFractionDigits: digits, useGrouping: false })
}

/** عدد فارسی با واحد درجه. */
export function fmtDeg(n: number, digits = 1): string {
  return `${fmtNum(n, digits)}°`
}

/** طول، با واحد ضمنی (بدون واحد). */
export function fmtLength(n: number): string {
  return fmtNum(n, 2)
}

/** مساحت. */
export function fmtArea(n: number): string {
  return fmtNum(n, 2)
}

/** نسبت به‌صورت «a : b» با ساده‌سازی عدد صحیح. */
export function fmtRatio(a: number, b: number): string {
  if (!Number.isFinite(a) || !Number.isFinite(b) || (Math.abs(a) < EPS && Math.abs(b) < EPS)) return '—'
  const g = gcd(Math.round(Math.abs(a) * 100), Math.round(Math.abs(b) * 100)) || 1
  const x = Math.round(Math.abs(a) * 100) / g
  const y = Math.round(Math.abs(b) * 100) / g
  return `${x.toLocaleString('fa-IR')} : ${y.toLocaleString('fa-IR')}`
}

/** بزرگ‌ترین مقسوم علیه مشترک. */
export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y > 0) {
    const t = y
    y = x % y
    x = t
  }
  return x
}

/** کوچک‌ترین مضرب مشترک. */
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return Math.abs((a * b) / gcd(a, b))
}

/** نمایش مختصات نقطه به‌صورت «(x, y)». */
export function fmtPoint(p: Vec, digits = DISPLAY_DIGITS): string {
  return `(${fmtNum(p.x, digits)}، ${fmtNum(p.y, digits)})`
}

/** کسر ساده‌شده به‌صورت «a/b». */
export function fmtFraction(n: number, d: number): string {
  if (Math.abs(d) < EPS) return 'تعریف‌نشده'
  const g = gcd(Math.round(n * 1000), Math.round(d * 1000)) || 1
  const a = Math.round(n * 1000) / g
  const b = Math.round(d * 1000) / g
  return b === 1 ? `${a.toLocaleString('fa-IR')}` : `${a.toLocaleString('fa-IR')}/${b.toLocaleString('fa-IR')}`
}

/* ───────────────────── سنجه‌ها ───────────────────── */

/** همهٔ سنجه‌های قابل محاسبه برای یک شکل. */
export type Measure = {
  id: string
  label: string
  value: string
  raw: number
  unit?: 'deg' | 'len' | 'area' | 'ratio'
}

/** طول پاره. */
export function measureDistance(a: Vec, b: Vec): Measure {
  const d = dist(a, b)
  return { id: 'dist', label: 'طول', value: fmtLength(d), raw: d, unit: 'len' }
}

/** زاویهٔ ABC بر حسب درجه. */
export function measureAngle(a: Vec, b: Vec, c: Vec): Measure {
  const d = angleBetweenVectors(sub(a, b), sub(c, b))
  return { id: 'angle', label: 'زاویه', value: fmtDeg(d), raw: d, unit: 'deg' }
}

/** مساحت چندضلعی. */
export function measureArea(pts: Vec[]): Measure {
  const a = polygonArea(pts)
  return { id: 'area', label: 'مساحت', value: fmtArea(a), raw: a, unit: 'area' }
}

/** محیط چندضلعی. */
export function measurePerimeter(pts: Vec[]): Measure {
  const p = polygonPerimeter(pts)
  return { id: 'perimeter', label: 'محیط', value: fmtLength(p), raw: p, unit: 'len' }
}

/** مساحت مثلث، با فرمول مستقل (پایه × ارتفاع / ۲) برای بررسی. */
export function triangleArea(a: Vec, b: Vec, c: Vec): number {
  return Math.abs(cross(sub(b, a), sub(c, a))) / 2
}

/** شیب خط AB. */
export function measureSlope(a: Vec, b: Vec): Measure {
  const m = slopeOf(a, b)
  return {
    id: 'slope',
    label: 'شیب',
    value: Number.isFinite(m) ? fmtNum(m, 3) : 'عمودی',
    raw: m,
  }
}

/** شعاع دایره. */
export function measureRadius(c: Vec, p: Vec): Measure {
  const r = dist(c, p)
  return { id: 'radius', label: 'شعاع', value: fmtLength(r), raw: r, unit: 'len' }
}

/** زاویهٔ بین دو خط بر حسب درجه (کوچک‌تر از ۹۰). */
export function measureBetweenLines(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Measure {
  const u = sub(a2, a1)
  const w = sub(b2, b1)
  let d = angleBetweenVectors(u, w)
  if (d > 90) d = 180 - d
  return { id: 'lineAngle', label: 'زاویهٔ دو خط', value: fmtDeg(d), raw: d, unit: 'deg' }
}

/** فاصلهٔ نقطه تا خط. */
export function measurePointLine(p: Vec, a: Vec, b: Vec): Measure {
  const ab = sub(b, a)
  const l = len(ab)
  const d = l < EPS ? dist(p, a) : Math.abs(cross(ab, sub(p, a))) / l
  return { id: 'pointLine', label: 'فاصله تا خط', value: fmtLength(d), raw: d, unit: 'len' }
}

/** فاصلهٔ نقطه تا پاره‌خط. */
export function measurePointSegment(p: Vec, a: Vec, b: Vec): Measure {
  const d = dist(p, closestOnSegmentLocal(p, a, b))
  return { id: 'pointSeg', label: 'فاصله تا پاره', value: fmtLength(d), raw: d, unit: 'len' }
}

function closestOnSegmentLocal(p: Vec, a: Vec, b: Vec): Vec {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < EPS) return a
  const t = clamp(dot(sub(p, a), ab) / l2, 0, 1)
  return add(a, { x: ab.x * t, y: ab.y * t })
}

/* ───────────────────── گزارش شکل ───────────────────── */

/**
 * توصیف کوتاه یک مثلث بر اساس اضلاع و زاویه‌ها.
 * برای پنل «آزمایشگاه» و برای پاسخ خودکار ضروری است.
 */
export function describeTriangle(a: Vec, b: Vec, c: Vec): string {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const eq = (x: number, y: number) => Math.abs(x - y) < 1e-6
  const names: string[] = []
  if (eq(la, lb) && eq(lb, lc)) names.push('متساوی‌الاضلاع')
  else if (eq(la, lb) || eq(lb, lc) || eq(la, lc)) names.push('متساوی‌الساقین')
  else names.push('مقیاسی')
  const s = [la, lb, lc].sort((x, y) => x - y)
  const sq = s[0] * s[0] + s[1] * s[1]
  if (Math.abs(sq - s[2] * s[2]) < 1e-6) names.push('قائم‌الزاویه')
  else if (sq > s[2] * s[2]) names.push('تندگوشه')
  else names.push('بازگوشه')
  return names.join('، ')
}

/** نسبت اضلاع مثلث به شکل «a : b : c» با گردکردن. */
export function triangleRatio(a: Vec, b: Vec, c: Vec): string {
  return fmtRatio(dist(a, b), dist(b, c)) + ' : ' + fmtRatio(dist(b, c), dist(c, a))
}

/** آیا سه نقطه در وضعیت تباهیده‌اند (مساحت صفر)؟ */
export function isDegenerateTriangle(a: Vec, b: Vec, c: Vec): boolean {
  return triangleArea(a, b, c) < 1e-9
}

/* ───────────────────── مقایسه ───────────────────── */

/**
 * خطای نسبی دو عدد، برای «آیا این دو اندازه برابرند؟»
 * پاسخ‌های گفتاری (مثلاً «دایره‌ها مماس‌اند») بر همین سوارند.
 */
export function relativeError(a: number, b: number): number {
  const s = Math.max(Math.abs(a), Math.abs(b), EPS)
  return Math.abs(a - b) / s
}

/** آیا دو عدد در تلورانس داده‌شده برابرند؟ */
export function approxEqual(a: number, b: number, tol = 1e-6): boolean {
  return relativeError(a, b) <= tol
}

/* ───────────────────── انحراف و آمار ───────────────────── */

/** میانگین. */
export function mean(xs: number[]): number {
  return xs.length === 0 ? NaN : xs.reduce((s, x) => s + x, 0) / xs.length
}

/** میانه. */
export function median(xs: number[]): number {
  if (xs.length === 0) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const i = Math.floor(s.length / 2)
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2
}

/** انحراف معیار جامعه. */
export function stdev(xs: number[]): number {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) * (x - m), 0) / xs.length)
}

/** کمینه و بیشینه. */
export function extent(xs: number[]): { min: number; max: number } {
  if (xs.length === 0) return { min: NaN, max: NaN }
  let min = xs[0]
  let max = xs[0]
  for (const x of xs) {
    if (x < min) min = x
    if (x > max) max = x
  }
  return { min, max }
}

/* ───────────────────── کشف رابطه ───────────────────── */

/**
 * حدس رابطهٔ سه پاره.
 *
 * مجموعهٔ پاسخ‌ها عمداً محدود است و هرکدام با تلورانس سنجیده می‌شود.
 * این تابع در «کاوش» استفاده می‌شود تا کاربر ببیند رابطه‌های فیثاغورس
 * و اقلیدس چطور از اندازه‌ها بیرون می‌آیند.
 */
export function guessRelation(a: number, b: number, c: number): string | null {
  const s = [a, b, c].sort((x, y) => x - y)
  if (approxEqual(s[0] + s[1], s[2], 1e-4)) return 'جمع دو ضلع کوچک، ضلع بزرگ را می‌دهد'
  if (approxEqual(s[0] * s[0] + s[1] * s[1], s[2] * s[2], 1e-4)) return 'رابطهٔ فیثاغورس برقرار است'
  if (approxEqual(s[0] * s[2], s[1] * s[1], 1e-4)) return 'ضلع میانی، واسطهٔ هندسی دو ضلع دیگر است'
  if (approxEqual(s[1] * 2, s[0] + s[2], 1e-4)) return 'سه پاره تشکیل تصاعد حسابی می‌دهند'
  if (approxEqual(s[1] * s[1], s[0] * s[2], 1e-4)) return 'سه پاره تشکیل تصاعد هندسی می‌دهند'
  return null
}

/** نسبت طلایی (برای نمایش در کاوش). */
export const GOLDEN = (1 + Math.sqrt(5)) / 2

/** آیا سه پاره مثلث می‌سازند؟ (نامساوی مثلث) */
export function formTriangleSides(a: number, b: number, c: number): boolean {
  return a + b > c && b + c > a && c + a > b
}

/** شمار رقمی‌کردن مختصات برای مقایسهٔ «هم‌مکان بودن» نقطه‌ها در ذخیره. */
export function keyOfPoint(p: Vec, digits = 4): string {
  return `${round(p.x, digits)}:${round(p.y, digits)}`
}

/** میانگین وزنی دو نقطه، با وزن‌های دلخواه (تعمیم وسط). */
export function weightedPoint(a: Vec, b: Vec, wa: number, wb: number): Vec {
  const s = wa + wb
  if (Math.abs(s) < EPS) return mid(a, b)
  return { x: (a.x * wa + b.x * wb) / s, y: (a.y * wa + b.y * wb) / s }
}

/** زاویهٔ قوس دایره از طول وتر و شعاع (رادیان). */
export function chordAngle(chord: number, r: number): number {
  if (r < EPS) return 0
  return 2 * Math.asin(clamp(chord / (2 * r), -1, 1))
}

/** طول وتر از زاویهٔ مرکزی. */
export function chordLength(theta: number, r: number): number {
  return 2 * r * Math.sin(Math.abs(theta) / 2)
}

/** فاصلهٔ وتر از مرکز. */
export function chordDistance(theta: number, r: number): number {
  return Math.abs(r * Math.cos(Math.abs(theta) / 2))
}

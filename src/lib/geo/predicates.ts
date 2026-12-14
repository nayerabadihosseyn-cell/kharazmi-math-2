/**
 * ─────────────────── محاسبات مقدماتی هندسه ───────────────────
 * این لایه «تصمیم» می‌گیرد، نه «رسم». هر تابع اینجا فقط عدد و بولین
 * برمی‌گرداند و هیچ وابستگی‌ای به React یا DOM ندارد، تا بتوان آن را
 * جدا از مرورگر آزمود (scripts/geocheck.mjs).
 *
 * چرا جدا از `vec.ts`؟
 *   `vec.ts` جبر برداری است (جمع، ضرب، طول).
 *   اینجا معنای هندسی است: جهت‌گیری، درون/بیرون، تقاطع پاره‌ها، تحدب،
 *   همرسی، هم‌دایره‌ای بودن، و آستانه‌های عددی که در کل برنامه یکی است.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mul, norm, sub, v } from './vec'

/* ───────────────────── آستانه‌ها ───────────────────── */

/**
 * آستانهٔ صفر عددی.
 *
 * چرا ۱e-۹؟ مختصات ما در بازهٔ حدود ±۱۰۰ است و محاسبه‌ها حداکثر سه
 * ضرب/جمع پیاپی دارند؛ خطای نسبی double حدود ۱e-۱۶ است، پس ۱e-۹ با
 * هفت مرتبه فاصله، هم خطای گردکردن را می‌پوشاند و هم شکل‌های واقعاً
 * نزدیک را از هم جدا می‌کند.
 */
export const EPS = 1e-9

/** آستانهٔ «تقریباً صفر» برای مقایسه‌های هندسی حساس‌تر. */
export const EPS_LOOSE = 1e-6

/** آیا عدد، با احتساب خطای گردکردن، صفر است؟ */
export function isZero(x: number, eps = EPS): boolean {
  return Math.abs(x) <= eps
}

/** مقایسهٔ دو عدد با تلورانس نسبی. */
export function nearlyEqual(a: number, b: number, eps = EPS): boolean {
  const scale = Math.max(1, Math.abs(a), Math.abs(b))
  return Math.abs(a - b) <= eps * scale
}

/** آیا دو نقطه عملاً یکی‌اند؟ */
export function samePoint(a: Vec, b: Vec, eps = EPS): boolean {
  return nearlyEqual(a.x, b.x, eps) && nearlyEqual(a.y, b.y, eps)
}

/** گِردکردن عدد به تعداد رقم اعشار، برای نمایش و مقایسه. */
export function round(x: number, digits = 6): number {
  const p = Math.pow(10, digits)
  return Math.round(x * p) / p
}

/** نگه‌داشتن عدد در بازه؛ اگر بازه نامعتبر باشد، مقدار جایگزین. */
export function clamp(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x)) return lo
  if (lo > hi) return lo
  return x < lo ? lo : x > hi ? hi : x
}

/**
 * نرمال‌کردن زاویه به بازهٔ [0, 2π).
 * چرا نه atan2؟ چون atan2 خودش منفی می‌دهد و همهٔ مقایسه‌های زاویه‌ای
 * ما در جهت پادساعتگرد کار می‌کنند.
 */
export function angleNorm(a: number): number {
  const t = a % (2 * Math.PI)
  return t < 0 ? t + 2 * Math.PI : t
}

/** تفاضل دو زاویه در بازهٔ (-π, π]. */
export function angleDelta(from: number, to: number): number {
  let d = angleNorm(to - from)
  if (d > Math.PI) d -= 2 * Math.PI
  return d
}

/** آیا زاویهٔ a در قوس از start تا sweep (پادساعتگرد) می‌افتد؟ */
export function angleInArc(a: number, start: number, sweep: number): boolean {
  const d = angleNorm(a - start)
  const s = angleNorm(sweep)
  if (isZero(s)) return false
  return d <= s + EPS
}

/* ───────────────────── جهت‌گیری ───────────────────── */

/**
 * جهت‌گیری سه نقطه.
 *
 * +۱ یعنی پادساعتگرد، −۱ یعنی ساعتگرد، ۰ یعنی هم‌خط.
 * این تعریف پایهٔ همهٔ تصمیم‌های «کدام طرف خط» است و عمداً با
 * ضرب خارجی خالص نوشته شده تا از خطای تفریق مضاعف دور بماند.
 */
export function orient(a: Vec, b: Vec, c: Vec): 1 | -1 | 0 {
  const s = cross(sub(b, a), sub(c, a))
  if (s > EPS) return 1
  if (s < -EPS) return -1
  return 0
}

/** مساحت جهت‌دار مثلث (مثبت برای پادساعتگرد). */
export function signedArea2(a: Vec, b: Vec, c: Vec): number {
  return cross(sub(b, a), sub(c, a)) / 2
}

/** آیا سه نقطه هم‌خط‌اند؟ (با تلورانس نسبی به بزرگی پاره‌ها) */
export function collinear(a: Vec, b: Vec, c: Vec): boolean {
  const ab = sub(b, a)
  const ac = sub(c, a)
  const scale = len(ab) * len(ac)
  if (scale < EPS) return true
  return Math.abs(cross(ab, ac)) <= EPS_LOOSE * scale
}

/** آیا چهار نقطه هم‌دایره‌ای‌اند؟ (با دترمینان، پایدارتر از مقایسهٔ شعاع) */
export function concyclic(a: Vec, b: Vec, c: Vec, d: Vec): boolean {
  const ax = a.x - d.x
  const ay = a.y - d.y
  const bx = b.x - d.x
  const by = b.y - d.y
  const cx = c.x - d.x
  const cy = c.y - d.y
  const a2 = ax * ax + ay * ay
  const b2 = bx * bx + by * by
  const c2 = cx * cx + cy * cy
  const det = ax * (by * c2 - b2 * cy) - ay * (bx * c2 - b2 * cx) + a2 * (bx * cy - by * cx)
  const scale = Math.max(1, a2 * b2 * c2)
  return Math.abs(det) <= EPS_LOOSE * scale
}

/** کدام سمت خط BC نقطهٔ A افتاده: +۱ چپ، −۱ راست، ۰ روی خط. */
export function sideOfLine(a: Vec, b: Vec, c: Vec): 1 | -1 | 0 {
  return orient(b, c, a)
}

/* ───────────────────── پاره‌ها ───────────────────── */

/**
 * پارامتر t از تصویر عمود نقطه روی خط AB.
 * t=0 روی A، t=1 روی B، بیرون از [0,1] یعنی بیرون پاره.
 */
export function paramOnLine(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < EPS) return 0
  return dot(sub(p, a), ab) / l2
}

/** نقطهٔ روی خط AB با پارامتر t. */
export function pointAt(a: Vec, b: Vec, t: number): Vec {
  return add(a, mul(sub(b, a), t))
}

/** نزدیک‌ترین نقطهٔ پاره‌خط AB به P (نه خط نامتناهی). */
export function closestOnSegment(p: Vec, a: Vec, b: Vec): Vec {
  const t = clamp(paramOnLine(p, a, b), 0, 1)
  return pointAt(a, b, t)
}

/** فاصلهٔ نقطه از پاره‌خط (نه خط نامتناهی). */
export function distToSegment(p: Vec, a: Vec, b: Vec): number {
  return dist(p, closestOnSegment(p, a, b))
}

/** فاصلهٔ نقطه از نیم‌خط از A به سمت B. */
export function distToRay(p: Vec, a: Vec, b: Vec): number {
  const t = paramOnLine(p, a, b)
  if (t <= 0) return dist(p, a)
  return dist(p, pointAt(a, b, t))
}

/**
 * آیا P داخل پارهٔ AB است (نه فقط نزدیک آن)؟
 * برای تشخیص «نقطه روی پاره» در برخورد موس.
 */
export function onSegment(p: Vec, a: Vec, b: Vec, tol = EPS_LOOSE): boolean {
  if (distToSegment(p, a, b) > tol) return false
  return paramOnLine(p, a, b) >= -tol && paramOnLine(p, a, b) <= 1 + tol
}

/**
 * تقاطع دو پاره‌خط، با گزارش محل برخورد.
 *
 * برخلاف تقاطع خط‌های نامتناهی، این تابع باید چهار حالت را از هم جدا
 * کند: موازی، برخورد در یک نقطه، برخورد نوک‌به‌نوک، و هم‌پوشانی.
 */
export type SegmentHit =
  { kind: 'none' } | { kind: 'point'; at: Vec; t: number; u: number } | { kind: 'overlap'; from: Vec; to: Vec }

export function segmentIntersect(a1: Vec, a2: Vec, b1: Vec, b2: Vec): SegmentHit {
  const r = sub(a2, a1)
  const s = sub(b2, b1)
  const den = cross(r, s)
  const qp = sub(b1, a1)

  if (Math.abs(den) < EPS) {
    /* موازی (یا هم‌خط) */
    if (Math.abs(cross(qp, r)) > EPS_LOOSE) return { kind: 'none' }
    const rr = dot(r, r)
    if (rr < EPS) {
      return samePoint(a1, b1) ? { kind: 'point', at: a1, t: 0, u: 0 } : { kind: 'none' }
    }
    const t0 = dot(qp, r) / rr
    const t1 = t0 + dot(s, r) / rr
    const lo = Math.max(0, Math.min(t0, t1))
    const hi = Math.min(1, Math.max(t0, t1))
    if (lo > hi + EPS) return { kind: 'none' }
    if (Math.abs(hi - lo) <= EPS) {
      const at = pointAt(a1, a2, lo)
      return { kind: 'point', at, t: lo, u: paramOnLine(at, b1, b2) }
    }
    return { kind: 'overlap', from: pointAt(a1, a2, lo), to: pointAt(a1, a2, hi) }
  }

  const t = cross(qp, s) / den
  const u = cross(qp, r) / den
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return { kind: 'none' }
  return { kind: 'point', at: pointAt(a1, a2, t), t, u }
}

/** آیا دو پاره همدیگر را قطع می‌کنند (بدون هم‌پوشانی)؟ */
export function segmentsCross(a1: Vec, a2: Vec, b1: Vec, b2: Vec): boolean {
  return segmentIntersect(a1, a2, b1, b2).kind === 'point'
}

/* ───────────────────── دایره‌ها ───────────────────── */

/** آیا نقطه داخل دایره است؟ (مرز با تلورانس) */
export function insideCircle(p: Vec, c: Vec, r: number, tol = EPS_LOOSE): boolean {
  return dist(p, c) <= r + tol
}

/** توان نقطه نسبت به دایره: |PC|² − r²؛ منفی یعنی داخل. */
export function powerOfPoint(p: Vec, c: Vec, r: number): number {
  const d = sub(p, c)
  return dot(d, d) - r * r
}

/** طول مماس از نقطهٔ بیرونی به دایره؛ اگر داخل باشد NaN. */
export function tangentLength(p: Vec, c: Vec, r: number): number {
  const p2 = powerOfPoint(p, c, r)
  return p2 < 0 ? NaN : Math.sqrt(p2)
}

/**
 * دو نقطهٔ مماس از نقطهٔ بیرونی P به دایرهٔ (C, r).
 * اگر P روی دایره باشد، همان P؛ اگر داخل باشد، خالی.
 */
export function tangentPoints(p: Vec, c: Vec, r: number): Vec[] {
  const d = dist(p, c)
  if (d < r - EPS_LOOSE) return []
  if (Math.abs(d - r) <= EPS_LOOSE) return [p]
  /* دایرهٔ کمکی به قطر PC، با دایرهٔ اصلی تقاطع می‌گیرد */
  const rm = d / 2
  const a = (r * r - rm * rm + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, r * r - a * a))
  const base = add(c, mul(norm(sub(p, c)), a))
  const off = mul({ x: -norm(sub(p, c)).y, y: norm(sub(p, c)).x }, h)
  if (h < EPS) return [base]
  return [add(base, off), sub(base, off)]
}

/** تقاطع پاره‌خط و دایره؛ نقطه‌هایی که روی پاره (نه امتداد) بیفتند. */
export function segmentCircle(a: Vec, b: Vec, c: Vec, r: number): Vec[] {
  const out: Vec[] = []
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < EPS) return out
  const t0 = dot(sub(c, a), ab) / l2
  const foot = add(a, mul(ab, t0))
  const h2 = r * r - dot(sub(foot, c), sub(foot, c))
  if (h2 < -EPS) return out
  const h = Math.sqrt(Math.max(0, h2)) / Math.sqrt(l2)
  for (const t of h < EPS ? [t0] : [t0 - h, t0 + h]) {
    if (t >= -EPS && t <= 1 + EPS) out.push(pointAt(a, b, t))
  }
  return out
}

/* ───────────────────── چندضلعی‌ها ───────────────────── */

/**
 * آیا نقطه داخل چندضلعی است؟ (الگوریتم پرتوی افقی)
 *
 * روی مرز، نتیجه «داخل» شمرده می‌شود؛ برای انتخاب با موس این
 * رفتار طبیعی‌تر است. چندضلعی لازم نیست محدب باشد.
 */
export function insidePolygon(p: Vec, poly: Vec[]): boolean {
  if (poly.length < 3) return false
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (onSegment(p, a, b, 1e-7)) return true
    const intersects = a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    if (intersects) inside = !inside
  }
  return inside
}

/** آیا چندضلعی محدب است؟ */
export function isConvex(poly: Vec[]): boolean {
  if (poly.length < 3) return false
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const c = poly[(i + 2) % poly.length]
    const o = orient(a, b, c)
    if (o === 0) continue
    if (sign === 0) sign = o
    else if (o !== sign) return false
  }
  return true
}

/** مساحت چندضلعی با فرمول شولیس، همیشه مثبت. */
export function polygonArea(pts: Vec[]): number {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    s += cross(a, b)
  }
  return Math.abs(s) / 2
}

/** محیط چندضلعی. */
export function polygonPerimeter(pts: Vec[]): number {
  let s = 0
  for (let i = 0; i < pts.length; i++) s += dist(pts[i], pts[(i + 1) % pts.length])
  return s
}

/** مرکز جرم چندضلعی (نه میانگین رأس‌ها). */
export function polygonCentroid(pts: Vec[]): Vec {
  let cx = 0
  let cy = 0
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    const f = cross(p, q)
    cx += (p.x + q.x) * f
    cy += (p.y + q.y) * f
    a += f
  }
  if (Math.abs(a) < EPS) {
    /* چندضلعی تباهیده: میانگین رأس‌ها */
    const s = pts.reduce((acc, p) => add(acc, p), v(0, 0))
    return pts.length ? mul(s, 1 / pts.length) : v(0, 0)
  }
  return { x: cx / (3 * a), y: cy / (3 * a) }
}

/**
 * پوش محدب با پیمایش گرهم.
 *
 * برای ابزار «چندضلعی محیطی» و برای ساده‌سازی مسیرهای حاصل از مکان
 * هندسی لازم است. رأس‌های هم‌خط حذف می‌شوند.
 */
export function convexHull(points: Vec[]): Vec[] {
  const pts = [...points].sort((p, q) => (p.x === q.x ? p.y - q.y : p.x - q.x))
  if (pts.length <= 2) return pts
  const build = (seq: Vec[]): Vec[] => {
    const out: Vec[] = []
    for (const p of seq) {
      while (out.length >= 2 && orient(out[out.length - 2], out[out.length - 1], p) !== 1) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  return [...build(pts), ...build([...pts].reverse())]
}

/** آیا نقطه روی مرز چندضلعی است؟ */
export function onPolygonBoundary(p: Vec, poly: Vec[], tol = 1e-7): boolean {
  return poly.some((a, i) => onSegment(p, a, poly[(i + 1) % poly.length], tol))
}

/* ───────────────────── مثلث ───────────────────── */

/** مرکز جرم مثلث (میانگین سه رأس). */
export function centroid(a: Vec, b: Vec, c: Vec): Vec {
  return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }
}

/**
 * مرکز عمودهای مثلث.
 *
 * روش: پای عمود از دو رأس بر ضلع مقابل، بعد تقاطع دو ارتفاع.
 * از فرمول حفظی استفاده نمی‌کنیم تا حالت‌های نزدیک به تباهیدگی
 * (زاویهٔ راست) پیام روشن بدهند.
 */
export function orthocenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const ab = sub(b, a)
  const ac = sub(c, a)
  if (Math.abs(cross(ab, ac)) < EPS) return null
  /* ارتفاع از C بر AB: خطی از C عمود بر AB */
  const footC = add(a, mul(ab, dot(sub(c, a), ab) / dot(ab, ab)))
  /* ارتفاع از B بر AC */
  const footB = add(a, mul(ac, dot(sub(b, a), ac) / dot(ac, ac)))
  const d1 = sub(footC, c)
  const d2 = sub(footB, b)
  const den = cross(d1, d2)
  if (Math.abs(den) < EPS) return null
  return add(c, mul(d1, cross(sub(b, c), d2) / den))
}

/** مرکز دایرهٔ محیطی، با فرمول بسته. */
export function circumcenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < EPS) return null
  const ax = dot(a, a)
  const bx = dot(b, b)
  const cx = dot(c, c)
  return {
    x: (ax * (b.y - c.y) + bx * (c.y - a.y) + cx * (a.y - b.y)) / d,
    y: (ax * (c.x - b.x) + bx * (a.x - c.x) + cx * (b.x - a.x)) / d,
  }
}

/** مرکز دایرهٔ محاطی، با وزن اضلاع. */
export function incenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = la + lb + lc
  if (s < EPS) return null
  return { x: (la * a.x + lb * b.x + lc * c.x) / s, y: (la * a.y + lb * b.y + lc * c.y) / s }
}

/** یکی از سه مرکز دایرهٔ محیطی/خارجی مثلث، بر اساس شمارهٔ رأس مقابل. */
export function excenter(a: Vec, b: Vec, c: Vec, which: 0 | 1 | 2): Vec | null {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = which === 0 ? -la + lb + lc : which === 1 ? la - lb + lc : la + lb - lc
  if (Math.abs(s) < EPS) return null
  const wa = which === 0 ? -la : la
  const wb = which === 1 ? -lb : lb
  const wc = which === 2 ? -lc : lc
  return { x: (wa * a.x + wb * b.x + wc * c.x) / s, y: (wa * a.y + wb * b.y + wc * c.y) / s }
}

/** شعاع دایرهٔ محاطی: مساحت / نیم‌محیط. */
export function inradius(a: Vec, b: Vec, c: Vec): number {
  const area = Math.abs(cross(sub(b, a), sub(c, a))) / 2
  const per = dist(a, b) + dist(b, c) + dist(c, a)
  return per < EPS ? NaN : (2 * area) / per
}

/** شعاع دایرهٔ محیطی: abc / 4Δ. */
export function circumradius(a: Vec, b: Vec, c: Vec): number {
  const area = Math.abs(cross(sub(b, a), sub(c, a))) / 2
  if (area < EPS) return NaN
  return (dist(a, b) * dist(b, c) * dist(c, a)) / (4 * area)
}

/** وسط ضلع مقابل رأس a؛ برای وسط‌ها و خط اویلر. */
export function medianFoot(a: Vec, b: Vec, c: Vec): Vec {
  void a
  return { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 }
}

/**
 * تقسیم پاره به نسبت داده‌شده (قضیهٔ تالس).
 * نسبت ۱:۱ وسط، ۲:۱ مرکز جرم را می‌دهد.
 */
export function divideSegment(a: Vec, b: Vec, m: number, n: number): Vec {
  const s = m + n
  if (Math.abs(s) < EPS) return a
  return { x: (n * a.x + m * b.x) / s, y: (n * a.y + m * b.y) / s }
}

/** پای عمود از P بر خط AB (خط نامتناهی). */
export function footOfPerpendicular(p: Vec, a: Vec, b: Vec): Vec {
  return pointAt(a, b, paramOnLine(p, a, b))
}

/**
 * بازتاب نقطه نسبت به خط AB.
 * تصویر آینه‌ای: P' = 2·foot − P.
 */
export function reflectOverLine(p: Vec, a: Vec, b: Vec): Vec {
  const f = footOfPerpendicular(p, a, b)
  return { x: 2 * f.x - p.x, y: 2 * f.y - p.y }
}

/** بازتاب نسبت به نقطهٔ مرکزی. */
export function reflectOverPoint(p: Vec, o: Vec): Vec {
  return { x: 2 * o.x - p.x, y: 2 * o.y - p.y }
}

/**
 * نیمساز زاویهٔ ABC.
 *
 * طول بردار یکه روی هر بازو برابر می‌شود؛ جمع دو بردار یکه روی
 * نیمساز داخلی می‌افتد و تفاضلشان روی نیمساز خارجی.
 */
export function angleBisectorPoint(a: Vec, b: Vec, c: Vec): Vec | null {
  const u = sub(a, b)
  const w = sub(c, b)
  if (len(u) < EPS || len(w) < EPS) return null
  const s = add(norm(u), norm(w))
  if (len(s) < EPS) return null
  return add(b, norm(s))
}

/** نیمساز خارجی زاویهٔ ABC. */
export function externalBisectorPoint(a: Vec, b: Vec, c: Vec): Vec | null {
  const u = sub(a, b)
  const w = sub(c, b)
  if (len(u) < EPS || len(w) < EPS) return null
  const s = sub(norm(u), norm(w))
  if (len(s) < EPS) return null
  return add(b, norm(s))
}

/** عمودمنصف پارهٔ AB: نقطهٔ وسط و بردار جهت. */
export function perpendicularBisector(a: Vec, b: Vec): { through: Vec; dir: Vec } {
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const ab = sub(b, a)
  return { through: m, dir: { x: -ab.y, y: ab.x } }
}

/** آیا سه نقطه یک مثلث واقعی می‌سازند؟ */
export function formsTriangle(a: Vec, b: Vec, c: Vec, tol = 1e-6): boolean {
  const area = Math.abs(cross(sub(b, a), sub(c, a))) / 2
  const scale = Math.max(1, dist(a, b) * dist(a, c))
  return area / scale > tol
}

/** نوع مثلث بر اساس اضلاع و زاویه‌ها. */
export type TriangleKind = {
  scalene: boolean
  isosceles: boolean
  equilateral: boolean
  right: boolean
  acute: boolean
  obtuse: boolean
}

export function classifyTriangle(a: Vec, b: Vec, c: Vec): TriangleKind {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = [la, lb, lc].sort((x, y) => x - y)
  const eq = (x: number, y: number) => nearlyEqual(x, y, 1e-6)
  const isosceles = eq(s[0], s[1]) || eq(s[1], s[2])
  const equilateral = eq(s[0], s[1]) && eq(s[1], s[2])
  const sq = s[0] * s[0] + s[1] * s[1]
  const hyp = s[2] * s[2]
  const right = Math.abs(sq - hyp) <= 1e-6 * Math.max(1, hyp)
  return {
    scalene: !isosceles,
    isosceles,
    equilateral,
    right,
    acute: sq > hyp + 1e-9,
    obtuse: sq < hyp - 1e-9,
  }
}

/* ───────────────────── خواص دایره ───────────────────── */

/** گردش نقطه روی دایره به اندازهٔ زاویه (رادیان). */
export function onCircle(c: Vec, r: number, theta: number): Vec {
  return { x: c.x + r * Math.cos(theta), y: c.y + r * Math.sin(theta) }
}

/** زاویهٔ نقطه نسبت به مرکز. */
export function polarAngle(c: Vec, p: Vec): number {
  return angleNorm(Math.atan2(p.y - c.y, p.x - c.x))
}

/** طول کمان برای زاویهٔ داده‌شده. */
export function arcLength(r: number, theta: number): number {
  return r * Math.abs(theta)
}

/** مساحت قطاع برای زاویهٔ داده‌شده. */
export function sectorArea(r: number, theta: number): number {
  return (r * r * Math.abs(theta)) / 2
}

/**
 * معادلهٔ دایره از سه نقطه: مرکز و شعاع.
 * اگر سه نقطه هم‌خط باشند، null.
 */
export function circleFromThreePoints(a: Vec, b: Vec, c: Vec): { center: Vec; radius: number } | null {
  const o = circumcenter(a, b, c)
  if (!o) return null
  return { center: o, radius: dist(o, a) }
}

/**
 * معکوس نقطه نسبت به دایره (وارونگی).
 *
 * هندسهٔ پایهٔ نهم به آن نمی‌رسد، اما در «کاوش» و ساخت‌های پیشرفته
 * کاربرد دارد و از قضا ساده و بی‌خطر است.
 */
export function invertPoint(p: Vec, c: Vec, r: number): Vec | null {
  const d2 = dot(sub(p, c), sub(p, c))
  if (d2 < EPS) return null
  const k = (r * r) / d2
  return add(c, mul(sub(p, c), k))
}

/** وسط کمان AB روی دایره (کمان کوچک‌تر). */
export function arcMidpoint(c: Vec, r: number, a: Vec, b: Vec): Vec {
  const u = norm(sub(a, c))
  const w = norm(sub(b, c))
  const s = add(u, w)
  if (len(s) < EPS) {
    /* دو سر قطر: وسط کمان هر جایی می‌تواند باشد؛ عمود بر آن را برمی‌گردانیم */
    return add(c, mul(perp(u), r))
  }
  return add(c, mul(norm(s), r))
}

/** بردار عمود (چرخش ۹۰ درجه پادساعتگرد). */
export function perp(a: Vec): Vec {
  return { x: -a.y, y: a.x }
}

/* ───────────────────── هم‌نهشتی و تشابه ───────────────────── */

/**
 * نسبت تشابه دو مثلث به ترتیب رأس‌ها.
 * اگر مثلث دوم تصویر اولی با نسبت k باشد، نتیجه k است.
 */
export function similarityRatio(a1: Vec, b1: Vec, c1: Vec, a2: Vec, b2: Vec, c2: Vec): number {
  void c1
  void c2
  return dist(a2, b2) / Math.max(EPS, dist(a1, b1))
}

/**
 * آیا دو مثلث با ترتیب داده‌شده هم‌نهشت‌اند؟ (ض‌ض‌ض)
 * برای «ض ز ض» و «ز ض ز» هم می‌توان از همین سه فاصله استفاده کرد،
 * چون هر دو حالت در نهایت سه ضلع متناظر را ثابت می‌کنند.
 */
export function congruentABC(a1: Vec, b1: Vec, c1: Vec, a2: Vec, b2: Vec, c2: Vec): boolean {
  return (
    nearlyEqual(dist(a1, b1), dist(a2, b2), 1e-6) &&
    nearlyEqual(dist(b1, c1), dist(b2, c2), 1e-6) &&
    nearlyEqual(dist(c1, a1), dist(c2, a2), 1e-6)
  )
}

/** آیا دو مثلث متشابه‌اند (نسبت اضلاع متناظر برابر)؟ */
export function similarABC(a1: Vec, b1: Vec, c1: Vec, a2: Vec, b2: Vec, c2: Vec): boolean {
  const r1 = dist(a2, b2) / Math.max(EPS, dist(a1, b1))
  const r2 = dist(b2, c2) / Math.max(EPS, dist(b1, c1))
  const r3 = dist(c2, a2) / Math.max(EPS, dist(c1, a1))
  return nearlyEqual(r1, r2, 1e-6) && nearlyEqual(r2, r3, 1e-6)
}

/* ───────────────────── خط ───────────────────── */

/**
 * خط به شکل استاندارد ax + by + c = 0.
 *
 * چرا این شکل؟ چون خط عمودی (x = ثابت) در فرم «y = mx + b» تعریف
 * نمی‌شود و همان‌جاست که بیشتر باگ‌های هندسهٔ مدرسه‌ای پیش می‌آید.
 */
export type Line = { a: number; b: number; c: number }

/** خط از دو نقطه؛ ضرایب به‌گونه‌ای نرمال می‌شوند که a²+b²=1. */
export function lineThrough(p: Vec, q: Vec): Line | null {
  const a = p.y - q.y
  const b = q.x - p.x
  const c = p.x * q.y - q.x * p.y
  const l = Math.hypot(a, b)
  if (l < EPS) return null
  return { a: a / l, b: b / l, c: c / l }
}

/** فاصلهٔ جهت‌دار نقطه از خط (مثبت در سمت بردار عمود). */
export function signedDistToLine(p: Vec, l: Line): number {
  return l.a * p.x + l.b * p.y + l.c
}

/** فاصلهٔ قدر مطلق نقطه از خط. */
export function distToLineObj(p: Vec, l: Line): number {
  return Math.abs(signedDistToLine(p, l))
}

/** تقاطع دو خط استاندارد. */
export function intersectLines(l1: Line, l2: Line): Vec | null {
  const den = l1.a * l2.b - l2.a * l1.b
  if (Math.abs(den) < EPS) return null
  return {
    x: (l1.b * l2.c - l2.b * l1.c) / den,
    y: (l1.c * l2.a - l2.c * l1.a) / den,
  }
}

/** آیا دو خط موازی‌اند؟ */
export function parallelLines(l1: Line, l2: Line): boolean {
  return Math.abs(l1.a * l2.b - l2.a * l1.b) < EPS_LOOSE
}

/** عمود بودن دو خط. */
export function perpendicularLines(l1: Line, l2: Line): boolean {
  return Math.abs(l1.a * l2.a + l1.b * l2.b) < EPS_LOOSE
}

/** زاویهٔ دو خط بر حسب درجه، در بازهٔ (0, 90]. */
export function angleBetweenLines(l1: Line, l2: Line): number {
  const c = Math.abs(l1.a * l2.a + l1.b * l2.b)
  return (Math.acos(Math.min(1, c)) * 180) / Math.PI
}

/** خط موازی با l از نقطهٔ p. */
export function parallelThrough(p: Vec, l: Line): Line {
  return { a: l.a, b: l.b, c: -(l.a * p.x + l.b * p.y) }
}

/** خط عمود بر l از نقطهٔ p. */
export function perpendicularThrough(p: Vec, l: Line): Line {
  /* بردار عمود بر جهت خط: (a,b) → (−b,a) */
  const a = -l.b
  const b = l.a
  return { a, b, c: -(a * p.x + b * p.y) }
}

/** فاصلهٔ دو خط موازی. */
export function distanceBetweenParallel(l1: Line, l2: Line): number {
  if (!parallelLines(l1, l2)) return NaN
  const p = pointOnLine(l1)
  return Math.abs(signedDistToLine(p, l2))
}

/** یک نقطهٔ دلخواه روی خط. */
export function pointOnLine(l: Line): Vec {
  if (Math.abs(l.b) > Math.abs(l.a)) return { x: 0, y: -l.c / l.b }
  return { x: -l.c / l.a, y: 0 }
}

/**
 * انتخاب بازهٔ رسم برای خط نامتناهی داخل کادر دید.
 * برای اینکه خط تا لبه‌های بوم دیده شود، آن را با کادر تقاطع می‌دهیم.
 */
export function clipLineToBox(l: Line, minX: number, minY: number, maxX: number, maxY: number): [Vec, Vec] | null {
  const pts: Vec[] = []
  if (Math.abs(l.b) > EPS) {
    for (const x of [minX, maxX]) {
      const y = -(l.a * x + l.c) / l.b
      if (y >= minY - EPS && y <= maxY + EPS) pts.push({ x, y })
    }
  }
  if (Math.abs(l.a) > EPS) {
    for (const y of [minY, maxY]) {
      const x = -(l.b * y + l.c) / l.a
      if (x >= minX - EPS && x <= maxX + EPS) pts.push({ x, y })
    }
  }
  if (pts.length < 2) return null
  /* دورترین دو نقطه */
  let best: [Vec, Vec] = [pts[0], pts[1]]
  let bestD = 0
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = dist(pts[i], pts[j])
      if (d > bestD) {
        bestD = d
        best = [pts[i], pts[j]]
      }
    }
  }
  return best
}

/* ───────────────────── بردارها ───────────────────── */

/** آیا دو بردار هم‌جهت‌اند؟ */
export function sameDirection(u: Vec, w: Vec): boolean {
  if (len(u) < EPS || len(w) < EPS) return false
  return Math.abs(cross(norm(u), norm(w))) < EPS_LOOSE && dot(u, w) > 0
}

/** آیا دو بردار موازی‌اند (هم‌جهت یا مخالف)؟ */
export function parallelVectors(u: Vec, w: Vec): boolean {
  if (len(u) < EPS || len(w) < EPS) return false
  return Math.abs(cross(norm(u), norm(w))) < EPS_LOOSE
}

/** آیا دو بردار عمودند؟ */
export function perpendicularVectors(u: Vec, w: Vec): boolean {
  const l = len(u) * len(w)
  if (l < EPS) return false
  return Math.abs(dot(u, w)) / l < EPS_LOOSE
}

/** زاویهٔ بین دو بردار بر حسب درجه. */
export function angleBetweenVectors(u: Vec, w: Vec): number {
  const l = len(u) * len(w)
  if (l < EPS) return 0
  return (Math.acos(clamp(dot(u, w) / l, -1, 1)) * 180) / Math.PI
}

/** تصویر بردار u روی w. */
export function projectVector(u: Vec, w: Vec): Vec {
  const l2 = dot(w, w)
  if (l2 < EPS) return v(0, 0)
  return mul(w, dot(u, w) / l2)
}

/** بردار یکهٔ عمود بر u، در سمت چپ. */
export function leftNormal(u: Vec): Vec {
  return perp(norm(u))
}

/** بردار یکهٔ عمود بر u، در سمت راست. */
export function rightNormal(u: Vec): Vec {
  const p = perp(norm(u))
  return { x: -p.x, y: -p.y }
}

/* ───────────────────── شیب ───────────────────── */

/** شیب خط AB؛ برای خط عمودی Infinity. */
export function slopeOf(a: Vec, b: Vec): number {
  const dx = b.x - a.x
  if (Math.abs(dx) < EPS) return Infinity
  return (b.y - a.y) / dx
}

/** زاویهٔ شیب پاره بر حسب درجه، در بازهٔ (−۹۰, ۹۰]. */
export function slopeAngle(a: Vec, b: Vec): number {
  const d = sub(b, a)
  let deg = (Math.atan2(d.y, d.x) * 180) / Math.PI
  if (deg > 90) deg -= 180
  if (deg <= -90) deg += 180
  return deg
}

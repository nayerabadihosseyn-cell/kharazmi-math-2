/**
 * ─────────────────── منحنی و مکان هندسی ───────────────────
 * ساخت مسیر رسم از معادله، و ساخت «مکان هندسی» با حرکت یک نقطه روی
 * شکل — همان کاری که با ابزار Trace/Locus در نرم‌افزارهای هندسه
 * انجام می‌شود و در کتاب نهم برای نشان دادن «مجموعهٔ نقاط» می‌آید.
 *
 * خروجی همه‌جا پلی‌لاین است: فهرستی از نقطه‌های ریاضی که لایهٔ رسم
 * (`draw.ts`) آن را به مسیر SVG تبدیل می‌کند.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mul, norm, sub, v } from './vec'
import { EPS, clamp, distToSegment, pointAt } from './predicates'

/* ───────────────────── ذره‌گیر ───────────────────── */

/** چگالی نمونه‌برداری: چند نقطه به‌ازای هر واحد طول کمان. */
export const SAMPLES_PER_UNIT = 8

/** سقف نمونه، تا یک تابع پرشی مرورگر را قفل نکند. */
export const MAX_SAMPLES = 4000

/**
 * نمونه‌برداری یکنواخت از بازه، روی تابع f.
 *
 * نقطه‌های نامتناهی و NaN حذف می‌شوند، ولی «شکست» بازه حفظ می‌شود:
 * اگر تابع در جایی تعریف نشود (مثل 1/x در صفر)، مسیر به دو تکه
 * می‌شکند، نه اینکه دو سر با خط به هم وصل شوند.
 */
export function sampleFunction(f: (x: number) => number, from: number, to: number, samples = 400): Vec[][] {
  if (!(to > from)) return []
  const n = Math.min(MAX_SAMPLES, Math.max(2, Math.round(samples)))
  const runs: Vec[][] = []
  let run: Vec[] = []
  let prevY: number | null = null
  for (let i = 0; i <= n; i++) {
    const x = from + ((to - from) * i) / n
    const y = f(x)
    if (!Number.isFinite(y)) {
      if (run.length > 1) runs.push(run)
      run = []
      prevY = null
      continue
    }
    /* پرش بزرگ نشانهٔ مجانب است */
    if (prevY !== null && Math.abs(y - prevY) > 1e3) {
      if (run.length > 1) runs.push(run)
      run = []
    }
    run.push({ x, y })
    prevY = y
  }
  if (run.length > 1) runs.push(run)
  return runs
}

/** نمونه‌برداری از یک مسیر پارامتری. */
export function sampleParametric(f: (t: number) => Vec, from: number, to: number, samples = 400): Vec[] {
  const out: Vec[] = []
  const n = Math.min(MAX_SAMPLES, Math.max(2, Math.round(samples)))
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n
    const p = f(t)
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) out.push(p)
  }
  return out
}

/* ───────────────────── شکل‌های استاندارد ───────────────────── */

/** دایره. */
export function circlePath(c: Vec, r: number, samples = 180): Vec[] {
  return sampleParametric((t) => ({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) }), 0, Math.PI * 2, samples)
}

/** کمان دایره از زاویهٔ a تا b (رادیان، پادساعتگرد). */
export function arcPath(c: Vec, r: number, a: number, b: number, samples = 90): Vec[] {
  return sampleParametric((t) => ({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) }), a, b, samples)
}

/** بیضی با زاویهٔ محور. */
export function ellipsePath(c: Vec, rx: number, ry: number, theta = 0, samples = 180): Vec[] {
  const ct = Math.cos(theta)
  const st = Math.sin(theta)
  return sampleParametric(
    (t) => {
      const x = rx * Math.cos(t)
      const y = ry * Math.sin(t)
      return { x: c.x + x * ct - y * st, y: c.y + x * st + y * ct }
    },
    0,
    Math.PI * 2,
    samples,
  )
}

/** سهمی y = a(x − h)² + k. */
export function parabolaPath(h: number, k: number, a: number, from: number, to: number, samples = 200): Vec[] {
  return sampleParametric((t) => ({ x: t, y: a * (t - h) * (t - h) + k }), from, to, samples)
}

/** شاخهٔ هذلولی. */
export function hyperbolaBranch(
  c: Vec,
  a: number,
  b: number,
  sign: 1 | -1,
  from: number,
  to: number,
  samples = 200,
): Vec[] {
  return sampleParametric((t) => ({ x: c.x + sign * a * Math.cosh(t), y: c.y + b * Math.sinh(t) }), from, to, samples)
}

/** مارپیچ ارشمیدسی (برای «کاوش» و برای آزمون الگوریتم چسبیدن). */
export function spiralPath(c: Vec, turns = 3, spacing = 0.4, samples = 400): Vec[] {
  const max = turns * Math.PI * 2
  return sampleParametric(
    (t) => ({ x: c.x + spacing * t * Math.cos(t), y: c.y + spacing * t * Math.sin(t) }),
    0,
    max,
    samples,
  )
}

/** موج سینوسی با دامنه و دورهٔ داده‌شده. */
export function wavePath(amp: number, period: number, from: number, to: number, samples = 300): Vec[] {
  return sampleParametric((t) => ({ x: t, y: amp * Math.sin((t / period) * Math.PI * 2) }), from, to, samples)
}

/* ───────────────────── مکان هندسی ───────────────────── */

/**
 * مکان هندسی (Locus).
 *
 * ایده: یک نقطهٔ «راننده» روی یک مسیر حرکت می‌کند و در هر گام، تابعی
 * روی صحنه اجرا می‌شود که نقطهٔ دیگری را حساب می‌کند. مجموعهٔ آن
 * نقطه‌ها، مکان هندسی است.
 *
 * مثال کلاسیک: میانهٔ مثلث وقتی رأس روی یک خط حرکت می‌کند، خط است؛
 * یا وسط وتری که یک سرش روی دایره می‌گردد، دایره است.
 */
export function locus(
  driverPath: Vec[],
  derive: (p: Vec, index: number) => Vec | null,
  options: { max?: number; simplifyTol?: number } = {},
): Vec[][] {
  const max = options.max ?? 600
  const step = Math.max(1, Math.ceil(driverPath.length / max))
  const runs: Vec[][] = []
  let run: Vec[] = []
  for (let i = 0; i < driverPath.length; i += step) {
    const q = derive(driverPath[i], i)
    if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.y)) {
      if (run.length > 1) runs.push(run)
      run = []
      continue
    }
    /* اگر جهش بزرگ بود، مسیر می‌شکند (مثلاً عبور از یک نقطهٔ تکین) */
    if (run.length > 0 && dist(run[run.length - 1], q) > 50) {
      if (run.length > 1) runs.push(run)
      run = []
    }
    run.push(q)
  }
  if (run.length > 1) runs.push(run)
  return runs
}

/** مکان هندسی «وسط دو نقطه» وقتی یکی روی مسیر می‌گردد. */
export function locusMidpoint(driverPath: Vec[], fixed: Vec): Vec[] {
  return driverPath.map((p) => ({ x: (p.x + fixed.x) / 2, y: (p.y + fixed.y) / 2 }))
}

/** مکان هندسی «تصویر آینه‌ای» حول یک خط. */
export function locusReflection(driverPath: Vec[], a: Vec, b: Vec): Vec[] {
  const ab = sub(b, a)
  const l2 = dot(ab, ab) || 1
  return driverPath.map((p) => {
    const t = dot(sub(p, a), ab) / l2
    const f = add(a, mul(ab, t))
    return { x: 2 * f.x - p.x, y: 2 * f.y - p.y }
  })
}

/** مکان هندسی «دوران» حول یک مرکز. */
export function locusRotation(driverPath: Vec[], center: Vec, angleDeg: number): Vec[] {
  const t = (angleDeg * Math.PI) / 180
  const c = Math.cos(t)
  const s = Math.sin(t)
  return driverPath.map((p) => {
    const dx = p.x - center.x
    const dy = p.y - center.y
    return { x: center.x + dx * c - dy * s, y: center.y + dx * s + dy * c }
  })
}

/* ───────────────────── ردیابی (Trace) ───────────────────── */

/**
 * ردیاب نقطه.
 *
 * وقتی کاربر نقطه‌ای را می‌کشد، نقطه‌های بازدیدشده در یک بافر
 * ریخته می‌شوند و به‌صورت مسیر کم‌رنگ رسم می‌شوند. این ساده‌ترین
 * شکل «ردیابی» است و حافظه‌اش محدود می‌شود.
 */
export class TraceBuffer {
  private points: Vec[] = []
  private readonly limit: number
  private readonly minStep: number

  constructor(limit = 2000, minStep = 0.05) {
    this.limit = limit
    this.minStep = minStep
  }

  push(p: Vec): void {
    const last = this.points[this.points.length - 1]
    if (last && dist(last, p) < this.minStep) return
    this.points.push(p)
    if (this.points.length > this.limit) this.points.splice(0, this.points.length - this.limit)
  }

  clear(): void {
    this.points = []
  }

  get length(): number {
    return this.points.length
  }

  snapshot(): Vec[] {
    return [...this.points]
  }
}

/* ───────────────────── طول و مساحت مسیر ───────────────────── */

/** طول مسیر شکسته. */
export function pathLength(points: Vec[]): number {
  let s = 0
  for (let i = 1; i < points.length; i++) s += dist(points[i - 1], points[i])
  return s
}

/** مساحت محصور مسیر بسته (شولیس). */
export function pathArea(points: Vec[]): number {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    s += cross(a, b)
  }
  return Math.abs(s) / 2
}

/** نقطهٔ روی مسیر با نسبت طول کمان (۰ تا ۱). */
export function pointAtFraction(points: Vec[], f: number): Vec | null {
  if (points.length < 2) return points[0] ?? null
  const total = pathLength(points)
  if (total < EPS) return points[0]
  const target = clamp(f, 0, 1) * total
  let acc = 0
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i])
    if (acc + seg >= target) return pointAt(points[i - 1], points[i], seg < EPS ? 0 : (target - acc) / seg)
    acc += seg
  }
  return points[points.length - 1]
}

/** نزدیک‌ترین نقطهٔ مسیر به یک نقطه، با فاصله. */
export function nearestOnPath(points: Vec[], p: Vec): { at: Vec; distance: number } | null {
  if (points.length < 2) return null
  let best: { at: Vec; distance: number } | null = null
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const d = distToSegment(p, a, b)
    if (!best || d < best.distance) {
      const ab = sub(b, a)
      const l2 = dot(ab, ab)
      const t = l2 < EPS ? 0 : clamp(dot(sub(p, a), ab) / l2, 0, 1)
      best = { at: pointAt(a, b, t), distance: d }
    }
  }
  return best
}

/** آیا دو مسیر در نقطه‌ای نزدیک‌تر از تلورانس به هم می‌رسند؟ (برای آزمون رسم) */
export function pathsMeet(a: Vec[], b: Vec[], tol = 1e-6): boolean {
  for (const p of a) for (const q of b) if (dist(p, q) <= tol) return true
  return false
}

/** ساده‌سازی با الگوریتم داگلاس-پوکر، برای مسیرهای پرنقطه. */
export function simplify(points: Vec[], tol = 0.01): Vec[] {
  if (points.length <= 2) return [...points]
  const keep = new Array<boolean>(points.length).fill(false)
  keep[0] = true
  keep[points.length - 1] = true
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [i, j] = stack.pop() as [number, number]
    let maxD = 0
    let idx = -1
    for (let k = i + 1; k < j; k++) {
      const d = distToSegment(points[k], points[i], points[j])
      if (d > maxD) {
        maxD = d
        idx = k
      }
    }
    if (maxD > tol && idx !== -1) {
      keep[idx] = true
      stack.push([i, idx], [idx, j])
    }
  }
  return points.filter((_, i) => keep[i])
}

/* ───────────────────── سازگاری بردار ───────────────────── */

/** بردار یکهٔ مماس در نقطهٔ i از مسیر. */
export function tangentAt(points: Vec[], i: number): Vec {
  const k = clamp(i, 1, points.length - 1)
  const a = points[Math.max(0, k - 1)]
  const b = points[Math.min(points.length - 1, k)]
  const d = sub(b, a)
  return len(d) < EPS ? v(1, 0) : norm(d)
}

/** بردار نرمال در نقطهٔ i از مسیر. */
export function normalAt(points: Vec[], i: number): Vec {
  const t = tangentAt(points, i)
  return { x: -t.y, y: t.x }
}

/** نقطهٔ دورترین از یک خط، در مجموعهٔ نقطه‌ها (برای انتخاب کمان). */
export function farthestFromLine(points: Vec[], a: Vec, b: Vec): Vec | null {
  let best: Vec | null = null
  let bestD = -1
  const ab = sub(b, a)
  const l = len(ab)
  for (const p of points) {
    const d = l < EPS ? dist(p, a) : Math.abs(cross(ab, sub(p, a))) / l
    if (d > bestD) {
      bestD = d
      best = p
    }
  }
  return best
}

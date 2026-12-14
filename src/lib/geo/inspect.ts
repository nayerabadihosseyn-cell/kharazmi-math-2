/**
 * ─────────────────── بازرسی روابط ───────────────────
 * «این شکل چه رابطه‌ای را نشان می‌دهد؟»
 *
 * در نرم‌افزارهای هندسه، پنل جبر فقط عدد نشان نمی‌دهد؛ رابطه‌ها را
 * هم تشخیص می‌دهد. این فایل همان کار را برای دوازده رابطهٔ کتاب نهم
 * انجام می‌دهد و برای هر رابطه، هم نتیجهٔ بولی و هم توضیح فارسی
 * برمی‌گرداند تا دانش‌آموز *ببیند* چرا برقرار است.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mid, sub } from './vec'
import { EPS, angleBetweenVectors, concyclic, collinear, perpendicularBisector } from './predicates'

/* ───────────────────── گزارش ───────────────────── */

/**
 * یک رابطهٔ تشخیص‌داده‌شده.
 *
 * `strength` بین ۰ و ۱ است: هرچه رابطه «دقیق‌تر» برقرار باشد بالاتر
 * است. برای نمایش، فقط رابطه‌های بالای ۰٫۹۹ «برقرار» شمرده می‌شوند تا
 * شکل‌های تقریباً درست، ادعای غلط نسازند.
 */
export type Finding = {
  id: string
  title: string
  detail: string
  holds: boolean
  strength: number
  /** عددهای پشتوانه، برای نشان دادن در پنل */
  numbers?: { label: string; value: string }[]
}

const STRONG = 0.999

function strengthOf(err: number): number {
  return Math.max(0, 1 - err)
}

function relErr(a: number, b: number): number {
  return Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b))
}

/* ───────────────────── رابطه‌های پایه ───────────────────── */

/** وسط بودن M برای پارهٔ AB. */
export function isMidpoint(m: Vec, a: Vec, b: Vec): Finding {
  const midAB = mid(a, b)
  const e = dist(m, midAB)
  const s = strengthOf(e)
  return {
    id: 'midpoint',
    title: 'M وسط AB است',
    detail: `MA = ${dist(m, a).toFixed(3)} و MB = ${dist(m, b).toFixed(3)}`,
    holds: s > STRONG,
    strength: s,
  }
}

/** عمود بودن دو پاره. */
export function isPerpendicular(a: Vec, b: Vec, c: Vec, d: Vec): Finding {
  const u = sub(b, a)
  const w = sub(d, c)
  const cos = Math.abs(dot(u, w)) / Math.max(EPS, len(u) * len(w))
  const s = strengthOf(cos)
  return {
    id: 'perpendicular',
    title: 'دو خط عمودند',
    detail: 'ضرب داخلی بردارهای جهت صفر است.',
    holds: s > STRONG,
    strength: s,
  }
}

/** موازی بودن دو پاره. */
export function isParallel(a: Vec, b: Vec, c: Vec, d: Vec): Finding {
  const u = sub(b, a)
  const w = sub(d, c)
  const sin = Math.abs(cross(u, w)) / Math.max(EPS, len(u) * len(w))
  const s = strengthOf(sin)
  return {
    id: 'parallel',
    title: 'دو خط موازی‌اند',
    detail: 'ضرب خارجی بردارهای جهت صفر است.',
    holds: s > STRONG,
    strength: s,
  }
}

/** هم‌خطی سه نقطه. */
export function isCollinear(a: Vec, b: Vec, c: Vec): Finding {
  const area = Math.abs(cross(sub(b, a), sub(c, a))) / 2
  const scale = Math.max(1, dist(a, b) * dist(a, c))
  const s = strengthOf((area / scale) * 1000)
  return {
    id: 'collinear',
    title: 'سه نقطه هم‌خط‌اند',
    detail: 'مساحت مثلث ساخته‌شده صفر است.',
    holds: collinear(a, b, c),
    strength: s,
    numbers: [{ label: 'مساحت', value: area.toFixed(4) }],
  }
}

/** هم‌دایره‌ای بودن چهار نقطه. */
export function isConcyclic(a: Vec, b: Vec, c: Vec, d: Vec): Finding {
  const holds = concyclic(a, b, c, d)
  return {
    id: 'concyclic',
    title: 'چهار نقطه هم‌دایره‌ای‌اند',
    detail: 'دترمینان دایرهٔ گذرنده از چهار نقطه صفر است.',
    holds,
    strength: holds ? 1 : 0,
  }
}

/** آیا نقطه روی دایره است؟ */
export function isOnCircle(p: Vec, c: Vec, r: number): Finding {
  const e = Math.abs(dist(p, c) - r)
  const s = strengthOf(e)
  return {
    id: 'onCircle',
    title: 'نقطه روی دایره است',
    detail: `فاصله از مرکز ${dist(p, c).toFixed(3)} و شعاع ${r.toFixed(3)}`,
    holds: s > STRONG,
    strength: s,
  }
}

/** آیا نقطه روی خط است؟ */
export function isOnLine(p: Vec, a: Vec, b: Vec): Finding {
  const ab = sub(b, a)
  const l = len(ab)
  const d = l < EPS ? dist(p, a) : Math.abs(cross(ab, sub(p, a))) / l
  const s = strengthOf(d)
  return {
    id: 'onLine',
    title: 'نقطه روی خط است',
    detail: `فاصله از خط ${d.toFixed(4)}`,
    holds: s > STRONG,
    strength: s,
    numbers: [{ label: 'فاصله', value: d.toFixed(4) }],
  }
}

/* ───────────────────── رابطه‌های مدرسه‌ای ───────────────────── */

/**
 * قضیهٔ تالس: زاویهٔ محاطی مقابل قطر، راست است.
 *
 * برای اینکه تشخیص *کاربردی* باشد، هر سه نقطه روی یک دایره با مرکز
 * معلوم فرض می‌شوند و رابطه‌ها با تلورانس سنجیده می‌شوند.
 */
export function thales(a: Vec, b: Vec, c: Vec): Finding {
  /* زاویه در نقطهٔ B، با ضلع‌های BA و BC */
  const deg = angleBetweenVectors(sub(a, b), sub(c, b))
  const e = Math.abs(deg - 90) / 90
  const holds = e < 1e-4
  return {
    id: 'thales',
    title: 'زاویهٔ B قائمه است',
    detail: 'اگر B روی دایره به قطر AC باشد، زاویهٔ B قائمه است (تالس).',
    holds,
    strength: strengthOf(e),
    numbers: [{ label: 'زاویه', value: `${deg.toFixed(3)}°` }],
  }
}

/**
 * رابطهٔ زاویهٔ مرکزی و محاطی: مرکزی دو برابر محاطی است، وقتی هر دو
 * به یک کمان نگاه کنند.
 */
export function centralInscribed(center: Vec, p1: Vec, p2: Vec, onCirclePoint: Vec): Finding {
  const central = angleBetweenVectors(sub(p1, center), sub(p2, center))
  const inscribed = angleBetweenVectors(sub(p1, onCirclePoint), sub(p2, onCirclePoint))
  const e = Math.abs(central - 2 * inscribed) / 180
  return {
    id: 'centralInscribed',
    title: 'زاویهٔ مرکزی دو برابر زاویهٔ محاطی است',
    detail: `مرکزی ${central.toFixed(2)}° و محاطی ${inscribed.toFixed(2)}°`,
    holds: e < 1e-3,
    strength: strengthOf(e),
    numbers: [
      { label: 'مرکزی', value: `${central.toFixed(2)}°` },
      { label: 'محاطی', value: `${inscribed.toFixed(2)}°` },
    ],
  }
}

/**
 * رابطهٔ فیثاغورس در مثلث.
 * با تلورانس ۰٫۱٪ سنجیده می‌شود تا شکل کشیده‌شده با موس هم تشخیص داده شود.
 */
export function pythagoras(a: Vec, b: Vec, c: Vec): Finding {
  const sides = [dist(a, b), dist(b, c), dist(c, a)].sort((x, y) => x - y)
  const lhs = sides[0] * sides[0] + sides[1] * sides[1]
  const rhs = sides[2] * sides[2]
  const e = relErr(lhs, rhs)
  return {
    id: 'pythagoras',
    title: 'رابطهٔ فیثاغورس برقرار است',
    detail: `a² + b² = ${lhs.toFixed(3)} و c² = ${rhs.toFixed(3)}`,
    holds: e < 1e-3,
    strength: strengthOf(e),
    numbers: [
      { label: 'a²+b²', value: lhs.toFixed(3) },
      { label: 'c²', value: rhs.toFixed(3) },
    ],
  }
}

/**
 * خط اویلر: مرکز جرم، مرکز محیطی و مرکز ارتفاع‌ها هم‌خط‌اند و مرکز
 * جرم با نسبت ۲:۱ بین آن دو قرار دارد.
 */
export function eulerLine(g: Vec, o: Vec, h: Vec): Finding {
  const onLine = collinear(g, o, h)
  const r1 = dist(g, o)
  const r2 = dist(g, h)
  const ratioOk = Math.abs(r2 - 2 * r1) < 1e-6 * Math.max(1, r1)
  return {
    id: 'euler',
    title: 'خط اویلر',
    detail:
      'مرکز جرم، مرکز دایرهٔ محیطی و مرکز ارتفاع‌ها هم‌خط‌اند؛ فاصلهٔ مرکز جرم تا ارتفاع‌ها دو برابر فاصله تا مرکز محیطی است.',
    holds: onLine && ratioOk,
    strength: onLine && ratioOk ? 1 : 0,
    numbers: [
      { label: 'GO', value: r1.toFixed(3) },
      { label: 'GH', value: r2.toFixed(3) },
    ],
  }
}

/**
 * رابطهٔ تساوی دو زاویهٔ محاطی که به یک کمان نگاه می‌کنند.
 */
export function equalInscribed(p1: Vec, p2: Vec, a: Vec, b: Vec): Finding {
  const z1 = angleBetweenVectors(sub(p1, a), sub(p2, a))
  const z2 = angleBetweenVectors(sub(p1, b), sub(p2, b))
  const e = Math.abs(z1 - z2) / 180
  return {
    id: 'equalInscribed',
    title: 'دو زاویهٔ محاطی روی یک کمان برابرند',
    detail: `${z1.toFixed(2)}° و ${z2.toFixed(2)}°`,
    holds: e < 1e-3,
    strength: strengthOf(e),
  }
}

/**
 * آیا عمودمنصف‌های اضلاع در یک نقطه هم‌رس‌اند؟
 * برای بررسی «دایرهٔ محیطی» با سه رأس واقعی.
 */
export function concurrentBisectors(a: Vec, b: Vec, c: Vec): Finding {
  const p1 = perpendicularBisector(a, b)
  const p2 = perpendicularBisector(b, c)
  const o = lineMeet(p1.through, p1.dir, p2.through, p2.dir)
  if (!o) {
    return { id: 'concurrent', title: 'عمودمنصف‌ها هم‌رس‌اند', detail: 'خطوط موازی‌اند', holds: false, strength: 0 }
  }
  const r1 = dist(o, a)
  const r2 = dist(o, b)
  const r3 = dist(o, c)
  const e = Math.max(relErr(r1, r2), relErr(r2, r3))
  return {
    id: 'concurrent',
    title: 'عمودمنصف‌ها هم‌رس‌اند',
    detail: `فاصله از مرکز به سه رأس: ${r1.toFixed(3)}، ${r2.toFixed(3)}، ${r3.toFixed(3)}`,
    holds: e < 1e-4,
    strength: strengthOf(e),
  }
}

function lineMeet(p: Vec, dir: Vec, q: Vec, d2: Vec): Vec | null {
  const den = cross(dir, d2)
  if (Math.abs(den) < EPS) return null
  const t = cross(sub(q, p), d2) / den
  return add(p, { x: dir.x * t, y: dir.y * t })
}

/* ───────────────────── گزارش کامل ───────────────────── */

/**
 * گزارش همهٔ رابطه‌های ممکن از یک مجموعهٔ نقطه.
 *
 * فرض: `labels` به ترتیب نقطه‌هاست (A، B، C، …). این تابع عمداً
 * «حریص» است: همهٔ رابطه‌های شناخته‌شده را امتحان می‌کند و فقط
 * آن‌هایی را که برقرارند برمی‌گرداند.
 */
export function inspectPoints(points: Vec[], labels?: string[]): Finding[] {
  const out: Finding[] = []
  const n = (i: number) => labels?.[i] ?? String.fromCharCode(65 + i)

  if (points.length >= 3) {
    const [a, b, c] = points
    out.push(isCollinear(a, b, c))
    out.push(thales(a, b, c))
    out.push(pythagoras(a, b, c))
    out.push(concurrentBisectors(a, b, c))
  }
  if (points.length >= 4) {
    out.push(isConcyclic(points[0], points[1], points[2], points[3]))
  }
  /* عمود بودن همهٔ جفت‌های اضلاع متوالی */
  for (let i = 0; i + 2 < points.length; i++) {
    const f = isPerpendicular(points[i], points[i + 1], points[i + 1], points[i + 2])
    if (f.holds) out.push({ ...f, title: `${n(i)}${n(i + 1)} عمود بر ${n(i + 1)}${n(i + 2)} است` })
  }
  return out.filter((f) => f.holds)
}

/** متن یک‌خطی خلاصهٔ گزارش، برای نوار وضعیت. */
export function findingSummary(findings: Finding[]): string {
  if (findings.length === 0) return 'رابطهٔ شناخته‌شده‌ای دیده نشد.'
  return findings.map((f) => f.title).join(' · ')
}

/** شمار رابطه‌های برقرار. */
export function countHolding(findings: Finding[]): number {
  return findings.filter((f) => f.holds).length
}

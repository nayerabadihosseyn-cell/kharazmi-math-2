/**
 * ─────────────────── ساخت‌های خط‌کش و پرگار ───────────────────
 * ساخت‌های کلاسیک هندسه با ترتیب گام‌به‌گام: هر ساخت، فهرست گام‌هایی
 * برمی‌گرداند که خودشان قابل اجرا و قابل نمایش‌اند.
 *
 * چرا اینجا؟
 *   「ساخت» فقط یک نتیجه نیست؛ *دلیل* است. اگر دانش‌آموز ببیند که
 *   عمودمنصف از دو کمان متقاطع ساخته می‌شود، هم دلیل می‌بیند و هم
 *   مراحل را می‌تواند روی کاغذ تکرار کند. پس هر تابع هم نتیجه می‌دهد
 *   و هم گام‌ها.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, len, mid, mul, norm, sub } from './vec'
import { EPS, angleNorm, perpendicularBisector, segmentIntersect } from './predicates'

/* ───────────────────── گام ساخت ───────────────────── */

/**
 * یک گام ساخت.
 *
 * `points` نقطه‌های تازه‌ای است که گام می‌سازد و `curves` مسیرهایی که
 * رسم می‌شود. گام‌ها عمداً داده‌اند، نه تابع، تا هم قابل نمایش باشند
 * و هم قابل ذخیره.
 */
export type Step = {
  title: string
  detail: string
  points: { at: Vec; label: string }[]
  curves: { path: Vec[]; kind: 'line' | 'circle' | 'arc' | 'segment' }[]
}

/** ساخت «وسط پاره» با دو کمان و خط واصل. */
export function constructPerpendicularBisector(a: Vec, b: Vec): Step[] {
  const r = dist(a, b)
  if (r < EPS) return []
  const m = mid(a, b)
  const inter = lensIntersect(a, b, r)
  const steps: Step[] = []
  steps.push({
    title: 'دو کمان با شعاع AB',
    detail: 'پرگار را به اندازهٔ AB باز کن و از هر دو سر پاره کمان بزن.',
    points: [],
    curves: [
      { path: circlePoints(a, r), kind: 'circle' },
      { path: circlePoints(b, r), kind: 'circle' },
    ],
  })
  if (inter.length >= 2) {
    steps.push({
      title: 'دو نقطهٔ تقاطع کمان‌ها',
      detail: 'این دو نقطه از A و B به یک فاصله‌اند، پس روی عمودمنصف‌اند.',
      points: [
        { at: inter[0], label: 'P' },
        { at: inter[1], label: 'Q' },
      ],
      curves: [],
    })
    steps.push({
      title: 'خط PQ',
      detail: 'خط PQ از وسط AB می‌گذرد و بر آن عمود است.',
      points: [{ at: m, label: 'M' }],
      curves: [{ path: [inter[0], inter[1]], kind: 'line' }],
    })
  }
  return steps
}

/** نقاط تقاطع دو دایرهٔ هم‌شعاع حول a و b. */
function lensIntersect(a: Vec, b: Vec, r: number): Vec[] {
  const d = dist(a, b)
  if (d < EPS || d > 2 * r) return []
  const h = Math.sqrt(Math.max(0, r * r - (d * d) / 4))
  const m = mid(a, b)
  const u = norm(sub(b, a))
  const n = { x: -u.y, y: u.x }
  return [add(m, mul(n, h)), sub(m, mul(n, h))]
}

/** نقطه‌های دایره به‌صورت مسیر (بدون import از curves، تا حلقه نسازیم). */
function circlePoints(c: Vec, r: number, samples = 90): Vec[] {
  const out: Vec[] = []
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2
    out.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) })
  }
  return out
}

/** ساخت عمود بر خط از نقطه‌ای روی آن (یا بیرون آن). */
export function constructPerpendicular(from: Vec, lineA: Vec, lineB: Vec): Step[] {
  const dir = sub(lineB, lineA)
  if (len(dir) < EPS) return []
  const u = norm(dir)
  const n = { x: -u.y, y: u.x }
  return [
    {
      title: 'خط عمود',
      detail: 'از نقطه، در جهت عمود بر خط، خطی رسم می‌شود.',
      points: [{ at: from, label: 'P' }],
      curves: [{ path: [sub(from, mul(n, 1e4)), add(from, mul(n, 1e4))], kind: 'line' }],
    },
  ]
}

/** ساخت موازی با خط از نقطهٔ بیرونی. */
export function constructParallel(from: Vec, lineA: Vec, lineB: Vec): Step[] {
  const dir = sub(lineB, lineA)
  if (len(dir) < EPS) return []
  const u = norm(dir)
  return [
    {
      title: 'خط موازی',
      detail: 'خطی با همان جهت خط داده‌شده، از نقطهٔ داده‌شده.',
      points: [{ at: from, label: 'P' }],
      curves: [{ path: [sub(from, mul(u, 1e4)), add(from, mul(u, 1e4))], kind: 'line' }],
    },
  ]
}

/** ساخت نیمساز زاویه با پرگار (روش کتاب). */
export function constructAngleBisector(b: Vec, a: Vec, c: Vec, radius = 3): Step[] {
  const u = norm(sub(a, b))
  const w = norm(sub(c, b))
  if (len(u) < EPS || len(w) < EPS) return []
  const p1 = add(b, mul(u, radius))
  const p2 = add(b, mul(w, radius))
  const inter = lensIntersect(p1, p2, Math.max(EPS, dist(p1, p2) * 0.9))
  const steps: Step[] = [
    {
      title: 'کمان روی دو بازو',
      detail: 'از رأس، کمانی بزن که دو بازو را در دو نقطه ببرد.',
      points: [
        { at: p1, label: 'D' },
        { at: p2, label: 'E' },
      ],
      curves: [{ path: arcPoints(b, radius, u, w), kind: 'arc' }],
    },
  ]
  if (inter.length > 0) {
    const pick = inter[0]
    steps.push({
      title: 'کمان از D و E',
      detail: 'از D و E کمان‌هایی با شعاع برابر بزن تا همدیگر را ببرند.',
      points: [{ at: pick, label: 'F' }],
      curves: [{ path: circlePoints(p1, dist(p1, pick)), kind: 'circle' }],
    })
    steps.push({
      title: 'نیمساز',
      detail: 'خط BF زاویه را دو نیم می‌کند.',
      points: [],
      curves: [{ path: [b, pick], kind: 'line' }],
    })
  }
  return steps
}

/** کمان بین دو جهت، برای نمایش. */
function arcPoints(c: Vec, r: number, u: Vec, w: Vec, samples = 30): Vec[] {
  const a1 = Math.atan2(u.y, u.x)
  const a2 = Math.atan2(w.y, w.x)
  let d = angleNorm(a2 - a1)
  if (d > Math.PI) d -= Math.PI * 2
  const out: Vec[] = []
  for (let i = 0; i <= samples; i++) {
    const t = a1 + (d * i) / samples
    out.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) })
  }
  return out
}

/** ساخت مثلث متساوی‌الاضلاع روی پارهٔ AB. */
export function constructEquilateral(a: Vec, b: Vec): Step[] {
  const r = dist(a, b)
  if (r < EPS) return []
  const inter = lensIntersect(a, b, r)
  if (inter.length < 2) return []
  return [
    {
      title: 'دو کمان به شعاع AB',
      detail: 'از A و B کمان‌هایی به شعاع خود AB بزن.',
      points: [],
      curves: [
        { path: circlePoints(a, r), kind: 'circle' },
        { path: circlePoints(b, r), kind: 'circle' },
      ],
    },
    {
      title: 'رأس سوم',
      detail: 'تقاطع کمان‌ها، رأس سوم مثلث متساوی‌الاضلاع است.',
      points: [{ at: inter[0], label: 'C' }],
      curves: [
        { path: [a, b], kind: 'segment' },
        { path: [b, inter[0]], kind: 'segment' },
        { path: [inter[0], a], kind: 'segment' },
      ],
    },
  ]
}

/** ساخت مثلث با سه ضلع داده‌شده (اگر ممکن باشد). */
export function constructTriangleSSS(a: Vec, b: Vec, ac: number, bc: number): Vec[] | null {
  const ab = dist(a, b)
  if (ab < EPS || ac + bc < ab - EPS || Math.abs(ac - bc) > ab + EPS) return null
  /* دایره به مرکز A و شعاع ac، دایره به مرکز B و شعاع bc */
  const x = (ab * ab + ac * ac - bc * bc) / (2 * ab)
  const h2 = ac * ac - x * x
  if (h2 < -EPS) return null
  const h = Math.sqrt(Math.max(0, h2))
  const u = norm(sub(b, a))
  const n = { x: -u.y, y: u.x }
  const foot = add(a, mul(u, x))
  return [add(foot, mul(n, h)), sub(foot, mul(n, h))]
}

/** ساخت مماس بر دایره از نقطهٔ بیرونی. */
export function constructTangents(p: Vec, c: Vec, r: number): Step[] {
  const d = dist(p, c)
  if (d < r - EPS) return []
  const m = mid(p, c)
  const rm = d / 2
  const inter = lensIntersect(c, p, r)
  const inter2 = inter.length > 0 ? inter : tangentPointsLocal(p, c, r)
  if (inter2.length === 0) return []
  return [
    {
      title: 'دایرهٔ کمکی',
      detail: 'دایره‌ای به قطر PC رسم کن.',
      points: [],
      curves: [{ path: circlePoints(m, rm), kind: 'circle' }],
    },
    {
      title: 'نقطه‌های مماس',
      detail: 'تقاطع دو دایره، نقطه‌های مماس است.',
      points: inter2.map((q, i) => ({ at: q, label: i === 0 ? 'T₁' : 'T₂' })),
      curves: [
        { path: [p, inter2[0]], kind: 'segment' },
        ...(inter2[1] ? [{ path: [p, inter2[1]], kind: 'segment' as const }] : []),
      ],
    },
  ]
}

/** نقطهٔ مماس محلی (بدون وابستگی به predicates). */
function tangentPointsLocal(p: Vec, c: Vec, r: number): Vec[] {
  const d = dist(p, c)
  if (d < r - EPS) return []
  const a = (r * r) / d
  const h = Math.sqrt(Math.max(0, r * r - a * a))
  const u = norm(sub(p, c))
  const base = add(c, mul(u, a))
  const n = { x: -u.y, y: u.x }
  return [add(base, mul(n, h)), sub(base, mul(n, h))]
}

/** ساخت دایرهٔ محیطی مثلث. */
export function constructCircumcircle(a: Vec, b: Vec, c: Vec): Step[] {
  const p1 = perpendicularBisector(a, b)
  const p2 = perpendicularBisector(b, c)
  const center = lineIntersectLocal(p1.through, add(p1.through, p1.dir), p2.through, add(p2.through, p2.dir))
  if (!center) return []
  const r = dist(center, a)
  return [
    {
      title: 'دو عمودمنصف',
      detail: 'عمودمنصف دو ضلع را رسم کن؛ تقاطعشان مرکز دایرهٔ محیطی است.',
      points: [{ at: center, label: 'O' }],
      curves: [
        { path: [sub(p1.through, mul(norm(p1.dir), 1e4)), add(p1.through, mul(norm(p1.dir), 1e4))], kind: 'line' },
        { path: [sub(p2.through, mul(norm(p2.dir), 1e4)), add(p2.through, mul(norm(p2.dir), 1e4))], kind: 'line' },
      ],
    },
    {
      title: 'دایرهٔ محیطی',
      detail: 'دایره‌ای به مرکز O و شعاع OA.',
      points: [],
      curves: [{ path: circlePoints(center, r), kind: 'circle' }],
    },
  ]
}

function lineIntersectLocal(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Vec | null {
  const d1 = sub(a2, a1)
  const d2 = sub(b2, b1)
  const den = cross(d1, d2)
  if (Math.abs(den) < EPS) return null
  const t = cross(sub(b1, a1), d2) / den
  return add(a1, mul(d1, t))
}

/** ساخت دایرهٔ محاطی مثلث. */
export function constructIncircle(a: Vec, b: Vec, c: Vec): Step[] {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = la + lb + lc
  if (s < EPS) return []
  const center = { x: (la * a.x + lb * b.x + lc * c.x) / s, y: (la * a.y + lb * b.y + lc * c.y) / s }
  const area = Math.abs(cross(sub(b, a), sub(c, a))) / 2
  const r = (2 * area) / s
  return [
    {
      title: 'نیمسازها',
      detail: 'نیمساز دو زاویه را رسم کن؛ تقاطعشان مرکز دایرهٔ محاطی است.',
      points: [{ at: center, label: 'I' }],
      curves: [
        { path: [b, center], kind: 'line' },
        { path: [c, center], kind: 'line' },
      ],
    },
    {
      title: 'دایرهٔ محاطی',
      detail: 'دایره‌ای به مرکز I و شعاع فاصلهٔ I از هر ضلع.',
      points: [],
      curves: [{ path: circlePoints(center, r), kind: 'circle' }],
    },
  ]
}

/** تقسیم پاره به n قسمت مساوی (با خطوط کمکی موازی). */
export function constructDivideSegment(a: Vec, b: Vec, n: number): Step[] {
  if (n < 2) return []
  const d = sub(b, a)
  const u = norm(d)
  const nrm = { x: -u.y * 0.6, y: u.x * 0.6 }
  const steps: Step[] = [
    {
      title: 'نیم‌خط کمکی',
      detail: 'از A نیم‌خطی با زاویهٔ دلخواه رسم کن.',
      points: [],
      curves: [{ path: [a, add(a, mul(norm(add(u, nrm)), len(d) * 1.2))], kind: 'line' }],
    },
  ]
  const helperDir = norm(add(u, nrm))
  const pts: { at: Vec; label: string }[] = []
  const h = len(d) / n
  for (let i = 1; i <= n; i++) pts.push({ at: add(a, mul(helperDir, h * i)), label: `P${i}` })
  steps.push({
    title: `${n} قسمت مساوی روی نیم‌خط`,
    detail: 'با پرگار، n پارهٔ مساوی روی نیم‌خط جدا کن.',
    points: pts,
    curves: [],
  })
  const divisions: { at: Vec; label: string }[] = []
  for (let i = 1; i < n; i++) divisions.push({ at: add(a, mul(u, (len(d) * i) / n)), label: `D${i}` })
  steps.push({
    title: 'خطوط موازی',
    detail: 'از هر نقطهٔ نیم‌خط، خطی موازی با خط واصل آخرین نقطه و B رسم کن.',
    points: divisions,
    curves: [],
  })
  return steps
}

/* ───────────────────── بررسی ساخت ───────────────────── */

/**
 * آیا نقطه‌ای روی دایره است؟ (با تلورانس نسبی)
 * برای آزمون درستی ساخت‌ها استفاده می‌شود.
 */
export function onCircleExact(p: Vec, c: Vec, r: number, tol = 1e-6): boolean {
  return Math.abs(dist(p, c) - r) <= tol * Math.max(1, r)
}

/** آیا نقطه روی خط AB است؟ */
export function onLineExact(p: Vec, a: Vec, b: Vec, tol = 1e-6): boolean {
  const ab = sub(b, a)
  const ap = sub(p, a)
  const l = len(ab)
  if (l < EPS) return dist(p, a) < tol
  return Math.abs(cross(ab, ap)) / l <= tol * Math.max(1, l)
}

/** آیا دو پاره همدیگر را قطع می‌کنند و کجا؟ */
export function crossing(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Vec | null {
  const hit = segmentIntersect(a1, a2, b1, b2)
  return hit.kind === 'point' ? hit.at : null
}

/** آیا نقطه از دو سر پاره به یک فاصله است؟ (روی عمودمنصف) */
export function equidistant(p: Vec, a: Vec, b: Vec, tol = 1e-6): boolean {
  return Math.abs(dist(p, a) - dist(p, b)) <= tol * Math.max(1, dist(p, a))
}

/** آیا نقطه از دو خط به یک فاصله است؟ (روی نیمساز) */
export function equidistantFromLines(p: Vec, a1: Vec, a2: Vec, b1: Vec, b2: Vec, tol = 1e-6): boolean {
  const d1 = lineDist(p, a1, a2)
  const d2 = lineDist(p, b1, b2)
  return Math.abs(d1 - d2) <= tol * Math.max(1, d1)
}

function lineDist(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l = len(ab)
  if (l < EPS) return dist(p, a)
  return Math.abs(cross(ab, sub(p, a))) / l
}

/**
 * استدلال ساخت: فهرست ادعاهایی که یک ساخت ثابت می‌کند.
 * برای پنل «مراحل ساخت» استفاده می‌شود.
 */
export function claimsOf(kind: string): string[] {
  switch (kind) {
    case 'perpendicularBisector':
      return ['هر نقطه روی عمودمنصف از دو سر پاره به یک فاصله است', 'عمودمنصف از وسط پاره می‌گذرد']
    case 'angleBisector':
      return ['هر نقطه روی نیمساز از دو بازو به یک فاصله است', 'دو زاویهٔ ساخته‌شده برابرند']
    case 'circumcircle':
      return ['مرکز دایره از سه رأس به یک فاصله است', 'سه عمودمنصف در یک نقطه هم‌رس‌اند']
    case 'incircle':
      return ['مرکز دایره از سه ضلع به یک فاصله است', 'سه نیمساز در یک نقطه هم‌رس‌اند']
    case 'equilateral':
      return ['سه ضلع برابرند', 'سه زاویه ۶۰ درجه‌اند']
    default:
      return []
  }
}

/** تبدیل درجه به رادیان، برای ساخت‌های زاویه‌ای. */
export function deg2rad(d: number): number {
  return (d * Math.PI) / 180
}

/** ساخت زاویهٔ داده‌شده روی یک بازو. */
export function constructAngle(b: Vec, a: Vec, degrees: number): Step[] {
  const u = norm(sub(a, b))
  const t = (degrees * Math.PI) / 180
  const d = { x: u.x * Math.cos(t) - u.y * Math.sin(t), y: u.x * Math.sin(t) + u.y * Math.cos(t) }
  return [
    {
      title: `زاویهٔ ${degrees}°`,
      detail: 'از بازو، به اندازهٔ زاویهٔ خواسته‌شده بچرخ.',
      points: [{ at: add(b, d), label: 'C' }],
      curves: [{ path: [b, add(b, d)], kind: 'line' }],
    },
  ]
}

/** وسط کمان بین دو نقطه روی دایره (برای ساخت‌های زاویه‌ای). */
export function arcCenterPoint(c: Vec, r: number, a: Vec, b: Vec): Vec | null {
  const u = norm(sub(a, c))
  const w = norm(sub(b, c))
  const s = add(u, w)
  if (len(s) < EPS) return null
  return add(c, mul(norm(s), r))
}

/** مرکز دایرهٔ مماس بر دو خط (نیمسازها) — نقطهٔ مرکز روی نیمساز. */
export function touchCirclesCenter(a: Vec, b: Vec, c: Vec, which: 0 | 1 = 0): Vec | null {
  const u = norm(sub(a, b))
  const w = norm(sub(c, b))
  const s = which === 0 ? add(u, w) : sub(u, w)
  if (len(s) < EPS) return null
  return add(b, norm(s))
}

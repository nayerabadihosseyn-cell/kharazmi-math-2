/**
 * ─────────────────── لایهٔ رسم ───────────────────
 * تبدیل «معنای هندسی» به «دادهٔ رسم».
 *
 * چرا جدا از کامپوننت است؟
 *   اگر منطق رسم داخل JSX باشد، تنها راه آزمودنش اسکرین‌شات گرفتن است.
 *   اینجا همه‌چیز تابع خالص است: مسیر SVG، جای برچسب، جهت فلش، زاویهٔ
 *   کمان، نقطهٔ چسبیدن و ترتیب لایه‌ها. بوم فقط خروجی را می‌کشد.
 *
 * این لایه نه به React وابسته است نه به DOM.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, dist, dot, len, mid, mul, norm, perp, sub } from './vec'
import { EPS, clamp, distToSegment, pointAt, slopeAngle, slopeOf } from './predicates'

/* ───────────────────── دستگاه مختصات ───────────────────── */

/**
 * دستگاه مختصات صفحه.
 *
 * یک تصمیم مهم: «جهان» ریاضی است (y بالا) و «صفحه» پیکسل است (y پایین).
 * همهٔ تبدیل‌ها فقط از این دو تابع رد می‌شوند تا نشانهٔ منفی y در یک جا
 * مدیریت شود، نه در بیست جای پراکنده.
 */
export type Viewport = {
  /** عرض و ارتفاع در پیکسل */
  w: number
  h: number
  /** پیکسل بر واحد */
  scale: number
  /** جابه‌جایی صفحه (پیکسل) */
  ox: number
  oy: number
}

export function screenOf(vp: Viewport, p: Vec): Vec {
  return { x: vp.w / 2 + vp.ox - p.x * vp.scale, y: vp.h / 2 + vp.oy - p.y * vp.scale }
}

export function worldOf(vp: Viewport, s: Vec): Vec {
  return { x: -(s.x - vp.w / 2 - vp.ox) / vp.scale, y: -(s.y - vp.h / 2 - vp.oy) / vp.scale }
}

/** پیکسل به واحد، برای آستانه‌های برخورد موس. */
export function tolWorld(vp: Viewport, px: number): number {
  return px / vp.scale
}

/** کادر دید در دستگاه ریاضی. */
export function visibleBox(vp: Viewport): { minX: number; maxX: number; minY: number; maxY: number } {
  const a = worldOf(vp, { x: 0, y: 0 })
  const b = worldOf(vp, { x: vp.w, y: vp.h })
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxY: Math.max(a.y, b.y),
  }
}

/** برازش یک مجموعه نقطه به کادر، با حاشیه. */
export function fitView(points: Vec[], vp: Viewport, margin = 0.12): { scale: number; ox: number; oy: number } {
  if (points.length === 0) return { scale: vp.scale, ox: 0, oy: 0 }
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const w = Math.max(1e-6, maxX - minX)
  const h = Math.max(1e-6, maxY - minY)
  const scale = Math.min((vp.w * (1 - 2 * margin)) / w, (vp.h * (1 - 2 * margin)) / h)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  return { scale, ox: cx * scale, oy: cy * scale }
}

/* ───────────────────── مسیر ───────────────────── */

/** مسیر SVG از فهرست نقطه‌های صفحه. */
export function pathD(points: Vec[], closed = false): string {
  if (points.length === 0) return ''
  const parts: string[] = []
  for (let i = 0; i < points.length; i++) {
    parts.push(`${i === 0 ? 'M' : 'L'}${round2(points[i].x)},${round2(points[i].y)}`)
  }
  if (closed) parts.push('Z')
  return parts.join(' ')
}

function round2(x: number): number {
  return Math.round(x * 100) / 100
}

/**
 * مسیر صاف با منحنی بزیه، برای توابع و مسیرهای نمونه‌برداری‌شده.
 *
 * چرا بزیه و نه خط؟ خط با نمونه‌های کم، گوشه‌دار دیده می‌شود؛ خروجی
 * این تابع با همان نمونه‌ها نرم است. نقاط کنترل در میانهٔ پاره‌ها
 * می‌نشینند که ساده‌ترین منحنی درون‌یابی نرم است.
 */
export function smoothPathD(points: Vec[]): string {
  if (points.length < 2) return pathD(points)
  const p = points
  let d = `M${round2(p[0].x)},${round2(p[0].y)}`
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i]
    const b = p[i + 1]
    const c = mid(a, b)
    d += ` Q${round2(a.x)},${round2(a.y)} ${round2(c.x)},${round2(c.y)}`
  }
  const last = p[p.length - 1]
  d += ` L${round2(last.x)},${round2(last.y)}`
  return d
}

/** مسیر دایره به‌صورت چهار کمان بزیه (سریع‌تر از ۷۲ خط و دقیق‌تر). */
export function circlePathD(c: Vec, rPx: number): string {
  const k = 0.5522847498 * rPx
  const { x, y } = c
  return [
    `M${round2(x - rPx)},${round2(y)}`,
    `C${round2(x - rPx)},${round2(y - k)} ${round2(x - k)},${round2(y - rPx)} ${round2(x)},${round2(y - rPx)}`,
    `C${round2(x + k)},${round2(y - rPx)} ${round2(x + rPx)},${round2(y - k)} ${round2(x + rPx)},${round2(y)}`,
    `C${round2(x + rPx)},${round2(y + k)} ${round2(x + k)},${round2(y + rPx)} ${round2(x)},${round2(y + rPx)}`,
    `C${round2(x - k)},${round2(y + rPx)} ${round2(x - rPx)},${round2(y + k)} ${round2(x - rPx)},${round2(y)}`,
    'Z',
  ].join(' ')
}

/** مسیر بیضی با محورهای چرخیده. */
export function ellipsePathD(c: Vec, rx: number, ry: number, theta = 0): string {
  const steps = 72
  const pts: Vec[] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const x = rx * Math.cos(t)
    const y = ry * Math.sin(t)
    pts.push({
      x: c.x + x * Math.cos(theta) - y * Math.sin(theta),
      y: c.y + x * Math.sin(theta) + y * Math.cos(theta),
    })
  }
  return pathD(pts, true)
}

/* ───────────────────── فلش ───────────────────── */

/**
 * مثلث فلش در انتهای یک پاره، در دستگاه صفحه.
 *
 * اندازه در پیکسل ثابت می‌ماند تا با زوم، فلش غول یا ناپدید نشود.
 */
export function arrowHead(from: Vec, to: Vec, sizePx = 9, spread = 0.38): Vec[] {
  const d = sub(to, from)
  const l = len(d)
  if (l < 1e-6) return []
  const u = mul(d, 1 / l)
  const base = sub(to, mul(u, sizePx))
  const n = perp(u)
  return [to, add(base, mul(n, sizePx * spread)), sub(base, mul(n, sizePx * spread))]
}

/** فلش دوطرفه (برای بردارهای آزاد). */
export function doubleArrow(from: Vec, to: Vec, sizePx = 9): Vec[][] {
  return [arrowHead(from, to, sizePx), arrowHead(to, from, sizePx)]
}

/* ───────────────────── کمان ───────────────────── */

/**
 * دادهٔ کمان زاویه برای رسم.
 *
 * خروجی شامل نقطهٔ آغاز و پایان کمان در صفحه، شعاع پیکسلی و پارامتر
 * `largeArc`/`sweep` است — یعنی همه‌چیز برای یک `<path d="A…">`.
 */
export type ArcDrawing = {
  d: string
  /** نقطهٔ میانی کمان، برای نشستن مقدار روی کمان */
  labelAt: Vec
  /** آیا زاویه راست است؟ (باید مربع کشیده شود) */
  right: boolean
  /** مسیر مربع زاویهٔ راست */
  rightD?: string
  /** زاویهٔ اندازه‌گیری‌شده بر حسب درجه */
  degrees: number
}

export function angleArc(A: Vec, B: Vec, C: Vec, radiusPx = 26): ArcDrawing | null {
  const v1 = sub(A, B)
  const v2 = sub(C, B)
  if (len(v1) < EPS || len(v2) < EPS) return null
  const a1 = Math.atan2(-v1.y, v1.x)
  const a2 = Math.atan2(-v2.y, v2.x)
  let delta = a2 - a1
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  const deg = (Math.abs(delta) * 180) / Math.PI

  const along = (dir: Vec, d: number) => add(B, mul(norm(dir), d))
  const s1 = along(v1, 1)
  const s2 = along(v2, 1)

  /* دستگاه صفحه: y معکوس می‌شود */
  const p1 = { x: B.x + (s1.x - B.x) * radiusPx, y: B.y - (s1.y - B.y) * radiusPx }
  const p2 = { x: B.x + (s2.x - B.x) * radiusPx, y: B.y - (s2.y - B.y) * radiusPx }
  const center = { x: B.x, y: B.y }
  void center

  const isRight = Math.abs(deg - 90) < 1.2
  const midAngle = a1 - delta / 2
  const labelAt = { x: B.x + Math.cos(midAngle) * (radiusPx + 14), y: B.y + Math.sin(midAngle) * (radiusPx + 14) }

  const sweep = delta < 0 ? 1 : 0
  const large = Math.abs(delta) > Math.PI ? 1 : 0
  const d = `M${round2(p1.x)},${round2(p1.y)} A${radiusPx},${radiusPx} 0 ${large} ${sweep} ${round2(p2.x)},${round2(p2.y)}`

  if (isRight) {
    const q1 = { x: B.x + (s1.x - B.x) * 13, y: B.y - (s1.y - B.y) * 13 }
    const q2 = { x: B.x + (s2.x - B.x) * 13, y: B.y - (s2.y - B.y) * 13 }
    const corner = { x: q1.x + q2.x - B.x, y: q1.y + q2.y - B.y }
    return {
      d,
      labelAt,
      right: true,
      rightD: `M${round2(q1.x)},${round2(q1.y)} L${round2(corner.x)},${round2(corner.y)} L${round2(q2.x)},${round2(q2.y)}`,
      degrees: deg,
    }
  }
  return { d, labelAt, right: false, degrees: deg }
}

/** اندازه‌گذاری پاره: خط اندازه + تیک‌های دو سر. */
export type DimensionDrawing = {
  line: [Vec, Vec]
  ticks: [Vec, Vec][]
  labelAt: Vec
  length: number
}

export function dimension(A: Vec, B: Vec, offsetPx = 0, tickPx = 5, labelAt?: Vec): DimensionDrawing {
  const d = sub(B, A)
  const u = len(d) > EPS ? norm(d) : { x: 1, y: 0 }
  const n = perp(u)
  const a2 = add(A, mul(n, offsetPx))
  const b2 = add(B, mul(n, offsetPx))
  const tick = (p: Vec) => [add(p, mul(n, tickPx)), sub(p, mul(n, tickPx))] as [Vec, Vec]
  return {
    line: [a2, b2],
    ticks: [tick(a2), tick(b2)],
    labelAt: labelAt ?? add(mid(a2, b2), mul(n, -10)),
    length: len(d),
  }
}

/* ───────────────────── برچسب ───────────────────── */

/**
 * جای برچسب نقطه، تا روی خط‌ها و نقطه‌های دیگر نیفتد.
 *
 * هشت جهت اطراف نقطه را امتحان می‌کنیم و اولین جهتی را برمی‌داریم که
 * از همهٔ موانع دور باشد. این همان کاری است که نرم‌افزارهای هندسه
 * ضمنی انجام می‌دهند و تفاوت ظاهری بزرگی می‌سازد.
 */
export function labelAnchor(p: Vec, obstacles: { at: Vec; r: number }[], gap = 11): Vec {
  const dirs: Vec[] = [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
    { x: 0, y: -1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ]
  let best = add(p, mul(dirs[0], gap))
  let bestScore = -Infinity
  for (const dir of dirs) {
    const at = add(p, mul(norm(dir), gap))
    let score = 0
    for (const o of obstacles) {
      const d = dist(at, o.at)
      score += Math.min(d, 40) - o.r
    }
    if (score > bestScore) {
      bestScore = score
      best = at
    }
  }
  return best
}

/** جای برچسب شیء: وسط مسیر، کمی بیرون از آن. */
export function objectLabelAnchor(path: Vec[][], offsetPx = 9): Vec {
  const pts = path[0] ?? []
  if (pts.length === 0) return { x: 0, y: 0 }
  if (pts.length < 3) return { x: 0, y: -offsetPx }
  const i = Math.floor(pts.length / 2)
  const a = pts[Math.max(0, i - 1)]
  const b = pts[i]
  const u = len(sub(b, a)) > EPS ? norm(sub(b, a)) : { x: 1, y: 0 }
  return add(b, mul(perp(u), -offsetPx))
}

/* ───────────────────── چسبیدن ───────────────────── */

/**
 * نقطهٔ چسبیدن روی یک مسیر نمونه‌برداری‌شده.
 *
 * برای «نقطه روی شیء» لازم است: کاربر نزدیک خط کلیک می‌کند و باید
 * دقیقاً روی خط بنشیند، نه نزدیکش.
 */
export type Snap = { at: Vec; distance: number; segment: number; t: number }

export function snapToPath(points: Vec[], p: Vec): Snap | null {
  if (points.length < 2) return null
  let best: Snap | null = null
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const d = distToSegment(p, a, b)
    if (!best || d < best.distance) {
      const ab = sub(b, a)
      const l2 = dot(ab, ab)
      const t = l2 < EPS ? 0 : clamp(dot(sub(p, a), ab) / l2, 0, 1)
      best = { at: pointAt(a, b, t), distance: d, segment: i - 1, t }
    }
  }
  return best
}

/** لیست موانع برای جای‌گذاری برچسب از نقطه‌ها. */
export function pointObstacles(points: { at: Vec }[], r = 10): { at: Vec; r: number }[] {
  return points.map((p) => ({ at: p.at, r }))
}

/* ───────────────────── لایه‌بندی ───────────────────── */

/**
 * ترتیب رسم اشیا، از پایین به بالا.
 *
 * مثل نرم‌افزارهای هندسه: پرکردن‌های چندضلعی زیر همه، بعد منحنی‌ها،
 * بعد اندازه‌ها، بعد نقطه‌ها، بعد برچسب‌ها. اگر ترتیب به هم بریزد،
 * نقطه‌ها زیر چندضلعی گم می‌شوند.
 */
export const DRAW_ORDER = ['polygon', 'conic', 'curve', 'line', 'measure', 'point', 'label', 'overlay'] as const
export type DrawLayer = (typeof DRAW_ORDER)[number]

export function layerRank(layer: DrawLayer): number {
  return DRAW_ORDER.indexOf(layer)
}

/**
 * مرتب‌سازی پایدار بر اساس لایه، و در لایهٔ یکسان بر اساس شمارهٔ ساخت.
 * پایدار بودن یعنی شکل هنگام جابه‌جایی نمی‌لرزد.
 */
export function sortForDraw<T extends { layer: DrawLayer; order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => layerRank(a.layer) - layerRank(b.layer) || a.order - b.order)
}

/* ───────────────────── رنگ و قلم ───────────────────── */

/** شفافیت پرکردن چندضلعی، همان‌قدر که شکل زیرش دیده شود. */
export const FILL_ALPHA = 0.09

/** ضخامت قلم بر حسب انتخاب بودن. */
export const STROKE = { normal: 2.2, selected: 3.8, hover: 2.9 } as const

/** شعاع نقطه بر حسب حالت. */
export const DOT = { normal: 5, selected: 6, hover: 6 } as const

/** الگوی خط‌چین. */
export const DASH = { dashed: '8 6', dotted: '2 4', solid: undefined } as const

/** اندازه‌های برچسب. */
export const FONT = { point: 13.5, object: 10.5, measure: 11, axis: 10, text: 13 } as const

/* ───────────────────── چیزهای دیگر ───────────────────── */

/* شیب و زاویهٔ شیب در `predicates` تعریف شده‌اند تا یک تعریف مشترک داشته باشیم. */
void slopeAngle
void slopeOf

/** تقاطع پاره با کادر دید، برای بریدن مسیرهای بلند پیش از رسم. */
export function clipPolylineToBox(
  points: Vec[],
  box: { minX: number; maxX: number; minY: number; maxY: number },
): Vec[][] {
  const inside = (p: Vec) => p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY
  const out: Vec[][] = []
  let run: Vec[] = []
  for (const p of points) {
    if (inside(p)) {
      run.push(p)
    } else {
      if (run.length > 1) out.push(run)
      run = []
    }
  }
  if (run.length > 1) out.push(run)
  return out
}

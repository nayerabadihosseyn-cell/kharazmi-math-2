/**
 * ─────────────────── انتخاب و گرفته‌شدن ───────────────────
 * منطق «کدام شیء زیر موس است» و «چه چیزی انتخاب شود».
 *
 * چرا جدا از بوم؟
 *   این منطق در سه جا لازم است: کلیک بوم، کادر انتخاب، و آزمون خودکار.
 *   اگر داخل کامپوننت بنشیند، هیچ‌کدام قابل آزمودن نیست.
 *
 * قاعدهٔ اولویت (همان که در نرم‌افزارهای هندسه جا افتاده):
 *   نقطه > اندازه/برچسب > خط و دایره > سطح
 * چون نقطه کوچک‌ترین شیء است و اگر اولویت پایین داشته باشد، هرگز
 * نمی‌توان آن را از روی خط گرفت.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { dist, len, sub } from './vec'
import type { Id } from './scene'
import { EPS, clamp, distToSegment, insidePolygon, onSegment } from './predicates'

/* ───────────────────── انواع ───────────────────── */

/** یک شیء قابل انتخاب، همان‌قدر که انتخاب‌گر لازم دارد. */
export type Pickable = {
  id: Id
  /** برچسب، برای پیام‌ها */
  label: string
  /** مسیرهای نمونه‌برداری‌شدهٔ شیء */
  path: Vec[][]
  /** آیا سطح است (مسیر بسته) */
  closed?: boolean
  /** اولویت دستی؛ بزرگ‌تر بالاتر */
  priority?: number
}

/** آنچه زیر موس پیدا شد. */
export type Hit = {
  kind: 'point' | 'object'
  id: Id
  /** شیء دوم، اگر دو شیء نزدیک هم بودند (برای تقاطع) */
  other?: Id
  distance: number
  at: Vec
}

/** همسایگی یک نقطه، برای نشان دادن نقطه‌های نامزد. */
export type PointCandidate = { id: Id; label: string; at: Vec; distance: number }

/* ───────────────────── فاصله ───────────────────── */

/** فاصلهٔ نقطه از یک پلی‌لاین (کمینهٔ فاصله از پاره‌هایش). */
export function distToPath(p: Vec, path: Vec[]): number {
  if (path.length === 0) return Infinity
  if (path.length === 1) return dist(p, path[0])
  let best = Infinity
  for (let i = 1; i < path.length; i++) {
    const d = distToSegment(p, path[i - 1], path[i])
    if (d < best) best = d
  }
  return best
}

/** فاصله تا شیء: اگر بسته باشد و داخل باشیم، صفر. */
export function distToPickable(p: Vec, o: Pickable): number {
  let best = Infinity
  for (const path of o.path) {
    if (o.closed && path.length >= 3 && insidePolygon(p, path)) return 0
    const d = distToPath(p, path)
    if (d < best) best = d
  }
  return best
}

/** نزدیک‌ترین نقطهٔ مسیر، برای «چسبیدن». */
export function closestOnPickable(p: Vec, o: Pickable): { at: Vec; distance: number } {
  let best: { at: Vec; distance: number } = { at: p, distance: Infinity }
  for (const path of o.path) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      const d = distToSegment(p, a, b)
      if (d < best.distance) {
        const ab = sub(b, a)
        const l2 = ab.x * ab.x + ab.y * ab.y
        const t = l2 < EPS ? 0 : clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / l2, 0, 1)
        best = { at: { x: a.x + ab.x * t, y: a.y + ab.y * t }, distance: d }
      }
    }
  }
  return best
}

/* ───────────────────── انتخاب ───────────────────── */

/**
 * انتخاب بهترین شیء زیر مکان‌نما.
 *
 * `tol` بر حسب واحد جهان است (بوم آن را از پیکسل تبدیل می‌کند).
 * نقطه‌ها جدا فهرست می‌شوند چون معمولاً با آستانهٔ بزرگ‌تری گرفته
 * می‌شوند (نقطهٔ کوچک با موس سخت‌گیرانه گرفته می‌شود).
 */
export function hitTest(
  world: Vec,
  points: { id: Id; label: string; at: Vec }[],
  objects: Pickable[],
  tol: number,
): Hit | null {
  let bestPoint: Hit | null = null
  for (const p of points) {
    const d = dist(world, p.at)
    if (d <= tol && (!bestPoint || d < bestPoint.distance)) {
      bestPoint = { kind: 'point', id: p.id, distance: d, at: p.at }
    }
  }
  if (bestPoint) return bestPoint

  let bestObj: Hit | null = null
  for (const o of objects) {
    const raw = distToPickable(world, o)
    /* سطح پرکرده‌شده «فاصلهٔ صفر» دارد، ولی نباید خط نزدیک را ببلعد.
       پس داخل‌بودن جریمهٔ کوچکی می‌گیرد: خط و دایره مقدم می‌شوند. */
    const d = raw === 0 && o.closed ? tol * 0.9 : raw
    if (raw > tol) continue
    if (!bestObj || d < bestObj.distance) {
      const near = closestOnPickable(world, o)
      bestObj = { kind: 'object', id: o.id, distance: d, at: near.at }
    }
  }
  return bestObj
}

/**
 * دو نامزد نزدیک، برای ابزار تقاطع که «دو شیء» می‌خواهد و کاربر
 * ممکن است اولی را انتخاب کرده باشد.
 */
export function twoNearest(world: Vec, objects: Pickable[], tol: number): Hit[] {
  const hits: Hit[] = []
  for (const o of objects) {
    const d = distToPickable(world, o)
    if (d <= tol) hits.push({ kind: 'object', id: o.id, distance: d, at: closestOnPickable(world, o).at })
  }
  return hits.sort((a, b) => a.distance - b.distance).slice(0, 2)
}

/**
 * همهٔ نقطه‌های نزدیک، مرتب‌شده.
 * برای نشان دادن فهرست تودرتو (مثل نرم‌افزارهای هندسه وقتی چند نقطه
 * روی هم می‌افتند) استفاده می‌شود.
 */
export function nearbyPoints(world: Vec, points: { id: Id; label: string; at: Vec }[], tol: number): PointCandidate[] {
  return points
    .map((p) => ({ id: p.id, label: p.label, at: p.at, distance: dist(world, p.at) }))
    .filter((p) => p.distance <= tol)
    .sort((a, b) => a.distance - b.distance)
}

/* ───────────────────── کادر انتخاب ───────────────────── */

/** مستطیل محور‌موازی، از دو گوشه. */
export type Box = { minX: number; maxX: number; minY: number; maxY: number }

/** ساخت کادر از دو نقطه، مستقل از ترتیب کلیک. */
export function boxFrom(a: Vec, b: Vec): Box {
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxY: Math.max(a.y, b.y),
  }
}

/** آیا نقطه داخل کادر است؟ */
export function boxContains(box: Box, p: Vec): boolean {
  return p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY
}

/** آیا نقطه‌های شیء کاملاً داخل کادرند؟ (برای انتخاب کامل) */
export function objectInsideBox(box: Box, o: Pickable): boolean {
  const pts = o.path.flat()
  if (pts.length === 0) return false
  return pts.every((p) => boxContains(box, p))
}

/** آیا شیء کادر را لمس می‌کند؟ (برای انتخاب جزئی) */
export function objectTouchesBox(box: Box, o: Pickable): boolean {
  for (const p of o.path.flat()) if (boxContains(box, p)) return true
  /* تقاطع لبهٔ کادر با مسیر */
  const corners = [
    { x: box.minX, y: box.minY },
    { x: box.maxX, y: box.minY },
    { x: box.maxX, y: box.maxY },
    { x: box.minX, y: box.maxY },
  ]
  for (let i = 0; i < 4; i++) {
    const a = corners[i]
    const b = corners[(i + 1) % 4]
    for (const path of o.path) {
      for (let j = 1; j < path.length; j++) {
        if (segmentsTouch(a, b, path[j - 1], path[j])) return true
      }
    }
  }
  return false
}

/** برخورد دو پاره (بدون import از predicates تا حلقه نسازیم). */
function segmentsTouch(a1: Vec, a2: Vec, b1: Vec, b2: Vec): boolean {
  const d = (p: Vec, q: Vec, r: Vec) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const d1 = d(b1, b2, a1)
  const d2 = d(b1, b2, a2)
  const d3 = d(a1, a2, b1)
  const d4 = d(a1, a2, b2)
  return d1 * d2 < 0 && d3 * d4 < 0
}

/** همهٔ نقطه‌ها و اشیای داخل یک کادر. */
export function selectInBox(
  box: Box,
  points: { id: Id; at: Vec }[],
  objects: Pickable[],
  mode: 'inside' | 'touch' = 'inside',
): { points: Id[]; objects: Id[] } {
  const inPts = points.filter((p) => boxContains(box, p.at)).map((p) => p.id)
  const inObjs = objects
    .filter((o) => (mode === 'inside' ? objectInsideBox(box, o) : objectTouchesBox(box, o)))
    .map((o) => o.id)
  return { points: inPts, objects: inObjs }
}

/* ───────────────────── ریزساختار ───────────────────── */

/**
 * نقطهٔ چسبیدن: ترکیب «نزدیک‌ترین نقطهٔ موجود» و «شبکه».
 *
 * قاعده: اگر نقطه‌ای در آستانهٔ کوچک باشد، همان؛ وگرنه اگر مکان‌نما
 * نزدیک شیء باشد، روی شیء؛ وگرنه روی شبکه.
 */
export type SnapResult = {
  at: Vec
  /** چه چیزی باعث چسبیدن شد */
  to: 'point' | 'object' | 'grid' | 'none'
  id?: Id
}

export function snapWorld(
  world: Vec,
  points: { id: Id; at: Vec }[],
  objects: Pickable[],
  opts: { pointTol: number; objectTol: number; gridStep?: number },
): SnapResult {
  let best: { id: Id; at: Vec; d: number } | null = null
  for (const p of points) {
    const d = dist(world, p.at)
    if (d <= opts.pointTol && (!best || d < best.d)) best = { id: p.id, at: p.at, d }
  }
  if (best) return { at: best.at, to: 'point', id: best.id }

  let bestObj: { id: Id; at: Vec; d: number } | null = null
  for (const o of objects) {
    const near = closestOnPickable(world, o)
    if (near.distance <= opts.objectTol && (!bestObj || near.distance < bestObj.d)) {
      bestObj = { id: o.id, at: near.at, d: near.distance }
    }
  }
  if (bestObj) return { at: bestObj.at, to: 'object', id: bestObj.id }

  if (opts.gridStep && opts.gridStep > 0) {
    const g = {
      x: Math.round(world.x / opts.gridStep) * opts.gridStep,
      y: Math.round(world.y / opts.gridStep) * opts.gridStep,
    }
    if (dist(world, g) <= opts.gridStep / 2) return { at: g, to: 'grid' }
  }
  return { at: world, to: 'none' }
}

/** آیا نقطه روی شیء است؟ (برای «نقطهٔ مقید») */
export function isOnObject(p: Vec, o: Pickable, tol = 1e-6): boolean {
  return distToPickable(p, o) <= tol
}

/** طول مسیر، برای نمایش در پنل انتخاب. */
export function pathLength(path: Vec[]): number {
  let s = 0
  for (let i = 1; i < path.length; i++) s += dist(path[i - 1], path[i])
  return s
}

/** وسط یک مسیر بسته، برای «انتخاب با دوبار کلیک». */
export function pathCenter(path: Vec[]): Vec {
  if (path.length === 0) return { x: 0, y: 0 }
  const s = path.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 })
  return { x: s.x / path.length, y: s.y / path.length }
}

/** بردار یکهٔ مسیر در نقطه، برای «درگ نقطهٔ روی شیء». */
export function tangentOfPath(path: Vec[], near: Vec): Vec {
  let bestIdx = 1
  let bestD = Infinity
  for (let i = 1; i < path.length; i++) {
    const d = distToSegment(near, path[i - 1], path[i])
    if (d < bestD) {
      bestD = d
      bestIdx = i
    }
  }
  const d = sub(path[Math.min(path.length - 1, bestIdx)], path[Math.max(0, bestIdx - 1)])
  const l = len(d)
  return l < EPS ? { x: 1, y: 0 } : { x: d.x / l, y: d.y / l }
}

/** آیا دو انتخاب یکی‌اند؟ (برای جلوگیری از رندر دوباره) */
export function sameSelection(a: Id[], b: Id[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((x) => s.has(x))
}

/** افزودن یا برداشتن یک شناسه از فهرست انتخاب. */
export function toggleIn(selection: Id[], id: Id): Id[] {
  return selection.includes(id) ? selection.filter((x) => x !== id) : [...selection, id]
}

/**
 * آیا این نقطه روی پاره است و می‌توان «درگ روی خط» کرد؟
 * برای ابزار «نقطهٔ مقید» هنگام کشیدن استفاده می‌شود.
 */
export function onSegmentTol(p: Vec, a: Vec, b: Vec, tol: number): boolean {
  return onSegment(p, a, b, tol)
}

/**
 * ─────────────────── بردار دوبعدی ───────────────────
 * پایهٔ همهٔ محاسبه‌های هندسی. هیچ وابستگی به رابط کاربری ندارد.
 */

export type Vec = { x: number; y: number }

export const v = (x: number, y: number): Vec => ({ x, y })
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
export const mul = (a: Vec, s: number): Vec => ({ x: a.x * s, y: a.y * s })
export const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const len = (a: Vec): number => Math.hypot(a.x, a.y)
export const dist = (a: Vec, b: Vec): number => len(sub(a, b))
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y
export const cross = (a: Vec, b: Vec): number => a.x * b.y - a.y * b.x
export const norm = (a: Vec): Vec => {
  const l = len(a) || 1
  return { x: a.x / l, y: a.y / l }
}
export const perp = (a: Vec): Vec => ({ x: -a.y, y: a.x })
export const deg = (r: number): number => (r * 180) / Math.PI
export const rad = (d: number): number => (d * Math.PI) / 180

/** چرخش نقطه حول مرکز، بر حسب درجه. جهت مثبت پادساعتگرد است. */
export function rotate(p: Vec, angle: number, o: Vec = v(0, 0)): Vec {
  const t = rad(angle)
  const c = Math.cos(t)
  const s = Math.sin(t)
  const dx = p.x - o.x
  const dy = p.y - o.y
  return { x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c }
}

/** هم‌گویی نقطه روی خط: تصویر عمود. */
export function footOfPerp(p: Vec, a: Vec, b: Vec): Vec {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < 1e-12) return { ...p }
  const t = dot(sub(p, a), ab) / l2
  return add(a, mul(ab, t))
}

/** تقاطع دو خط نامتناهی. موازی → null. */
export function lineIntersect(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Vec | null {
  const d1 = sub(a2, a1)
  const d2 = sub(b2, b1)
  const den = cross(d1, d2)
  if (Math.abs(den) < 1e-12) return null
  const t = cross(sub(b1, a1), d2) / den
  return add(a1, mul(d1, t))
}

/** تقاطع خط و دایره؛ صفر، یک یا دو جواب. */
export function lineCircle(a: Vec, b: Vec, c: Vec, r: number): Vec[] {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < 1e-12) return []
  const t = dot(sub(c, a), ab) / l2
  const foot = add(a, mul(ab, t))
  const d = dist(c, foot)
  if (d > r + 1e-9) return []
  const half = Math.sqrt(Math.max(0, r * r - d * d))
  const u = norm(ab)
  if (half < 1e-9) return [foot]
  return [add(foot, mul(u, half)), sub(foot, mul(u, half))]
}

/** تقاطع دو دایره. */
export function circleCircle(c1: Vec, r1: number, c2: Vec, r2: number): Vec[] {
  const d = dist(c1, c2)
  if (d < 1e-9 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return []
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
  const h2 = r1 * r1 - a * a
  const h = Math.sqrt(Math.max(0, h2))
  const base = add(c1, mul(norm(sub(c2, c1)), a))
  const per = mul(perp(norm(sub(c2, c1))), h)
  return h < 1e-9 ? [base] : [add(base, per), sub(base, per)]
}

/** مرکز دایرهٔ محیطی مثلث. */
export function circumcenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-12) return null
  const ax = a.x * a.x + a.y * a.y
  const bx = b.x * b.x + b.y * b.y
  const cx = c.x * c.x + c.y * c.y
  return {
    x: (ax * (b.y - c.y) + bx * (c.y - a.y) + cx * (a.y - b.y)) / d,
    y: (ax * (c.x - b.x) + bx * (a.x - c.x) + cx * (b.x - a.x)) / d,
  }
}

/** مرکز دایرهٔ محاطی مثلث. */
export function incenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = la + lb + lc
  if (s < 1e-12) return null
  return { x: (la * a.x + lb * b.x + lc * c.x) / s, y: (la * a.y + lb * b.y + lc * c.y) / s }
}

/** زاویهٔ ABC بر حسب درجه (بین ۰ و ۱۸۰). */
export function angleAt(a: Vec, b: Vec, c: Vec): number {
  const u = sub(a, b)
  const w = sub(c, b)
  const l = len(u) * len(w)
  if (l < 1e-12) return 0
  return deg(Math.acos(Math.max(-1, Math.min(1, dot(u, w) / l))))
}

/** مساحت چندضلعی (شولیس). */
export function polygonArea(pts: Vec[]): number {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    s += a.x * b.y - b.x * a.y
  }
  return Math.abs(s) / 2
}

/** فاصلهٔ نقطه از خط نامتناهی AB. */
export function distToLine(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l = len(ab)
  if (l < 1e-12) return dist(p, a)
  return Math.abs(cross(ab, sub(p, a))) / l
}

/** نقطهٔ روی یک چندضلعی/مسیر با پارامتر ۰ تا ۱ (برای کشیدن روی خط). */
export function lerp(a: Vec, b: Vec, t: number): Vec {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

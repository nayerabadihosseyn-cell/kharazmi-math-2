/**
 * ─────────────────── چالش‌های ساخت ───────────────────
 * «بساز که…» — تمرین‌هایی که با شکلِ ساخته‌شده سنجیده می‌شوند، نه با
 * گزینه‌های چندگزینه‌ای.
 *
 * چرا این مهم است؟
 *   آزمون چندگزینه‌ای می‌تواند با حدس گذاشته شود. آزمون «بساز» فقط با
 *   فهمیدن ساخته می‌شود. هر سنجه اینجا روی *خروجی هندسی* کار می‌کند،
 *   پس کاربر آزادی کامل در روش ساخت دارد — همان‌قدر که در جئوجبرا.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mid, sub } from './vec'
import type { Scene } from './scene'
import { evaluateScene } from './scene'
import { EPS, angleBetweenVectors, collinear, insideCircle } from './predicates'
import { circumcenter } from './predicates'

/* ───────────────────── انواع ───────────────────── */

/**
 * یک سنجه: تابعی که صحنه را می‌گیرد و می‌گوید برقرار است یا نه.
 * `hint` وقتی نشان داده می‌شود که برقرار نباشد.
 */
export type Check = {
  title: string
  hint: string
  test: (ctx: ChallengeContext) => boolean
}

/** زمینهٔ ارزیابی: نقطه‌ها و مسیرهای صحنه. */
export type ChallengeContext = {
  scene: Scene
  points: Vec[]
  segments: { a: Vec; b: Vec }[]
  circles: { c: Vec; r: number }[]
  lines: { a: Vec; b: Vec }[]
}

export type Challenge = {
  id: string
  title: string
  brief: string
  /** گام‌های پیشنهادی، اگر کاربر گیر کرد */
  tips: string[]
  checks: Check[]
  /** شکل آغازین، اگر لازم است */
  seed?: string[]
}

/* ───────────────────── ساخت زمینه ───────────────────── */

/** استخراج دادهٔ هندسی از صحنه، برای سنجش. */
export function contextOf(scene: Scene): ChallengeContext {
  const ev = evaluateScene(scene)
  const points = Object.entries(ev.points)
    .filter(([, p]) => !p.missing)
    .map(([, p]) => p.at)
  const segments: { a: Vec; b: Vec }[] = []
  const circles: { c: Vec; r: number }[] = []
  const lines: { a: Vec; b: Vec }[] = []
  for (const o of ev.objects) {
    const path = o.path[0]
    if (!path || path.length < 2) continue
    if (o.spec.kind === 'segment') segments.push({ a: path[0], b: path[path.length - 1] })
    else if (
      o.spec.kind === 'line' ||
      o.spec.kind === 'ray' ||
      o.spec.kind === 'perpendicular' ||
      o.spec.kind === 'parallel'
    ) {
      lines.push({ a: path[0], b: path[path.length - 1] })
    } else if (o.spec.kind === 'circle' || o.spec.kind === 'circleTriple') {
      const c = centroidOf(path)
      const r = dist(c, path[0])
      circles.push({ c, r: o.raw ?? r })
    }
  }
  return { scene, points, segments, circles, lines }
}

function centroidOf(path: Vec[]): Vec {
  const s = path.reduce((acc, p) => add(acc, p), { x: 0, y: 0 })
  return { x: s.x / path.length, y: s.y / path.length }
}

/* ───────────────────── سنجه‌های آماده ───────────────────── */

/**
 * آیا نقطه‌ای روی خط a-b وجود دارد که از هر دو سر به یک فاصله باشد؟
 * (یعنی وسط ساخته شده، هر طور که ساخته شده باشد.)
 */
export function hasMidpoint(ctx: ChallengeContext, a: Vec, b: Vec, tol = 1e-3): boolean {
  const m = mid(a, b)
  return ctx.points.some((p) => dist(p, m) <= tol)
}

/** آیا نقطه‌ای هست که از سه نقطه هم‌فاصله باشد؟ (مرکز دایرهٔ محیطی) */
export function hasEquidistantPoint(ctx: ChallengeContext, a: Vec, b: Vec, c: Vec, tol = 1e-3): boolean {
  return ctx.points.some((p) => {
    const d1 = dist(p, a)
    return Math.abs(d1 - dist(p, b)) <= tol && Math.abs(d1 - dist(p, c)) <= tol && d1 > tol
  })
}

/** آیا نقطه روی دایره است؟ */
export function hasPointOnCircle(ctx: ChallengeContext, center: Vec, r: number, tol = 1e-3): boolean {
  return ctx.points.some((p) => Math.abs(dist(p, center) - r) <= tol)
}

/** آیا خط عمودی بر AB وجود دارد؟ */
export function hasPerpendicular(ctx: ChallengeContext, a: Vec, b: Vec, tol = 0.02): boolean {
  const ab = sub(b, a)
  return [...ctx.lines, ...ctx.segments].some((l) => {
    const d = sub(l.b, l.a)
    const cos = Math.abs(dot(ab, d)) / Math.max(EPS, len(ab) * len(d))
    return cos <= tol
  })
}

/** آیا خط موازی AB وجود دارد؟ */
export function hasParallel(ctx: ChallengeContext, a: Vec, b: Vec, tol = 0.02): boolean {
  const ab = sub(b, a)
  return [...ctx.lines, ...ctx.segments].some((l) => {
    const d = sub(l.b, l.a)
    const sin = Math.abs(cross(ab, d)) / Math.max(EPS, len(ab) * len(d))
    return sin <= tol
  })
}

/** آیا دایره‌ای هست که از سه نقطه بگذرد؟ */
export function hasCircleThrough(ctx: ChallengeContext, pts: Vec[], tol = 0.02): boolean {
  return ctx.circles.some((c) => pts.every((p) => Math.abs(dist(c.c, p) - c.r) <= Math.max(tol, c.r * 0.01)))
}

/** آیا دایره‌ای هست که بر سه ضلع مماس باشد؟ */
export function hasIncircle(ctx: ChallengeContext, a: Vec, b: Vec, c: Vec, tol = 0.03): boolean {
  return ctx.circles.some((cir) => {
    const d1 = lineDist(cir.c, a, b)
    const d2 = lineDist(cir.c, b, c)
    const d3 = lineDist(cir.c, c, a)
    return Math.abs(d1 - cir.r) <= tol && Math.abs(d2 - cir.r) <= tol && Math.abs(d3 - cir.r) <= tol
  })
}

function lineDist(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l = len(ab)
  return l < EPS ? dist(p, a) : Math.abs(cross(ab, sub(p, a))) / l
}

/** آیا نقطه‌ای هست که زاویهٔ ABC را نیم می‌کند (روی نیمساز)؟ */
export function hasBisectorPoint(ctx: ChallengeContext, a: Vec, b: Vec, c: Vec, tol = 1e-2): boolean {
  const u = sub(a, b)
  const w = sub(c, b)
  if (len(u) < EPS || len(w) < EPS) return false
  const inside = add(b, { x: u.x / len(u) + w.x / len(w), y: u.y / len(u) + w.y / len(w) })
  return ctx.points.some((p) => {
    if (dist(p, b) < 1e-6) return false
    return lineDist(p, b, inside) < tol * Math.max(1, dist(p, b))
  })
}

/**
 * آیا نقطه‌ای با نسبت ۲:۱ بین مرکز جرم و دو مرکز دیگر هست؟
 * (برای چالش «خط اویلر»)
 */
export function hasEulerPoints(ctx: ChallengeContext, a: Vec, b: Vec, c: Vec, tol = 5e-3): boolean {
  const o = circumcenter(a, b, c)
  if (!o) return false
  const g = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }
  return ctx.points.some((p) => dist(p, o) <= tol && ctx.points.some((q) => dist(q, g) <= tol))
}

/* ───────────────────── چالش‌ها ───────────────────── */

/**
 * فهرست چالش‌ها.
 *
 * هر چالش یک شکل آغازین دارد (`seed`) که کاربر روی آن کار می‌کند، و
 * چند سنجه که همه باید برقرار شوند. تعداد سنجه‌ها عمداً کم است تا
 * «موفقیت» روشن باشد.
 */
export const CHALLENGES: Challenge[] = [
  {
    id: 'midpoint',
    title: 'وسط پاره',
    brief: 'وسط پارهٔ AB را بساز — با ابزار وسط، یا با دو دایره و خط واصل.',
    tips: [
      'ابزار «وسط» را انتخاب کن و روی A و B کلیک کن.',
      'یا از A و B دو کمان هم‌شعاع بزن و نقطه‌های تقاطعشان را وصل کن.',
    ],
    seed: ['A = (-3, -1)', 'B = (3, 1)', 's = Segment(A, B)'],
    checks: [
      {
        title: 'وسط AB ساخته شود',
        hint: 'هیچ نقطه‌ای دقیقاً روی وسط AB نیست.',
        test: (ctx) => {
          const a = ctx.points[0]
          const b = ctx.points[1]
          return Boolean(a && b && hasMidpoint(ctx, a, b))
        },
      },
    ],
  },
  {
    id: 'perpendicular',
    title: 'عمود از نقطه',
    brief: 'خطی بساز که از نقطهٔ P بگذرد و بر خط d عمود باشد.',
    tips: ['ابزار «عمود» اول نقطه و بعد خط را می‌گیرد.', 'یا با پرگار: دو کمان روی خط از P، سپس عمودمنصف.'],
    seed: ['P = (0, 2)', 'd = Line((-3, 0), (3, 0))'],
    checks: [
      {
        title: 'خط عمود بر d از P',
        hint: 'خطی ساخته نشده که بر d عمود باشد و از P بگذرد.',
        test: (ctx) => {
          const p = ctx.points[0]
          const line = ctx.lines[0]
          if (!p || !line) return false
          if (!hasPerpendicular(ctx, line.a, line.b)) return false
          return [...ctx.lines, ...ctx.segments].some((l) => {
            const ab = sub(l.b, l.a)
            const ap = sub(p, l.a)
            const l2 = dot(ab, ab)
            if (l2 < EPS) return false
            const t = dot(ap, ab) / l2
            return dist(add(l.a, { x: ab.x * t, y: ab.y * t }), p) < 5e-3
          })
        },
      },
    ],
  },
  {
    id: 'circumcircle',
    title: 'دایرهٔ محیطی',
    brief: 'دایره‌ای بساز که از هر سه رأس مثلث بگذرد.',
    tips: ['ابزار «دایرهٔ محیطی» هر سه رأس را می‌گیرد.', 'یا دو عمودمنصف را رسم کن؛ تقاطعشان مرکز است.'],
    seed: ['A = (-3, -2)', 'B = (3, -2)', 'C = (0, 2.5)', 'g = Polygon(A, B, C)'],
    checks: [
      {
        title: 'دایره‌ای از هر سه رأس بگذرد',
        hint: 'دایره‌ای که از هر سه رأس بگذرد ساخته نشده.',
        test: (ctx) => {
          const [a, b, c] = ctx.points
          if (!a || !b || !c) return false
          return hasCircleThrough(ctx, [a, b, c])
        },
      },
    ],
  },
  {
    id: 'incircle',
    title: 'دایرهٔ محاطی',
    brief: 'دایره‌ای بساز که بر هر سه ضلع مثلث مماس باشد.',
    tips: ['ابزار «دایرهٔ محاطی» را بزن و سه رأس را انتخاب کن.', 'یا نیمساز دو زاویه را رسم کن.'],
    seed: ['A = (-3, -2)', 'B = (3, -2)', 'C = (0, 3)', 'g = Polygon(A, B, C)'],
    checks: [
      {
        title: 'دایره بر سه ضلع مماس باشد',
        hint: 'دایره‌ای مماس بر هر سه ضلع پیدا نشد.',
        test: (ctx) => {
          const [a, b, c] = ctx.points
          if (!a || !b || !c) return false
          return hasIncircle(ctx, a, b, c)
        },
      },
    ],
  },
  {
    id: 'bisector',
    title: 'نیمساز زاویه',
    brief: 'خطی بساز که زاویهٔ A را دو نیم کند.',
    tips: ['ابزار «نیمساز» سه نقطه می‌گیرد: بازو، رأس، بازو.', 'یا از دو بازو کمان مساوی بزن و بعد دو کمان دیگر.'],
    seed: ['A = (0, 0)', 'B = (4, 0)', 'C = (2, 3)'],
    checks: [
      {
        title: 'نقطه‌ای روی نیمساز زاویهٔ A',
        hint: 'نقطه‌ای که روی نیمساز زاویهٔ A باشد ساخته نشده.',
        test: (ctx) => {
          const [a, b, c] = ctx.points
          if (!a || !b || !c) return false
          return hasBisectorPoint(ctx, b, a, c)
        },
      },
    ],
  },
  {
    id: 'parallel',
    title: 'خط موازی',
    brief: 'از نقطهٔ P خطی موازی با خط d بساز.',
    tips: ['ابزار «موازی» نقطه و خط را می‌گیرد.', 'یا با دو عمود: یکی از P بر d، بعد عمود دوم.'],
    seed: ['P = (0, 3)', 'd = Line((-4, -1), (4, -1))'],
    checks: [
      {
        title: 'خط موازی با d از P',
        hint: 'خط موازی با d که از P بگذرد ساخته نشده.',
        test: (ctx) => {
          const p = ctx.points[0]
          const line = ctx.lines[0]
          if (!p || !line) return false
          if (!hasParallel(ctx, line.a, line.b)) return false
          return [...ctx.lines, ...ctx.segments].some((l) => lineDist(p, l.a, l.b) < 5e-3)
        },
      },
    ],
  },
  {
    id: 'equilateral',
    title: 'مثلث متساوی‌الاضلاع',
    brief: 'روی پارهٔ AB یک مثلث متساوی‌الاضلاع بساز.',
    tips: ['از A و B کمان‌هایی به شعاع AB بزن؛ تقاطعشان رأس سوم است.'],
    seed: ['A = (-2, -2)', 'B = (2, -2)', 's = Segment(A, B)'],
    checks: [
      {
        title: 'رأس سوم با دو ضلع برابر AB',
        hint: 'نقطه‌ای که از A و B به اندازهٔ AB فاصله داشته باشد ساخته نشده.',
        test: (ctx) => {
          const a = ctx.points[0]
          const b = ctx.points[1]
          if (!a || !b) return false
          const side = dist(a, b)
          return ctx.points.some((p) => Math.abs(dist(p, a) - side) < 0.02 && Math.abs(dist(p, b) - side) < 0.02)
        },
      },
    ],
  },
  {
    id: 'thales',
    title: 'زاویهٔ قائمه با تالس',
    brief: 'نقطه‌ای روی دایره بساز که زاویهٔ آن با دو سر قطر، ۹۰ درجه شود.',
    tips: ['هر نقطه روی دایره به جز دو سر قطر، این ویژگی را دارد.'],
    seed: ['O = (0, 0)', 'A = (-3, 0)', 'B = (3, 0)', 'c = Circle(O, A)'],
    checks: [
      {
        title: 'نقطه‌ای روی دایره که زاویهٔ آن ۹۰° شود',
        hint: 'نقطه‌ای روی دایره بساز و اندازهٔ زاویه‌اش را بسنج.',
        test: (ctx) => {
          const [, a, b] = ctx.points
          const circle = ctx.circles[0]
          if (!a || !b || !circle) return false
          return ctx.points.some((p) => {
            if (dist(p, a) < 1e-3 || dist(p, b) < 1e-3) return false
            if (Math.abs(dist(p, circle.c) - circle.r) > 0.02) return false
            const ang = angleBetweenVectors(sub(a, p), sub(b, p))
            return Math.abs(ang - 90) < 0.5
          })
        },
      },
    ],
  },
]

/* ───────────────────── ارزیابی ───────────────────── */

/** نتیجهٔ یک چالش. */
export type ChallengeResult = {
  id: string
  title: string
  passed: boolean
  checks: { title: string; ok: boolean; hint: string }[]
  /** درصد پیشرفت */
  progress: number
}

/** ارزیابی یک چالش روی صحنه. */
export function evaluateChallenge(challenge: Challenge, scene: Scene): ChallengeResult {
  const ctx = contextOf(scene)
  const checks = challenge.checks.map((c) => {
    let ok = false
    try {
      ok = c.test(ctx)
    } catch {
      ok = false
    }
    return { title: c.title, ok, hint: c.hint }
  })
  const passed = checks.length > 0 && checks.every((c) => c.ok)
  return {
    id: challenge.id,
    title: challenge.title,
    passed,
    checks,
    progress: checks.length === 0 ? 0 : Math.round((checks.filter((c) => c.ok).length / checks.length) * 100),
  }
}

/** ارزیابی همهٔ چالش‌ها، برای صفحهٔ پیشرفت. */
export function evaluateAll(scene: Scene): ChallengeResult[] {
  return CHALLENGES.map((c) => evaluateChallenge(c, scene))
}

/** چالش با شناسه. */
export function challengeById(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id)
}

/** متن راهنما برای چالشی که هنوز رد نشده. */
export function nextHint(result: ChallengeResult): string {
  const failing = result.checks.find((c) => !c.ok)
  return failing ? failing.hint : 'همهٔ شرط‌ها برقرارند.'
}

/** آیا نقطه‌ای داخل دایره است؟ (کمکی برای سنجه‌ها) */
export function pointInside(ctx: ChallengeContext, p: Vec, c: Vec, r: number): boolean {
  void ctx
  return insideCircle(p, c, r)
}

/** آیا سه نقطه هم‌خط‌اند؟ (کمکی) */
export function areCollinear(a: Vec, b: Vec, c: Vec): boolean {
  return collinear(a, b, c)
}

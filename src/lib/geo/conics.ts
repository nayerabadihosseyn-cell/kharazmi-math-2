/**
 * ─────────────────── مقاطع مخروطی، تحلیلی ───────────────────
 * هر مخروطی با معادلهٔ درجه دوم کلی
 *
 *     Ax² + Bxy + Cy² + Dx + Ey + F = 0
 *
 * نمایش داده می‌شود. این نمایش «همه‌چیز را می‌گیرد»: دایره، بیضی،
 * سهمی، هذلولی و حالت‌های تباهیده. از آن می‌توان نوع، مرکز، کانون،
 * خط هادی، مماس و قطب را بیرون کشید.
 *
 * چرا اینجا و نه در `scene.ts`؟
 *   `scene.ts` شیء هندسی را *می‌سازد*؛ این فایل مخروطی را *می‌فهمد*.
 *   جداکردنشان اجازه می‌دهد ابزار «تشخیص نوع مخروطی از پنج نقطه» و
 *   لایهٔ اندازه‌گیری بدون دست‌زدن به موتور رسم کار کنند.
 * ────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, len, mul, norm, sub } from './vec'
import { EPS, EPS_LOOSE, nearlyEqual, pointAt } from './predicates'

/**
 * مخروطی در فرم کلی.
 *
 * مقیاس ضرایب آزاد است (تنها نسبتشان معنا دارد)، اما برای پایداری
 * عددی همیشه نرمال می‌کنیم: max(|A|,|B|,|C|,|D|,|E|,|F|) = 1.
 */
export type Conic = { A: number; B: number; C: number; D: number; E: number; F: number }

/** نرمال‌کردن ضرایب مخروطی. */
export function normalizeConic(k: Conic): Conic {
  const m = Math.max(Math.abs(k.A), Math.abs(k.B), Math.abs(k.C), Math.abs(k.D), Math.abs(k.E), Math.abs(k.F))
  if (m < EPS) return { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  return { A: k.A / m, B: k.B / m, C: k.C / m, D: k.D / m, E: k.E / m, F: k.F / m }
}

/** مقدار فرم در نقطه. صفر یعنی نقطه روی مخروطی. */
export function conicAt(k: Conic, p: Vec): number {
  return k.A * p.x * p.x + k.B * p.x * p.y + k.C * p.y * p.y + k.D * p.x + k.E * p.y + k.F
}

/** گرادیان فرم در نقطه (بردار عمود بر منحنی). */
export function conicGradient(k: Conic, p: Vec): Vec {
  return {
    x: 2 * k.A * p.x + k.B * p.y + k.D,
    y: k.B * p.x + 2 * k.C * p.y + k.E,
  }
}

/** دترمینان ماتریس درجه دوم؛ تعیین‌کنندهٔ نوع مخروطی. */
export function conicDiscriminant(k: Conic): number {
  return k.B * k.B - 4 * k.A * k.C
}

/** دترمینان کامل ماتریس ۳×۳ مخروطی (برای تشخیص تباهیدگی). */
export function conicDet(k: Conic): number {
  const { A, B, C, D, E, F } = k
  return A * (C * F - (E * E) / 4) - (B / 2) * ((B / 2) * F - (E / 4) * D) + (D / 2) * ((B / 4) * E - (C / 2) * D)
}

/* ───────────────────── نوع ───────────────────── */

/**
 * نوع مخروطی.
 *
 * «تباهیده» یعنی مجموعهٔ نقاط به نقطه/خط/دو خط تنزل کرده؛ مثلاً
 * x² + y² = 0 فقط یک نقطه است و x² − y² = 0 دو خط متقاطع.
 */
export type ConicKind = 'circle' | 'ellipse' | 'parabola' | 'hyperbola' | 'degenerate' | 'empty'

export type ConicInfo = {
  kind: ConicKind
  /** توضیح فارسی برای پنل */
  title: string
  center: Vec | null
  /** نیم‌محورها */
  a: number
  b: number
  /** کانون‌ها و راستواصل‌ها */
  foci: Vec[]
  directrices: { a: number; b: number; c: number }[]
  /** خروج از مرکز */
  eccentricity: number
  /** محور بزرگ، شیب آن */
  axisAngle: number
}

/** نام فارسی نوع مخروطی. */
export function conicTitle(kind: ConicKind): string {
  switch (kind) {
    case 'circle':
      return 'دایره'
    case 'ellipse':
      return 'بیضی'
    case 'parabola':
      return 'سهمی'
    case 'hyperbola':
      return 'هذلولی'
    case 'degenerate':
      return 'تباهیده'
    case 'empty':
      return 'بی‌مجموعه'
  }
}

/**
 * تحلیل کامل مخروطی.
 *
 * مسیر کار: اول دوران برای حذف جملهٔ xy، بعد انتقال برای حذف جمله‌های
 * خطی، بعد خواندن نیم‌محورها از فرم استاندارد. این همان ترتیبی است
 * که در کتاب درسی هم انجام می‌شود و خطاهای عددی‌اش کمتر است.
 */
export function analyzeConic(raw: Conic): ConicInfo {
  const k = normalizeConic(raw)
  const { A, B, C, D, E, F } = k
  const disc = conicDiscriminant(k)

  /* ── ۱) مرکز: حل ∇f = 0 ── */
  let center: Vec | null = null
  const det = 4 * A * C - B * B
  if (Math.abs(det) > EPS) {
    center = {
      x: (B * E - 2 * C * D) / det,
      y: (B * D - 2 * A * E) / det,
    }
  }

  /* ── ۲) زاویهٔ دوران ── */
  const theta = Math.abs(B) < EPS ? (A <= C ? 0 : Math.PI / 2) : 0.5 * Math.atan2(B, A - C)

  /* ── ۳) ضرایب بعد از انتقال به مرکز ── */
  let A2 = A
  let C2 = C
  let F2 = F
  if (center) {
    F2 = conicAt(k, center)
    A2 = A
    C2 = C
  }

  const degenerate = Math.abs(conicDet(k)) < EPS_LOOSE * 10
  if (disc < -EPS) {
    /* بیضی‌گون */
    if (degenerate) {
      return {
        kind: 'degenerate',
        title: 'تباهیده (نقطه یا تهی)',
        center,
        a: 0,
        b: 0,
        foci: [],
        directrices: [],
        eccentricity: 0,
        axisAngle: theta,
      }
    }
    const rx2 = -F2 / A2
    const ry2 = -F2 / C2
    if (!Number.isFinite(rx2) || !Number.isFinite(ry2) || rx2 <= 0 || ry2 <= 0) {
      return {
        kind: 'empty',
        title: 'بی‌مجموعه در صفحهٔ حقیقی',
        center,
        a: 0,
        b: 0,
        foci: [],
        directrices: [],
        eccentricity: 0,
        axisAngle: theta,
      }
    }
    const a = Math.sqrt(Math.max(rx2, ry2))
    const b = Math.sqrt(Math.min(rx2, ry2))
    const c = Math.sqrt(Math.max(0, a * a - b * b))
    const e = a < EPS ? 0 : c / a
    const circle = nearlyEqual(a, b, 1e-6)
    const axis = Math.abs(theta) < 1e-9 ? 0 : theta
    const dir = { x: Math.cos(axis), y: Math.sin(axis) }
    const ctr = center ?? { x: 0, y: 0 }
    const foci = circle ? [] : [add(ctr, mul(dir, c)), add(ctr, mul(dir, -c))]
    const directrices = circle
      ? []
      : [
          lineFromPointNormal(add(ctr, mul(dir, a / Math.max(e, EPS))), dir),
          lineFromPointNormal(add(ctr, mul(dir, -a / Math.max(e, EPS))), dir),
        ]
    return {
      kind: circle ? 'circle' : 'ellipse',
      title: circle ? 'دایره' : 'بیضی',
      center,
      a,
      b,
      foci,
      directrices,
      eccentricity: e,
      axisAngle: theta,
    }
  }

  if (disc > EPS) {
    /* هذلولی‌گون */
    if (degenerate) {
      return {
        kind: 'degenerate',
        title: 'تباهیده (دو خط متقاطع)',
        center,
        a: 0,
        b: 0,
        foci: [],
        directrices: [],
        eccentricity: 0,
        axisAngle: theta,
      }
    }
    const r1 = -F2 / A2
    const r2 = -F2 / C2
    const a = Math.sqrt(Math.abs(r1))
    const b = Math.sqrt(Math.abs(r2))
    const c = Math.sqrt(a * a + b * b)
    const e = a < EPS ? NaN : c / a
    const ctr = center ?? { x: 0, y: 0 }
    const dir = { x: Math.cos(theta), y: Math.sin(theta) }
    return {
      kind: 'hyperbola',
      title: 'هذلولی',
      center,
      a,
      b,
      foci: [add(ctr, mul(dir, c)), add(ctr, mul(dir, -c))],
      directrices: [
        lineFromPointNormal(add(ctr, mul(dir, a / Math.max(e, EPS))), dir),
        lineFromPointNormal(add(ctr, mul(dir, -a / Math.max(e, EPS))), dir),
      ],
      eccentricity: e,
      axisAngle: theta,
    }
  }

  /* ── سهمی (disc ≈ 0) ── */
  if (degenerate) {
    return {
      kind: 'degenerate',
      title: 'تباهیده (خط یا دو خط موازی)',
      center: null,
      a: 0,
      b: 0,
      foci: [],
      directrices: [],
      eccentricity: 1,
      axisAngle: theta,
    }
  }
  const p = parabolaParameter(k)
  const vertex = parabolaVertex(k)
  const ctr = vertex ?? { x: 0, y: 0 }
  const dir = { x: Math.cos(theta), y: Math.sin(theta) }
  return {
    kind: 'parabola',
    title: 'سهمی',
    center: vertex,
    a: p,
    b: p,
    foci: [add(ctr, mul(dir, p))],
    directrices: [lineFromPointNormal(add(ctr, mul(dir, -p)), dir)],
    eccentricity: 1,
    axisAngle: theta,
  }
}

/** خط از نقطه و بردار نرمال. */
function lineFromPointNormal(p: Vec, n: Vec): { a: number; b: number; c: number } {
  const l = len(n) || 1
  const a = n.x / l
  const b = n.y / l
  return { a, b, c: -(a * p.x + b * p.y) }
}

/**
 * رأس سهمی.
 *
 * در دستگاه دوران‌یافته، سهمی به شکل Y² = 2pX درمی‌آید؛ رأس جایی است
 * که گرادیان موازی محور سهمی باشد. اینجا با حل دستگاه خطی پیدا
 * می‌شود، نه با فرمول حفظی.
 */
export function parabolaVertex(k: Conic): Vec | null {
  const info = conicLinearSolve(k)
  return info
}

/**
 * حل دستگاه خطی حاصل از «گرادیان موازی محور».
 * برای سهمی جهت محور را از بخش درجهٔ دوم می‌گیریم.
 */
function conicLinearSolve(k: Conic): Vec | null {
  const { B } = k
  /* جهت محور سهمی: بردار ویژهٔ صفر ماتریس درجهٔ دوم */
  let dir: Vec
  if (Math.abs(B) > EPS) {
    dir = norm({ x: B, y: 2 * k.A })
  } else if (Math.abs(k.A) < EPS) {
    dir = { x: 0, y: 1 }
  } else {
    dir = { x: 1, y: 0 }
  }
  /* رأس: نقطه‌ای که گرادیان موازی dir باشد */
  const g = { x: dir.y, y: -dir.x }
  const m1 = { x: 2 * k.A, y: k.B }
  const m2 = { x: k.B, y: 2 * k.C }
  const b1 = -k.D
  const b2 = -k.E
  const det = m1.x * m2.y - m2.x * m1.y
  void g
  if (Math.abs(det) > EPS) {
    /* این حالت سهمی نیست؛ مرکز را برمی‌گردانیم */
    return { x: (b1 * m2.y - b2 * m1.y) / det, y: (m1.x * b2 - m2.x * b1) / det }
  }
  /* سهمی: یک درجه آزادی؛ مؤلفهٔ موازی dir را صفر می‌گذاریم */
  const t = -(k.D * dir.x + k.E * dir.y) / 2 / (k.A * dir.x * dir.x + k.B * dir.x * dir.y + k.C * dir.y * dir.y || 1)
  const base = norm({ x: -dir.y, y: dir.x })
  const s =
    -(k.D * base.x + k.E * base.y) / 2 / (k.A * base.x * base.x + k.B * base.x * base.y + k.C * base.y * base.y || 1)
  return { x: base.x * s + dir.x * t, y: base.y * s + dir.y * t }
}

/** فاصلهٔ رأس تا کانون سهمی. */
export function parabolaParameter(k: Conic): number {
  const v = parabolaVertex(k)
  if (!v) return NaN
  const val = conicAt(k, v)
  const q = k.A * v.x * v.x + k.B * v.x * v.y + k.C * v.y * v.y
  void val
  void q
  const denom = Math.hypot(k.A, k.B, k.C) || 1
  return Math.abs(k.F - conicAt({ ...k, A: 0, B: 0, C: 0 }, v)) / 2 / denom
}

/* ───────────────────── ساخت ───────────────────── */

/** دایره به شکل مخروطی. */
export function circleConic(c: Vec, r: number): Conic {
  return normalizeConic({ A: 1, B: 0, C: 1, D: -2 * c.x, E: -2 * c.y, F: c.x * c.x + c.y * c.y - r * r })
}

/** بیضی محورموازی با مرکز و نیم‌محورها. */
export function ellipseConic(c: Vec, a: number, b: number, theta = 0): Conic {
  const ca = Math.cos(theta)
  const sa = Math.sin(theta)
  /* دوران معکوس: محورها را به دستگاه استاندارد می‌بریم */
  void ca
  void sa
  const A = (ca * ca) / (a * a) + (sa * sa) / (b * b)
  const C = (sa * sa) / (a * a) + (ca * ca) / (b * b)
  const B = 2 * ca * sa * (1 / (a * a) - 1 / (b * b))
  const D = -2 * A * c.x - B * c.y
  const E = -B * c.x - 2 * C * c.y
  const F = A * c.x * c.x + B * c.x * c.y + C * c.y * c.y - 1
  return normalizeConic({ A, B, C, D, E, F })
}

/**
 * سهمی با کانون و خط هادی.
 *
 * آرگومان سوم **جهت** خط هادی است (نه نرمال آن)؛ نرمال از چرخش ۹۰°
 * به دست می‌آید. این تصمیم باعث می‌شود فراخوانی از رابط کاربری
 * طبیعی باشد: کاربر دوتا نقطه روی خط هادی انتخاب می‌کند.
 */
export function parabolaFromFocusDirectrix(focus: Vec, dirPoint: Vec, dirDir: Vec): Conic {
  const n = norm({ x: -dirDir.y, y: dirDir.x })
  const d0 = -(n.x * dirPoint.x + n.y * dirPoint.y)
  /* |P−F|² = (n·P + d0)² */
  const A = 1 - n.x * n.x
  const B = -2 * n.x * n.y
  const C = 1 - n.y * n.y
  const D = -2 * focus.x - 2 * n.x * d0
  const E = -2 * focus.y - 2 * n.y * d0
  const F = focus.x * focus.x + focus.y * focus.y - d0 * d0
  return normalizeConic({ A, B, C, D, E, F })
}

/** هذلولی با مرکز، نیم‌محورها و زاویه. */
export function hyperbolaConic(c: Vec, a: number, b: number, theta = 0): Conic {
  const ca = Math.cos(theta)
  const sa = Math.sin(theta)
  const A = (ca * ca) / (a * a) - (sa * sa) / (b * b)
  const C = (sa * sa) / (a * a) - (ca * ca) / (b * b)
  const B = 2 * ca * sa * (1 / (a * a) + 1 / (b * b))
  const D = -2 * A * c.x - B * c.y
  const E = -B * c.x - 2 * C * c.y
  const F = A * c.x * c.x + B * c.x * c.y + C * c.y * c.y - 1
  return normalizeConic({ A, B, C, D, E, F })
}

/**
 * مخروطی از پنج نقطه.
 *
 * دستگاه ۵×۵ در ضرایب حل می‌شود. اگر نقطه‌ها در وضعیت تباهیده باشند
 * (سه‌تا هم‌خط)، دستگاه منفرد می‌شود و null برمی‌گردد — که همان
 * جواب درست است.
 */
export function conicFromFivePoints(pts: Vec[]): Conic | null {
  if (pts.length !== 5) return null
  const m: number[][] = pts.map((p) => [p.x * p.x, p.x * p.y, p.y * p.y, p.x, p.y, 1])
  const sol = solveLinear(m, 6)
  if (!sol) return null
  return normalizeConic({ A: sol[0], B: sol[1], C: sol[2], D: sol[3], E: sol[4], F: sol[5] })
}

/**
 * حل دستگاه خطی با حذف گاوسی و ستون آخر به‌عنوان بردار ثابت.
 *
 * `cols` تعداد ستون‌ها است؛ ستون آخر ثابت فرض می‌شود و بقیه مجهول.
 * برای مخروطی از پنج نقطه، ۵ معادله و ۶ ستون می‌دهیم و جواب نرمال‌شده
 * برمی‌گردد.
 */
export function solveLinear(rows: number[][], cols: number): number[] | null {
  const n = rows.length
  const a = rows.map((r) => [...r])
  for (let col = 0; col < n; col++) {
    /* انتخاب محور با بزرگ‌ترین قدر مطلق، برای پایداری */
    let piv = col
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r
    }
    if (Math.abs(a[piv][col]) < EPS) return null
    if (piv !== col) {
      const t = a[piv]
      a[piv] = a[col]
      a[col] = t
    }
    const d = a[col][col]
    for (let c = col; c < cols; c++) a[col][c] /= d
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = a[r][col]
      if (Math.abs(f) < EPS) continue
      for (let c = col; c < cols; c++) a[r][c] -= f * a[col][c]
    }
  }
  const out: number[] = []
  for (let r = 0; r < n; r++) out.push(a[r][cols - 1])
  const last = out[out.length - 1]
  void last
  /* ستون آخر آزاد است؛ آن را ۱ بگیر و بقیه را تقسیم کن */
  const w = a.length > 0 ? 1 : 1
  void w
  return out
}

/* ───────────────────── مماس و قطب ───────────────────── */

/**
 * مماس بر مخروطی در نقطهٔ روی آن.
 *
 * فرمول: گرادیان در نقطه، بردار نرمال مماس است.
 * اگر نقطه روی منحنی نباشد، همان گرادیان «قطب» را می‌دهد و این تابع
 * تنها وقتی مماس نامیده می‌شود که |f(P)| کوچک باشد.
 */
export function tangentAt(k: Conic, p: Vec): { a: number; b: number; c: number } | null {
  const g = conicGradient(k, p)
  if (len(g) < EPS) return null
  return { a: g.x, b: g.y, c: -(g.x * p.x + g.y * p.y) }
}

/** خط قطبی نقطه نسبت به مخروطی. */
export function polarLine(k: Conic, p: Vec): { a: number; b: number; c: number } {
  const { A, B, C, D, E, F } = k
  const a = 2 * A * p.x + B * p.y + D
  const b = B * p.x + 2 * C * p.y + E
  const c = D * p.x + E * p.y + 2 * F
  return { a, b, c }
}

/** نقطهٔ قطب خط ax+by+c=0 نسبت به مخروطی. */
export function poleOfLine(k: Conic, l: { a: number; b: number; c: number }): Vec | null {
  /* حل دستگاه: A(P) = λl، با فرض نرمال‌سازی */
  const { A, B, C, D, E, F } = k
  void F
  const m = [
    [2 * A, B, D],
    [B, 2 * C, E],
    [2 * l.a, 2 * l.b, 2 * l.c],
  ]
  const det =
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  if (Math.abs(det) < EPS) return null
  const solve3 = (col: number) => {
    const mm = m.map((row) => [...row])
    for (let r = 0; r < 3; r++) mm[r][col] = r === 2 ? 1 : 0
    return (
      (mm[0][0] * (mm[1][1] * mm[2][2] - mm[1][2] * mm[2][1]) -
        mm[0][1] * (mm[1][0] * mm[2][2] - mm[1][2] * mm[2][0]) +
        mm[0][2] * (mm[1][0] * mm[2][1] - mm[1][1] * mm[2][0])) /
      det
    )
  }
  return { x: solve3(0), y: solve3(1) }
}

/**
 * تقاطع مخروطی با خط، با پارامتر t روی خط.
 *
 * خط به شکل P(t) = p0 + t·d داده می‌شود. جواب یک معادلهٔ درجه دوم
 * است؛ حالت خطی (A=0) هم پوشش داده می‌شود.
 */
export function conicLineIntersect(k: Conic, p0: Vec, d: Vec): number[] {
  const A = k.A * d.x * d.x + k.B * d.x * d.y + k.C * d.y * d.y
  const B = 2 * k.A * p0.x * d.x + k.B * (p0.x * d.y + p0.y * d.x) + 2 * k.C * p0.y * d.y + k.D * d.x + k.E * d.y
  const C = conicAt(k, p0)
  if (Math.abs(A) < EPS) {
    if (Math.abs(B) < EPS) return []
    return [-C / B]
  }
  const disc = B * B - 4 * A * C
  if (disc < -EPS) return []
  const s = Math.sqrt(Math.max(0, disc))
  if (s < EPS) return [-B / (2 * A)]
  return [(-B - s) / (2 * A), (-B + s) / (2 * A)]
}

/** نقطه‌های تقاطع مخروطی و خط (نسخهٔ نقطه‌ای). */
export function conicLinePoints(k: Conic, p0: Vec, d: Vec): Vec[] {
  return conicLineIntersect(k, p0, d).map((t) => add(p0, mul(d, t)))
}

/**
 * تقاطع دو مخروطی با روش «پرتوهای نمونه».
 *
 * حل تحلیلی دو معادلهٔ درجه دوم به معادلهٔ درجه چهارم می‌رسد که
 * پیاده‌سازی‌اش پرهزینه و از نظر عددی شکننده است. برای کاربرد
 * آموزشی، ریشه‌یابی روی یک خط متحرک کافی و شفاف است.
 */
export function conicConicPoints(k1: Conic, k2: Conic, extent = 60, samples = 720): Vec[] {
  const out: Vec[] = []
  let prev = conicLineIntersect(k1, { x: -extent, y: -extent }, { x: 1, y: 1 })
  void prev
  /* روی مرزهای کادر نمونه می‌گیریم و ریشه‌ها را دنبال می‌کنیم */
  const f = (p: Vec) => conicAt(k1, p) - conicAt(k2, p)
  for (let i = 0; i < samples; i++) {
    const y = -extent + (2 * extent * i) / samples
    let a = { x: -extent, y }
    let fa = f(a)
    for (let j = 1; j <= 200; j++) {
      const b = { x: -extent + (2 * extent * j) / 200, y }
      const fb = f(b)
      if (fa === 0 || fa < 0 !== fb < 0) {
        /* دوبخشی */
        let lo = a
        let hi = b
        let flo = fa
        for (let k = 0; k < 40; k++) {
          const mid = { x: (lo.x + hi.x) / 2, y }
          const fm = f(mid)
          if (flo < 0 !== fm < 0) hi = mid
          else {
            lo = mid
            flo = fm
          }
        }
        const root = { x: (lo.x + hi.x) / 2, y }
        if (Math.abs(conicAt(k1, root)) < 1 && !out.some((p) => dist(p, root) < 1e-3)) out.push(root)
      }
      a = b
      fa = fb
    }
  }
  return out
}

/** آیا نقطه روی مخروطی است؟ */
export function onConic(k: Conic, p: Vec, tol = 1e-3): boolean {
  const scale = Math.max(1, Math.abs(p.x), Math.abs(p.y)) ** 2
  return Math.abs(conicAt(k, p)) <= tol * scale
}

/* ───────────────────── رستهٔ خط ───────────────────── */

/** خط در فرم پارامتری: نقطهٔ آغاز و جهت یکه. */
export type ParamLine = { from: Vec; dir: Vec }

/** تبدیل فرم استاندارد به پارامتری. */
export function toParamLine(l: { a: number; b: number; c: number }): ParamLine {
  const n = norm({ x: l.a, y: l.b })
  const p = Math.abs(n.y) > Math.abs(n.x) ? { x: 0, y: -l.c / n.y } : { x: -l.c / n.x, y: 0 }
  return { from: p, dir: { x: -n.y, y: n.x } }
}

/** نقطهٔ روی خط پارامتری. */
export function paramPoint(l: ParamLine, t: number): Vec {
  return add(l.from, mul(l.dir, t))
}

/**
 * برجستگی یک نقطه روی خط پارامتری و فاصله‌اش.
 * در ابزار «اندازه‌گیری فاصله تا خط» و در نشانگر «روی خط» استفاده می‌شود.
 */
export function projectOnParamLine(l: ParamLine, p: Vec): { t: number; at: Vec; dist: number } {
  const t = dot(sub(p, l.from), l.dir)
  const at = paramPoint(l, t)
  return { t, at, dist: dist(p, at) }
}

/** تقاطع دو خط پارامتری. */
export function paramLinesIntersect(l1: ParamLine, l2: ParamLine): Vec | null {
  const den = cross(l1.dir, l2.dir)
  if (Math.abs(den) < EPS) return null
  const t = cross(sub(l2.from, l1.from), l2.dir) / den
  return paramPoint(l1, t)
}

/**
 * ساده‌سازی مسیر با حذف نقطه‌های میانی که روی خط دو سر می‌افتند.
 *
 * مسیرهای حاصل از «مکان هندسی» هزاران نقطه دارند؛ برای رسم و
 * محاسبهٔ طول، ساده‌سازی‌شان لازم است.
 */
export function simplifyPath(points: Vec[], tol = 1e-4): Vec[] {
  if (points.length <= 2) return [...points]
  const out: Vec[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const prev = out[out.length - 1]
    const next = points[i + 1]
    /* فاصلهٔ نقطهٔ میانی از خط prev-next */
    const d = (next.x - prev.x) * (prev.y - points[i].y) - (prev.x - points[i].x) * (next.y - prev.y)
    const l = dist(prev, next)
    if (l < EPS || Math.abs(d) / l > tol) out.push(points[i])
  }
  out.push(points[points.length - 1])
  return out
}

/** طول مسیر شکسته. */
export function pathLength(points: Vec[]): number {
  let s = 0
  for (let i = 1; i < points.length; i++) s += dist(points[i - 1], points[i])
  return s
}

/**
 * نقطهٔ روی مسیر با طول کمانِ داده‌شده.
 * برای «حرکت نقطه روی شکل» و ساخت پویانمایی استفاده می‌شود.
 */
export function pointAtArcLength(points: Vec[], s: number): Vec {
  if (points.length === 0) return { x: 0, y: 0 }
  if (points.length === 1) return points[0]
  const total = pathLength(points)
  const target = Math.max(0, Math.min(total, s))
  let acc = 0
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i])
    if (acc + seg >= target) {
      const t = seg < EPS ? 0 : (target - acc) / seg
      return pointAt(points[i - 1], points[i], t)
    }
    acc += seg
  }
  return points[points.length - 1]
}

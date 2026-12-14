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

  /* ── ۳) ضرایب در دستگاه چرخیده و منتقل‌شده به مرکز ──
     فرم درجه دوم [[A, B/2], [B/2, C]] در راستای θ و عمود آن دو مقدار
     می‌دهد: q1 و q2. هر نیم‌محور² = −F2/q است، پس نه فقط A و C،
     بلکه برای مخروطی چرخیده همین qها تعیین‌کننده‌اند. */
  const F2 = center ? conicAt(k, center) : F
  const perpTheta = theta + Math.PI / 2
  const qAt = (t: number): number => A * Math.cos(t) ** 2 + B * Math.cos(t) * Math.sin(t) + C * Math.sin(t) ** 2
  const q1 = qAt(theta)
  const q2 = qAt(perpTheta)
  const normAngle = (t: number): number => {
    const m = ((t % Math.PI) + Math.PI) % Math.PI
    return Math.abs(m) < 1e-12 || Math.abs(m - Math.PI) < 1e-12 ? 0 : m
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
    const rx2 = -F2 / q1
    const ry2 = -F2 / q2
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
    const bigAlongTheta = rx2 >= ry2
    const a = Math.sqrt(Math.max(rx2, ry2))
    const b = Math.sqrt(Math.min(rx2, ry2))
    const c = Math.sqrt(Math.max(0, a * a - b * b))
    const e = a < EPS ? 0 : c / a
    const circle = nearlyEqual(a, b, 1e-6)
    const axis = normAngle(bigAlongTheta ? theta : perpTheta)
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
      axisAngle: axis,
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
    const r1 = -F2 / q1
    const r2 = -F2 / q2
    if (!Number.isFinite(r1) || !Number.isFinite(r2)) {
      return {
        kind: 'degenerate',
        title: 'تباهیده',
        center,
        a: 0,
        b: 0,
        foci: [],
        directrices: [],
        eccentricity: 0,
        axisAngle: theta,
      }
    }
    /* محور حقیقی جایی است که r مثبت شود */
    const realAlongTheta = r1 > 0
    const a = Math.sqrt(Math.abs(realAlongTheta ? r1 : r2))
    const b = Math.sqrt(Math.abs(realAlongTheta ? r2 : r1))
    const c = Math.sqrt(a * a + b * b)
    const e = a < EPS ? NaN : c / a
    const ctr = center ?? { x: 0, y: 0 }
    const axis = normAngle(realAlongTheta ? theta : perpTheta)
    const dir = { x: Math.cos(axis), y: Math.sin(axis) }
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
      axisAngle: axis,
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
  const shape = parabolaShape(k)
  if (!shape) {
    return {
      kind: 'degenerate',
      title: 'تباهیده',
      center: null,
      a: 0,
      b: 0,
      foci: [],
      directrices: [],
      eccentricity: 1,
      axisAngle: theta,
    }
  }
  const { vertex, p, open } = shape
  return {
    kind: 'parabola',
    title: 'سهمی',
    center: vertex,
    a: p,
    b: p,
    foci: [add(vertex, mul(open, p))],
    directrices: [lineFromPointNormal(add(vertex, mul(open, -p)), open)],
    eccentricity: 1,
    axisAngle: Math.atan2(open.y, open.x),
  }
}

/** شکل سهمی: رأس، فاصلهٔ کانونی p، و جهت بازشدن (بردار یکه). */
export type ParabolaShape = { vertex: Vec; p: number; open: Vec }

/**
 * استخراج رأس، فاصلهٔ کانونی و جهت بازشدن از معادلهٔ کلی.
 *
 * مسیر کار:
 *   ۱) جهت محور = بردار پوچی بخش درجه دوم (برای سهمی، det = ۰)؛
 *   ۲) خط محور: جاهایی که گرادیان موازی محور است (یک معادلهٔ خطی)؛
 *   ۳) روی محور، قید مخروطی در t خطی است (چون بخش درجه دوم روی محور
 *      صفر است)، پس رأس با یک تقسیم پیدا می‌شود؛
 *   ۴) در دستگاه محور، معادله w² = 4p·u است؛ p و جهت بازشدن از همان
 *      دو ضریب درمی‌آید.
 */
export function parabolaShape(k: Conic): ParabolaShape | null {
  const { A, B, C, D, E } = k
  let dir: Vec
  if (Math.abs(A) > EPS || Math.abs(B) > EPS) dir = norm({ x: B, y: -2 * A })
  else if (Math.abs(C) > EPS) dir = { x: 1, y: 0 }
  else return null
  if (!Number.isFinite(dir.x) || !Number.isFinite(dir.y) || (Math.abs(dir.x) < EPS && Math.abs(dir.y) < EPS))
    return null

  /* خط محور: det(grad(P), dir) = 0 */
  const la = 2 * A * dir.y - B * dir.x
  const lb = B * dir.y - 2 * C * dir.x
  const lc = D * dir.y - E * dir.x
  let p0: Vec
  if (Math.abs(la) > Math.abs(lb)) {
    if (Math.abs(la) < EPS) return null
    p0 = { x: -lc / la, y: 0 }
  } else {
    if (Math.abs(lb) < EPS) return null
    p0 = { x: 0, y: -lc / lb }
  }

  const f0 = conicAt(k, p0)
  const g0 = conicGradient(k, p0)
  const slope = g0.x * dir.x + g0.y * dir.y
  if (Math.abs(slope) < EPS) return null
  const t = -f0 / slope
  const vertex = add(p0, mul(dir, t))

  /* در دستگاه (dir, perp): Q·w² + L·u = 0 */
  const perp = { x: -dir.y, y: dir.x }
  const Q = A * perp.x * perp.x + B * perp.x * perp.y + C * perp.y * perp.y
  if (Math.abs(Q) < EPS) return null
  const gv = conicGradient(k, vertex)
  const L = gv.x * dir.x + gv.y * dir.y
  if (Math.abs(L) < EPS) return null
  const p = Math.abs(L) / (4 * Math.abs(Q))
  /* بازشدن به سمتی است که u منفی می‌شود: sign(u) = −sign(Q/L) */
  const open = Q / L > 0 ? mul(dir, -1) : dir
  return { vertex, p, open }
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
 * در دستگاه محور، سهمی به شکل w² = 4p·u است و رأس همان جایی است که
 * w = 0. برخلاف فرمول حفظی، اینجا رأس از خود ضرایب حل می‌شود، پس
 * برای سهمی چرخیده هم درست است.
 */
export function parabolaVertex(k: Conic): Vec | null {
  return parabolaShape(k)?.vertex ?? null
}

/** فاصلهٔ رأس تا کانون سهمی (همان p در w² = 4p·u). */
export function parabolaParameter(k: Conic): number {
  return parabolaShape(k)?.p ?? NaN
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
  const sol = nullVector(m)
  if (!sol) return null
  return normalizeConic({ A: sol[0], B: sol[1], C: sol[2], D: sol[3], E: sol[4], F: sol[5] })
}

/**
 * بردار پوچی دستگاه همگن: حل `M·c = 0` برای ماتریس n×m (m = n+1).
 *
 * چرا دستگاه همگن و نه «ستون آخر را ثابت بگیر»؟
 *   مخروطی از پنج نقطه با شش مجهول ساخته می‌شود و دستگاه همگن است؛
 *   اگر ستون آخر (ضریب ثابت F) را حذف کنیم، مخروطی‌ای که از مبدأ
 *   می‌گذرد (F = 0) هرگز پیدا نمی‌شود. اینجا با حذف گاوسی، متغیر آزاد
 *   را ۱ می‌گذاریم و بقیه را پس‌گرد می‌گیریم — مستقل از جای مبدأ.
 */
export function nullVector(rows: number[][]): number[] | null {
  const n = rows.length
  if (!n) return null
  const m = rows[0].length
  if (m !== n + 1) return null
  const a = rows.map((r) => [...r])
  let pivotRow = 0
  const pivots: number[] = []
  for (let col = 0; col < m && pivotRow < n; col++) {
    let piv = pivotRow
    for (let r = pivotRow + 1; r < n; r++) {
      if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r
    }
    if (Math.abs(a[piv][col]) < EPS * 1e-3) continue
    const tmp = a[piv]
    a[piv] = a[pivotRow]
    a[pivotRow] = tmp
    const d = a[pivotRow][col]
    for (let c = col; c < m; c++) a[pivotRow][c] /= d
    for (let r = 0; r < n; r++) {
      if (r === pivotRow) continue
      const f = a[r][col]
      if (Math.abs(f) < EPS * 1e-3) continue
      for (let c = col; c < m; c++) a[r][c] -= f * a[pivotRow][c]
    }
    pivots.push(col)
    pivotRow++
  }
  /* باید دقیقاً یک ستون آزاد بماند؛ بیشتر یعنی پنج نقطه مخروطی را یکتا تعیین نمی‌کنند */
  if (pivots.length !== n) return null
  const free = [...Array(m).keys()].find((c) => !pivots.includes(c))
  if (free === undefined) return null
  const sol = new Array<number>(m).fill(0)
  sol[free] = 1
  for (let r = 0; r < n; r++) {
    const col = pivots[r]
    sol[col] = -a[r][free]
  }
  return sol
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

/* ───────────────────── مسیر رسم ───────────────────── */

/**
 * مسیر رسم یک مخروطی برای بوم.
 *
 * چرا با ستون‌ها و نه با فرم استاندارد؟
 *   فرم استاندارد نیازمند دوران، انتقال و تشخیص شاخه‌هاست. ستون‌خوانی
 *   روی معادلهٔ کلی کار می‌کند: برای هر x معادله در y درجه دوم است و
 *   حداکثر دو ریشه دارد؛ ریشه‌ها را به هم وصل می‌کنیم. این روش هم
 *   چرخیده را می‌گیرد، هم هذلولی دو شاخه‌ای را، و هم بیضی را.
 */
export function conicPath(k: Conic, extent = 14, columns = 160): Vec[][] {
  /* بسته (دایره/بیضی): حلقهٔ بسته از فرم استاندارد؛ دقیق‌تر از ستون‌خوانی */
  const info = analyzeConic(k)
  if ((info.kind === 'circle' || info.kind === 'ellipse') && info.center) {
    const c = info.center
    const pts: Vec[] = []
    const n = 160
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2
      const x = info.a * Math.cos(t)
      const y = info.b * Math.sin(t)
      pts.push({
        x: c.x + x * Math.cos(info.axisAngle) - y * Math.sin(info.axisAngle),
        y: c.y + x * Math.sin(info.axisAngle) + y * Math.cos(info.axisAngle),
      })
    }
    return [pts]
  }
  const vertical = columnsAlong(k, extent, columns)
  if (vertical.length > 0) return vertical
  /* اگر در y درجه دوم نبود (سهمی با محور افقی)، همین کار را جابه‌جا کن */
  const swapped: Conic = { A: k.C, B: k.B, C: k.A, D: k.E, E: k.D, F: k.F }
  return columnsAlong(swapped, extent, columns).map((run) => run.map((p) => ({ x: p.y, y: p.x })))
}

/** ستون‌خوانی: برای هر x، ریشه‌های معادله در y، و وصل ریشه‌های مجاور. */
function columnsAlong(k: Conic, extent: number, columns: number): Vec[][] {
  const branches: Vec[][] = [[], []]
  let last: (Vec | null)[] = [null, null]
  const step = (2 * extent) / columns
  for (let i = 0; i <= columns; i++) {
    const x = -extent + i * step
    const ys = solveInY(k, x)
    const cur: (Vec | null)[] = [null, null]
    for (let b = 0; b < 2; b++) {
      const y = ys[b]
      if (y === undefined) continue
      const p = { x, y }
      if (!Number.isFinite(y) || Math.abs(y) > extent * 4) continue
      cur[b] = p
      const prev = last[b]
      if (prev && Math.hypot(prev.x - p.x, prev.y - p.y) < step * 4) branches[b].push(p)
      else if (branches[b].length > 1) branches[b].push(p)
      else branches[b].push(p)
    }
    last = cur
  }
  return branches.filter((b) => b.length > 2)
}

/** ریشه‌های معادله در y برای x داده‌شده: حداکثر دو ریشه، صعودی. */
function solveInY(k: Conic, x: number): (number | undefined)[] {
  const a = k.C
  const b = k.B * x + k.E
  const c = k.A * x * x + k.D * x + k.F
  if (Math.abs(a) < EPS) {
    if (Math.abs(b) < EPS) return [undefined, undefined]
    return [-c / b, undefined]
  }
  const disc = b * b - 4 * a * c
  if (disc < -EPS) return [undefined, undefined]
  const s = Math.sqrt(Math.max(0, disc))
  const y1 = (-b - s) / (2 * a)
  const y2 = (-b + s) / (2 * a)
  return s < EPS ? [y1, undefined] : [Math.min(y1, y2), Math.max(y1, y2)]
}

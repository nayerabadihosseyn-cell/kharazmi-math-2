/**
 * ─────────────────── تبدیل‌های هندسی ───────────────────
 * همهٔ تبدیل‌هایی که در کتاب نهم هست: تقارن محوری، تقارن مرکزی، دوران
 * (هر زاویه، نه فقط ۹۰°)، انتقال، تجانس (همگنی/مقیاس از یک مرکز)، و
 * بازتاب لغزشی.
 *
 * هر تبدیل هم روی «نقطه» کار می‌کند و هم روی «مسیر» (پلی‌لاین)، و
 * برای هر کدام نمایش ماتریسی هم دارد: M = [[a, b, tx], [c, d, ty]].
 * نمایش ماتریسی لازم است تا بتوان چند تبدیل را در هم ضرب کرد و یک
 * تبدیل مرکب ساخت — همان کاری که نرم‌افزارهای هندسه می‌کنند.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, dist, mul, norm, perp, sub, v } from './vec'
import { EPS, angleNorm } from './predicates'

/* ───────────────────── ماتریس آفین ───────────────────── */

/**
 * ماتریس آفین ۲×۳:
 *   x' = a·x + b·y + tx
 *   y' = c·x + d·y + ty
 */
export type Affine = { a: number; b: number; c: number; d: number; tx: number; ty: number }

export const IDENTITY: Affine = { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0 }

/** اعمال ماتریس روی نقطه. */
export function applyAffine(m: Affine, p: Vec): Vec {
  return { x: m.a * p.x + m.b * p.y + m.tx, y: m.c * p.x + m.d * p.y + m.ty }
}

/** ترکیب دو تبدیل: نتیجه = after ∘ before (اول before، بعد after). */
export function compose(after: Affine, before: Affine): Affine {
  return {
    a: after.a * before.a + after.b * before.c,
    b: after.a * before.b + after.b * before.d,
    c: after.c * before.a + after.d * before.c,
    d: after.c * before.b + after.d * before.d,
    tx: after.a * before.tx + after.b * before.ty + after.tx,
    ty: after.c * before.tx + after.d * before.ty + after.ty,
  }
}

/** دترمینان؛ برای آفین، «نسبت مساحت» است. */
export function detAffine(m: Affine): number {
  return m.a * m.d - m.b * m.c
}

/** وارون ماتریس؛ اگر منفرد باشد null. */
export function invertAffine(m: Affine): Affine | null {
  const det = detAffine(m)
  if (Math.abs(det) < EPS) return null
  const ia = m.d / det
  const ib = -m.b / det
  const ic = -m.c / det
  const id = m.a / det
  return { a: ia, b: ib, c: ic, d: id, tx: -(ia * m.tx + ib * m.ty), ty: -(ic * m.tx + id * m.ty) }
}

/** آیا تبدیل جهت را برمی‌گرداند (آینه)؟ */
export function isReflection(m: Affine): boolean {
  return detAffine(m) < 0
}

/** آیا تبدیل طول‌نگه‌دار است (دوران/انتقال/تقارن)؟ */
export function isIsometry(m: Affine): boolean {
  const la = Math.hypot(m.a, m.c)
  const lb = Math.hypot(m.b, m.d)
  return Math.abs(la - 1) < 1e-9 && Math.abs(lb - 1) < 1e-9 && Math.abs(m.a * m.b + m.c * m.d) < 1e-9
}

/** ضریب مقیاس تبدیل (ریشهٔ دوم قدرمطلق دترمینان). */
export function scaleOf(m: Affine): number {
  return Math.sqrt(Math.abs(detAffine(m)))
}

/** زاویهٔ چرخش تبدیل بر حسب درجه، از ستون اول. */
export function rotationOf(m: Affine): number {
  return (Math.atan2(m.c, m.a) * 180) / Math.PI
}

/* ───────────────────── تبدیل‌های پایه ───────────────────── */

/** انتقال به اندازهٔ بردار d. */
export function translation(d: Vec): Affine {
  return { ...IDENTITY, tx: d.x, ty: d.y }
}

/** انتقال از A به B. */
export function translationFromTo(a: Vec, b: Vec): Affine {
  return translation(sub(b, a))
}

/** چرخش به اندازهٔ angle درجه حول مرکز o. */
export function rotationAffine(angle: number, o: Vec = v(0, 0)): Affine {
  const t = (angle * Math.PI) / 180
  const c = Math.cos(t)
  const s = Math.sin(t)
  return {
    a: c,
    b: -s,
    c: s,
    d: c,
    tx: o.x - c * o.x + s * o.y,
    ty: o.y - s * o.x - c * o.y,
  }
}

/** تقارن محوری نسبت به خط AB. */
export function reflectionAffine(a: Vec, b: Vec): Affine {
  const d = sub(b, a)
  if (dist(a, b) < EPS) return IDENTITY
  const u = norm(d)
  const cos2 = u.x * u.x - u.y * u.y
  const sin2 = 2 * u.x * u.y
  /* ماتریس آینه نسبت به خط با زاویهٔ θ: [[cos2θ, sin2θ], [sin2θ, −cos2θ]] */
  return {
    a: cos2,
    b: sin2,
    c: sin2,
    d: -cos2,
    tx: a.x - (cos2 * a.x + sin2 * a.y),
    ty: a.y - (sin2 * a.x - cos2 * a.y),
  }
}

/** تقارن مرکزی نسبت به o. */
export function pointReflectionAffine(o: Vec): Affine {
  return { a: -1, b: 0, c: 0, d: -1, tx: 2 * o.x, ty: 2 * o.y }
}

/** تجانس (همگنی) با مرکز o و نسبت k. */
export function homothetyAffine(o: Vec, k: number): Affine {
  return { a: k, b: 0, c: 0, d: k, tx: o.x * (1 - k), ty: o.y * (1 - k) }
}

/** مقیاس ناهمسان روی دو محور، حول مرکز o. */
export function scaleAffine(o: Vec, sx: number, sy: number): Affine {
  return { a: sx, b: 0, c: 0, d: sy, tx: o.x * (1 - sx), ty: o.y * (1 - sy) }
}

/**
 * بازتاب لغزشی: تقارن نسبت به خط، بعد انتقال موازی با خط.
 * آخرین تبدیل «غیرعادی» کتاب درسی است و در تمرین‌های ترکیب تبدیل‌ها می‌آید.
 */
export function glideReflection(a: Vec, b: Vec, amount: number): Affine {
  const d = dist(a, b) < EPS ? v(1, 0) : norm(sub(b, a))
  return compose(translation(mul(d, amount)), reflectionAffine(a, b))
}

/* ───────────────────── اعمال روی مسیر ───────────────────── */

/** اعمال تبدیل روی پلی‌لاین. */
export function transformPath(m: Affine, path: Vec[]): Vec[] {
  return path.map((p) => applyAffine(m, p))
}

/** اعمال تبدیل روی مجموعه مسیرها (مسیرهای چندگانهٔ یک شیء). */
export function transformPaths(m: Affine, paths: Vec[][]): Vec[][] {
  return paths.map((p) => transformPath(m, p))
}

/* ───────────────────── شناسایی تبدیل از دو جفت نقطه ───────────────────── */

/**
 * آیا تبدیل داده‌شده هندسه را «جابه‌جا» می‌کند یا خودِ شکل را؟
 * برای پنل توضیح لازم است: دانش‌آموز باید بداند تقارن ناحیهٔ ثابت دارد.
 */
export type TransformKind = 'translation' | 'rotation' | 'reflection' | 'glide' | 'homothety' | 'scale' | 'unknown'

export function classifyAffine(m: Affine): TransformKind {
  const det = detAffine(m)
  const scale = scaleOf(m)
  if (Math.abs(det) < EPS) return 'unknown'
  if (!isIsometry(m)) {
    if (Math.abs(Math.abs(det) - scale * scale) < 1e-9 && Math.abs(det - Math.round(det)) < 1e-9) return 'homothety'
    return 'scale'
  }
  if (det < 0) {
    /* آینه: تقارن محوری م² = همانی است؛ بازتاب لغزشی نه. */
    return sameAffine(compose(m, m), IDENTITY) ? 'reflection' : 'glide'
  }
  /* حرکت مستقیم: نقطهٔ ثابت ⟺ دوران، بی‌آن ⟺ انتقال */
  if (Math.abs(rotationOf(m)) < 1e-9) return 'translation'
  return 'rotation'
}

/** نقطهٔ ثابت تبدیل (اگر یکتا باشد). */
export function fixedPoint(m: Affine): Vec | null {
  const a = m.a - 1
  const b = m.b
  const c = m.c
  const d = m.d - 1
  const det = a * d - b * c
  if (Math.abs(det) < EPS) return null
  return { x: (-m.tx * d + b * m.ty) / det, y: (-m.ty * a + c * m.tx) / det }
}

/** نام مستعار برای سازگاری با فراخوانی‌های قدیمی. */
export const fixedPointSolve = fixedPoint

/** نام فارسی نوع تبدیل، برای پنل. */
export function transformTitle(kind: TransformKind): string {
  switch (kind) {
    case 'translation':
      return 'انتقال'
    case 'rotation':
      return 'دوران'
    case 'reflection':
      return 'تقارن محوری'
    case 'glide':
      return 'بازتاب لغزشی'
    case 'homothety':
      return 'تجانس'
    case 'scale':
      return 'مقیاس'
    default:
      return 'تبدیل'
  }
}

/* ───────────────────── تبدیل از دادهٔ کاربر ───────────────────── */

/**
 * تبدیل از سه جفت نقطهٔ متناظر (تعمیم: هر تبدیلی با دو جفت نقطه
 * یکتا نیست، ولی با سه جفت — اگر هم‌خط نباشند — یکتاست).
 */
export function affineFromThreePairs(p1: Vec, p2: Vec, p3: Vec, q1: Vec, q2: Vec, q3: Vec): Affine | null {
  const d = (p2.x - p1.x) * (p3.y - p1.y) - (p3.x - p1.x) * (p2.y - p1.y)
  if (Math.abs(d) < EPS) return null
  const solve = (u1: number, u2: number, u3: number): { a: number; b: number; t: number } => {
    const dx1 = p2.x - p1.x
    const dy1 = p2.y - p1.y
    const dx2 = p3.x - p1.x
    const dy2 = p3.y - p1.y
    const du1 = u2 - u1
    const du2 = u3 - u1
    const a = (du1 * dy2 - du2 * dy1) / d
    const b = (dx1 * du2 - dx2 * du1) / d
    return { a, b, t: u1 - a * p1.x - b * p1.y }
  }
  const X = solve(q1.x, q2.x, q3.x)
  const Y = solve(q1.y, q2.y, q3.y)
  return { a: X.a, b: X.b, c: Y.a, d: Y.b, tx: X.t, ty: Y.t }
}

/**
 * تبدیل از مرکز و زاویه و مقیاس: همان «دوران + تجانس» که با ماسک
 * کشیدن دستهٔ انتخاب در نرم‌افزارهای رسم انجام می‌شود.
 */
export function similarityAffine(center: Vec, angleDeg: number, k: number): Affine {
  return compose(homothetyAffine(center, k), rotationAffine(angleDeg, center))
}

/* ───────────────────── خواص هندسیِ پایا ───────────────────── */

/**
 * فهرست ویژگی‌هایی که تبدیل‌های مختلف نگه می‌دارند.
 * این داده در پنل «تبدیل‌ها» نشان داده می‌شود و پاسخ پرسش‌های
 * «کدام ویژگی حفظ می‌شود؟» است.
 */
export const TRANSFORM_PROPERTIES: Record<
  string,
  {
    preservesLength: boolean
    preservesAngle: boolean
    preservesOrientation: boolean
    preservesArea: boolean
    note: string
  }
> = {
  translation: {
    preservesLength: true,
    preservesAngle: true,
    preservesOrientation: true,
    preservesArea: true,
    note: 'همه‌چیز جز مکان ثابت می‌ماند',
  },
  rotation: {
    preservesLength: true,
    preservesAngle: true,
    preservesOrientation: true,
    preservesArea: true,
    note: 'فقط مرکز دوران ثابت است',
  },
  reflection: {
    preservesLength: true,
    preservesAngle: true,
    preservesOrientation: false,
    preservesArea: true,
    note: 'جهت برمی‌گردد؛ محور تقارن ثابت است',
  },
  glide: {
    preservesLength: true,
    preservesAngle: true,
    preservesOrientation: false,
    preservesArea: true,
    note: 'بازتاب + انتقال موازی',
  },
  homothety: {
    preservesLength: false,
    preservesAngle: true,
    preservesOrientation: true,
    preservesArea: false,
    note: 'طول‌ها k برابر، مساحت k² برابر',
  },
  scale: {
    preservesLength: false,
    preservesAngle: false,
    preservesOrientation: true,
    preservesArea: false,
    note: 'شکل کشیده می‌شود',
  },
}

/**
 * بررسی این ادعاها روی یک تبدیل مشخص.
 * برای آزمون خودکار استفاده می‌شود: هر تبدیلی که می‌سازیم باید با
 * جدول بالا بخواند.
 */
export function verifyTransform(m: Affine): { lengthKept: boolean; areaRatio: number; angleKept: boolean } {
  const a = applyAffine(m, v(0, 0))
  const b = applyAffine(m, v(3, 0))
  const c = applyAffine(m, v(0, 4))
  const lengthKept = Math.abs(dist(a, b) - 3) < 1e-9 && Math.abs(dist(a, c) - 4) < 1e-9
  const areaRatio = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 12
  const angleKept = Math.abs((b.x - a.x) * (c.x - a.x) + (b.y - a.y) * (c.y - a.y)) < 1e-9
  return { lengthKept, areaRatio, angleKept }
}

/* ───────────────────── چرخهٔ تبدیل‌ها ───────────────────── */

/**
 * توان یک تبدیل: م²، م³، … و رفتار آن.
 *
 * نمونهٔ کلاسیک: تقارن دو بار = همانی؛ دوران ۱۲۰° سه بار = همانی.
 * این تابع همان را با ضرب ماتریس نشان می‌دهد.
 */
export function powerAffine(m: Affine, n: number): Affine {
  let out = IDENTITY
  for (let i = 0; i < Math.abs(n); i++) out = compose(m, out)
  if (n < 0) {
    const inv = invertAffine(m)
    if (!inv) return IDENTITY
    out = IDENTITY
    for (let i = 0; i < -n; i++) out = compose(inv, out)
  }
  return out
}

/** آیا دو تبدیل تقریباً یکی‌اند؟ */
export function sameAffine(m1: Affine, m2: Affine): boolean {
  const t = 1e-9
  return (
    Math.abs(m1.a - m2.a) < t &&
    Math.abs(m1.b - m2.b) < t &&
    Math.abs(m1.c - m2.c) < t &&
    Math.abs(m1.d - m2.d) < t &&
    Math.abs(m1.tx - m2.tx) < t &&
    Math.abs(m1.ty - m2.ty) < t
  )
}

/** ترتیب طبیعی توان یک تقارن/دوران: کمترین n>0 که مⁿ همانی شود. */
export function orderOfAffine(m: Affine, max = 24): number {
  let cur = m
  for (let n = 1; n <= max; n++) {
    if (sameAffine(cur, IDENTITY)) return n
    cur = compose(m, cur)
  }
  return 0
}

/* ───────────────────── ساخت‌های ویژه ───────────────────── */

/** بردار عمود یکه (برای ساخت خط موازی/عمود با ماتریس). */
export function normalOf(a: Vec, b: Vec): Vec {
  return perp(norm(sub(b, a)))
}

/** خط بازتاب از یک نقطه و بردار جهت: تبدیل را می‌سازد. */
export function reflectionFromPointDir(p: Vec, dir: Vec): Affine {
  return reflectionAffine(p, add(p, dir))
}

/**
 * تقریر «نقطهٔ دورانی»: نقطه‌ای که در چرخش حول مرکز، مکان هندسی‌اش
 * دایره است — برای نمایش «تصویر متحرک» در پنل آموزش.
 */
export function orbitPoint(center: Vec, p: Vec, angleDeg: number, steps: number): Vec[] {
  const out: Vec[] = []
  const m = rotationAffine(angleDeg, center)
  let cur = p
  for (let i = 0; i < steps; i++) {
    cur = applyAffine(m, cur)
    out.push(cur)
  }
  return out
}

/** آیا زاویهٔ چرخش یک کمیت صحیح از ۳۶۰/۲۴ است؟ (برای حذف خطای نمایش) */
export function snapAngle(deg: number, step = 15): number {
  return Math.round(deg / step) * step
}

/** نرمال‌کردن زاویه برای نمایش: ۰ تا ۳۶۰. */
export function displayAngle(deg: number): number {
  const a = deg % 360
  return a < 0 ? a + 360 : a
}

/** شیب لگاریتمی برای انیمیشن تجانس (k از ۰٫۲ تا ۵). */
export function homothetySequence(from: number, to: number, t: number): number {
  const a = Math.log(Math.max(1e-6, from))
  const b = Math.log(Math.max(1e-6, to))
  return Math.exp(a + (b - a) * t)
}

/** محاسبهٔ مرکز تجانسِ دو دایره (برای ساخت‌های مماسی). */
export function homothetyCenter(
  c1: Vec,
  r1: number,
  c2: Vec,
  r2: number,
): { external: Vec | null; internal: Vec | null } {
  const d = dist(c1, c2)
  if (d < EPS) return { external: null, internal: null }
  const ext = r1 === r2 ? null : { x: (c1.x * r2 - c2.x * r1) / (r2 - r1), y: (c1.y * r2 - c2.y * r1) / (r2 - r1) }
  const inn = { x: (c1.x * r2 + c2.x * r1) / (r1 + r2), y: (c1.y * r2 + c2.y * r1) / (r1 + r2) }
  return { external: ext, internal: inn }
}

/** زاویهٔ کمان برای پویانمایی چرخش: ۰ تا ۳۶۰ با گام زمانی. */
export function rotationStep(t: number, periodMs: number, totalDeg = 360): number {
  if (periodMs <= 0) return 0
  return angleNorm((t / periodMs) * Math.PI * 2) * (totalDeg / 360)
}

/**
 * ─────────────────── کارتابل تبدیل‌ها ───────────────────
 * یک «ایستگاه کار» که در آن کاربر یک تبدیل را می‌سازد، زنده می‌بیند،
 * چند بار تکرارش می‌کند و ترکیبش را با تبدیل دیگر می‌آزماید.
 *
 * چرا اینجا و نه در کامپوننت؟
 *   هر عملی که دکمه‌های روی صفحه انجام می‌دهند، یک تابع خالص است:
 *   ساخت تبدیل از پارامترهای کاربر، اعمال روی شکل، ترکیب، توان،
 *   وارون، و خواندن خواص پایا. پس می‌توان کل کارتابل را بدون مرورگر
 *   آزمود — همان کاری که `scripts/geocheck.mjs` می‌کند.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { dist, v } from './vec'
import type { Scene } from './scene'
import { emptyScene } from './scene'
import {
  applyAffine,
  classifyAffine,
  compose,
  detAffine,
  fixedPoint,
  glideReflection,
  homothetyAffine,
  IDENTITY,
  invertAffine,
  isReflection,
  orderOfAffine,
  pointReflectionAffine,
  powerAffine,
  reflectionAffine,
  rotationAffine,
  scaleAffine,
  scaleOf,
  sameAffine,
  translation,
  translationFromTo,
  transformTitle,
  verifyTransform,
  type Affine,
  type TransformKind,
} from './transform'

/* ───────────────────── توصیف ───────────────────── */

/** نوع کارت‌های موجود در کارتابل. */
export type LabOpKind = 'translate' | 'rotate' | 'reflect' | 'pointReflect' | 'homothety' | 'scale' | 'glide'

/** یک تبدیل آماده برای اعمال. */
export type LabOp = {
  kind: LabOpKind
  /** بردار انتقال، یا مرکز، یا دو سر خط، بسته به نوع */
  from?: Vec
  to?: Vec
  /** زاویه بر حسب درجه */
  degrees?: number
  /** نسبت تجانس/مقیاس */
  factor?: number
  factorY?: number
  /** فاصلهٔ لغزش */
  glide?: number
}

/** نام فارسی هر کارت. */
export const OP_TITLES: Record<LabOpKind, string> = {
  translate: 'انتقال',
  rotate: 'دوران',
  reflect: 'تقارن محوری',
  pointReflect: 'تقارن مرکزی',
  homothety: 'تجانس (هم‌گنی)',
  scale: 'مقیاس ناهمسان',
  glide: 'بازتاب لغزشی',
}

/** توضیح کوتاه هر کارت، برای راهنما. */
export const OP_HINTS: Record<LabOpKind, string> = {
  translate: 'هر نقطه به اندازهٔ بردار داده‌شده جابه‌جا می‌شود.',
  rotate: 'همه‌چیز حول مرکز، به اندازهٔ زاویهٔ داده‌شده می‌گردد.',
  reflect: 'شکل نسبت به خط آینه می‌شود.',
  pointReflect: 'هر نقطه نسبت به مرکز، قرینه می‌شود.',
  homothety: 'طول‌ها k برابر می‌شوند؛ زاویه‌ها نمی‌مانند؟ نه — زاویه‌ها می‌مانند.',
  scale: 'روی دو محور نسبتی جداگانه اعمال می‌شود؛ شکل کشیده می‌شود.',
  glide: 'اول آینه نسبت به خط، بعد لغزش موازی با آن.',
}

/* ───────────────────── ساخت ماتریس ───────────────────── */

/**
 * تبدیل از توصیف کاربر.
 *
 * برای هر نوع، ماتریس از توابع لایهٔ `transform` ساخته می‌شود؛ اینجا
 * هیچ فرمول هندسی تازه‌ای نوشته نمی‌شود تا دو پیاده‌سازی موازی نداشته
 * باشیم.
 */
export function affineOf(op: LabOp): Affine | null {
  switch (op.kind) {
    case 'translate': {
      const d = op.from && op.to ? translationFromTo(op.from, op.to) : translation(op.from ?? v(0, 0))
      return d
    }
    case 'rotate': {
      const c = op.from ?? v(0, 0)
      return rotationAffine(op.degrees ?? 90, c)
    }
    case 'reflect': {
      const a = op.from ?? v(0, 0)
      const b = op.to ?? v(1, 0)
      if (dist(a, b) < 1e-9) return null
      return reflectionAffine(a, b)
    }
    case 'pointReflect':
      return pointReflectionAffine(op.from ?? v(0, 0))
    case 'homothety':
      return homothetyAffine(op.from ?? v(0, 0), op.factor ?? 2)
    case 'scale':
      return scaleAffine(op.from ?? v(0, 0), op.factor ?? 2, op.factorY ?? 0.5)
    case 'glide': {
      const a = op.from ?? v(0, 0)
      const b = op.to ?? v(1, 0)
      if (dist(a, b) < 1e-9) return null
      return glideReflection(a, b, op.glide ?? 1)
    }
  }
}

/* ───────────────────── وضعیت کارتابل ───────────────────── */

/**
 * وضعیت کارتابل.
 *
 * `stack` تبدیل‌هایی است که تا اینجا اعمال شده‌اند، به ترتیب. ترکیب
 * همیشه از آخرین عضو به اولین اعمال می‌شود (قاعدهٔ طبیعی «صف»).
 */
export type LabState = {
  /** شکل آغازین، دست‌نخورده */
  seed: Scene
  /** تبدیل‌هایی که در صف‌اند */
  stack: LabOp[]
  /** آیا نتیجه معکوس شود؟ (وارون کل صف) */
  inverted: boolean
}

export function labState(seed: Scene): LabState {
  return { seed, stack: [], inverted: false }
}

/** کل ماتریس صف، به ترتیب اعمال. */
export function matrixOf(state: LabState): Affine | null {
  let m = IDENTITY
  for (const op of state.stack) {
    const a = affineOf(op)
    if (!a) return null
    m = compose(a, m)
  }
  if (state.inverted) {
    const inv = invertAffine(m)
    return inv ?? null
  }
  return m
}

/** افزودن یک کارت به صف. */
export function pushOp(state: LabState, op: LabOp): LabState {
  return { ...state, stack: [...state.stack, op] }
}

/** برداشتن آخرین کارت. */
export function popOp(state: LabState): LabState {
  return { ...state, stack: state.stack.slice(0, -1) }
}

/** پاک‌کردن صف. */
export function clearOps(state: LabState): LabState {
  return { ...state, stack: [], inverted: false }
}

/** برگرداندن نتیجه (وارون کل صف). */
export function toggleInvert(state: LabState): LabState {
  return { ...state, inverted: !state.inverted }
}

/* ───────────────────── اعمال روی صحنه ───────────────────── */

/**
 * اعمال ماتریس روی صحنه.
 *
 * فقط نقطه‌های *آزاد* جابه‌جا می‌شوند؛ اشیای وابسته با همان تعریفشان
 * دوباره ساخته می‌شوند و خودشان به‌روز می‌شوند. این تصمیم مهم است:
 * اگر اشیای وابسته را هم دستکاری کنیم، ساخت‌های هندسی می‌شکنند.
 * برای نمایش «تصویر» یک شکل، بهتر است یک کلون از شکل ساخته شود.
 */
export function applyMatrixToScene(scene: Scene, m: Affine): Scene {
  return {
    ...scene,
    entities: scene.entities.map((e) =>
      e.point?.kind === 'free' ? { ...e, point: { kind: 'free', at: applyAffine(m, e.point.at) } } : e,
    ),
  }
}

/**
 * ساخت کلونِ تصویر: هر نقطهٔ آزاد یک نقطهٔ تازه می‌گیرد و هر شیء،
 * شیء متناظر. برچسب‌ها پسوند «′» می‌گیرند، مثل کتاب درسی.
 */
export function imageScene(scene: Scene, m: Affine, suffix = '′'): Scene {
  const out: Scene = emptyScene()
  const labelMap = new Map<string, string>()
  const taken = new Set(scene.entities.map((e) => e.label))

  const fresh = (base: string): string => {
    let name = base + suffix
    let i = 2
    while (taken.has(name)) name = `${base}${suffix}${i++}`
    taken.add(name)
    return name
  }

  const clone: Scene = { ...out, sliders: { ...scene.sliders }, entities: [] }
  for (const e of scene.entities) {
    if (e.point?.kind === 'free') {
      const label = fresh(e.label)
      labelMap.set(e.id, `p-${label}`)
      clone.entities.push({
        ...e,
        id: `p-${label}`,
        label,
        point: { kind: 'free', at: applyAffine(m, e.point.at) },
        definition: `${e.label}${suffix}`,
        style: { ...e.style, color: e.style?.color ?? 'orange' },
      })
    }
  }
  for (const e of scene.entities) {
    if (!e.object) continue
    const label = fresh(e.label)
    const spec = remapObj(e.object, labelMap)
    if (!spec) continue
    clone.entities.push({ ...e, id: `o-${label}`, label, object: spec, definition: `${e.label}${suffix}` })
  }
  /* نقطه‌های وابسته هم اگر رأس‌هایشان کلون شده باشند، کلون می‌شوند */
  for (const e of scene.entities) {
    if (!e.point || e.point.kind === 'free') continue
    const label = fresh(e.label)
    const spec = remapPoint(e.point, labelMap)
    if (!spec) continue
    clone.entities.push({ ...e, id: `p-${label}`, label, point: spec, definition: `${e.label}${suffix}` })
  }
  return clone
}

type PointSpecLike = NonNullable<Scene['entities'][number]['point']>
type ObjSpecLike = NonNullable<Scene['entities'][number]['object']>

/** بازنویسی ارجاع‌های یک نقطه با نقشهٔ برچسب‌ها. */
function remapPoint(spec: PointSpecLike, map: Map<string, string>): PointSpecLike | null {
  switch (spec.kind) {
    case 'midpoint':
      if (!map.has(spec.a) || !map.has(spec.b)) return null
      return { ...spec, a: map.get(spec.a)!, b: map.get(spec.b)! }
    case 'intersect':
      if (!map.has(spec.a) || !map.has(spec.b)) return null
      return { ...spec, a: map.get(spec.a)!, b: map.get(spec.b)! }
    case 'foot':
      if (!map.has(spec.p) || !map.has(spec.line)) return null
      return { ...spec, p: map.get(spec.p)!, line: map.get(spec.line)! }
    case 'circumcenter':
    case 'incenter':
    case 'centroid':
    case 'orthocenter':
    case 'bisector':
      if (!map.has(spec.a) || !map.has(spec.b) || !map.has(spec.c)) return null
      return { ...spec, a: map.get(spec.a)!, b: map.get(spec.b)!, c: map.get(spec.c)! }
    case 'reflectLine':
      if (!map.has(spec.p) || !map.has(spec.line)) return null
      return { ...spec, p: map.get(spec.p)!, line: map.get(spec.line)! }
    case 'reflectPoint':
      if (!map.has(spec.p) || !map.has(spec.c)) return null
      return { ...spec, p: map.get(spec.p)!, c: map.get(spec.c)! }
    case 'on':
      if (!map.has(spec.obj)) return null
      return { ...spec, obj: map.get(spec.obj)! }
    default:
      return null
  }
}

/** بازنویسی ارجاع‌های یک شیء با نقشهٔ برچسب‌ها. */
function remapObj(spec: ObjSpecLike, map: Map<string, string>): ObjSpecLike | null {
  switch (spec.kind) {
    case 'segment':
    case 'line':
    case 'ray':
    case 'vector':
      if (!map.has(spec.a) || !map.has(spec.b)) return null
      return { ...spec, a: map.get(spec.a)!, b: map.get(spec.b)! }
    case 'circle':
      if (!map.has(spec.center)) return null
      if (spec.through !== undefined) {
        if (!map.has(spec.through)) return null
        return { ...spec, center: map.get(spec.center)!, through: map.get(spec.through)! }
      }
      return { ...spec, center: map.get(spec.center)! }
    case 'circleTriple':
      if (!map.has(spec.a) || !map.has(spec.b) || !map.has(spec.c)) return null
      return { ...spec, a: map.get(spec.a)!, b: map.get(spec.b)!, c: map.get(spec.c)! }
    case 'polygon':
      if (!spec.pts.every((p) => map.has(p))) return null
      return { ...spec, pts: spec.pts.map((p) => map.get(p)!) }
    case 'perpendicular':
    case 'parallel':
      if (!map.has(spec.through) || !map.has(spec.line)) return null
      return { ...spec, through: map.get(spec.through)!, line: map.get(spec.line)! }
    case 'ellipse':
      if (!map.has(spec.center)) return null
      return { ...spec, center: map.get(spec.center)! }
    default:
      return null
  }
}

/* ───────────────────── خواندن نتیجه ───────────────────── */

/** توصیف کامل تبدیل فعلی، برای پنل. */
export type LabReport = {
  kind: TransformKind
  title: string
  matrix: Affine | null
  /** ضریب مقیاس (۱ یعنی طول‌نگه‌دار) */
  scale: number
  /** دترمینان: منفی یعنی جهت برمی‌گردد */
  det: number
  /** آیا طول‌ها می‌مانند؟ */
  lengthKept: boolean
  /** آیا زاویه‌ها می‌مانند؟ */
  angleKept: boolean
  /** آیا مساحت می‌ماند؟ */
  areaKept: boolean
  /** نقطهٔ ثابت، اگر باشد */
  fixed: Vec | null
  /** مرتبه: چند بار تکرار تا همانی شود (۰ = بی‌نهایت) */
  order: number
  /** آیا آینه است؟ */
  mirror: boolean
}

export function reportOf(state: LabState): LabReport | null {
  const m = matrixOf(state)
  if (!m) return null
  const kind = classifyAffine(m)
  const check = verifyTransform(m)
  const scale = scaleOf(m)
  const det = detAffine(m)
  return {
    kind,
    title: transformTitle(kind),
    matrix: m,
    scale,
    det,
    lengthKept: check.lengthKept,
    angleKept: check.angleKept,
    areaKept: Math.abs(check.areaRatio - 1) < 1e-9,
    fixed: fixedPoint(m),
    order: orderOfAffine(m),
    mirror: isReflection(m),
  }
}

/** نمایش ماتریس به‌صورت دو سطر، برای جدول پنل. */
export function matrixRows(m: Affine): [string, string, string][] {
  const f = (x: number) => (Math.abs(x) < 1e-9 ? '۰' : x.toLocaleString('fa-IR', { maximumFractionDigits: 3 }))
  return [
    [f(m.a), f(m.b), f(m.tx)],
    [f(m.c), f(m.d), f(m.ty)],
  ]
}

/** آیا صف خالی است؟ */
export function isEmpty(state: LabState): boolean {
  return state.stack.length === 0
}

/** آیا تبدیل فعلی همانی است؟ */
export function isIdentityState(state: LabState): boolean {
  const m = matrixOf(state)
  return Boolean(m && sameAffine(m, IDENTITY))
}

/** شمار تکرارهای لازم تا شکل به جای اول برگردد (برای دکمهٔ «تکرار»). */
export function repeatCount(state: LabState): number {
  const m = matrixOf(state)
  if (!m) return 0
  return orderOfAffine(m, 12)
}

/**
 * تکرار تبدیل به تعداد داده‌شده، برای «چرخش ۱۲۰° سه بار = خودش».
 * خروجی: صحنه پس از هر بار، برای نمایش مرحله‌ای.
 */
export function repeatSteps(scene: Scene, m: Affine, times: number): Scene[] {
  const out: Scene[] = []
  let cur = scene
  for (let i = 0; i < times; i++) {
    const next = applyMatrixToScene(cur, m)
    out.push(next)
    cur = next
  }
  return out
}

/** توان ماتریس در چند گام، به‌صورت فهرست (برای نمایش تدریجی). */
export function powerChain(m: Affine, times: number): Affine[] {
  const out: Affine[] = []
  for (let i = 1; i <= times; i++) out.push(powerAffine(m, i))
  return out
}

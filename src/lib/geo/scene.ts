/**
 * ─────────────────── موتور ساخت هندسی ───────────────────
 * مدل کامل تخته: نقطه‌های آزاد و وابسته، خط و پاره‌خط و پرتو و بردار،
 * چندضلعی، دایره، بیضی، سهمی، هذلولی، نمودار تابع، اندازه‌گیری، متن،
 * اسلایدر، تبدیل‌ها و تقاطع.
 *
 * اصول:
 *   ۱) هر شیء «تعریف» دارد، نه مقدار ثابت. مقدار با `evaluate` ساخته
 *      می‌شود، پس با جابه‌جایی والدها همه‌چیز تازه می‌شود.
 *   ۲) حل به‌شکل تکرار تا ثبات انجام می‌شود (چند گذر)، چون ممکن است
 *      نقطه به شیئی وابسته باشد که خودش به نقطه وابسته است.
 *   ۳) خطای هر شیء جدا نگه داشته می‌شود (`errors`) و بقیهٔ صحنه سالم
 *      می‌ماند؛ هیچ‌وقت شکل نیمه‌کاره به‌جای خطا نشان داده نمی‌شود.
 *   ۴) هیچ eval و هیچ تابع پویا اجرا نمی‌شود؛ عبارت‌ها با مفسر امن
 *      `expr.ts` ارزیابی می‌شوند.
 * ────────────────────────────────────────────────────────
 */

import {
  add,
  angleAt,
  circumcenter,
  dist,
  distToLine,
  footOfPerp,
  incenter,
  lineIntersect,
  mid,
  mul,
  norm,
  polygonArea,
  rad,
  rotate,
  sub,
} from './vec'
import { angleBisectorPoint, circumradius, orthocenter } from './predicates'
import type { Vec } from './vec'
import { evaluate, parse } from './expr'
import { conicFromFivePoints, conicPath } from './conics'

export type Id = string

export type Color = 'brand' | 'accent' | 'muted' | 'danger' | 'ok' | 'purple' | 'orange'

export type Style = {
  color?: Color
  dashed?: boolean
  hidden?: boolean
  /** ضخامت قلم بر حسب پیکسل؛ پیش‌فرض ۲٫۲ */
  thickness?: number
  /** شفافیت ۰ تا ۱ */
  opacity?: number
  /** پرشدگی چندضلعی ۰ تا ۱؛ undefined یعنی پیش‌فرض */
  fill?: number
  labelVisible?: boolean
}

/** مقدار عددی: ثابت، ارجاع به متغیر، یا عبارت. */
export type NumRef = number | { ref: string } | { expr: string }

export type Slider = {
  value: number
  min: number
  max: number
  step: number
  label: string
  animate?: boolean
}

export type PointSpec =
  /** نقطهٔ آزاد با مختصات، کشیدنی. */
  | { kind: 'free'; at: Vec }
  /** نقطهٔ مقید روی یک شیء (پاره‌خط/خط/دایره/تابع) با پارامتر ۰..۱ یا زاویه. */
  | { kind: 'on'; obj: Id; t: number }
  /** وسط دو نقطه. */
  | { kind: 'midpoint'; a: Id; b: Id }
  /** تقاطع دو شیء؛ which = ۰ یا ۱. */
  | { kind: 'intersect'; a: Id; b: Id; which: 0 | 1 }
  /** پای عمود از نقطه بر خط. */
  | { kind: 'foot'; p: Id; line: Id }
  /** مرکز دایرهٔ محیطی. */
  | { kind: 'circumcenter'; a: Id; b: Id; c: Id }
  /** مرکز دایرهٔ محاطی. */
  | { kind: 'incenter'; a: Id; b: Id; c: Id }
  /** مرکز ثقل. */
  | { kind: 'centroid'; a: Id; b: Id; c: Id }
  /** مرکز ارتفاع‌ها (مرکز عمودها). */
  | { kind: 'orthocenter'; a: Id; b: Id; c: Id }
  /** نقطهٔ روی نیمساز زاویهٔ ABC، به فاصلهٔ یک واحد از رأس. */
  | { kind: 'bisector'; a: Id; b: Id; c: Id }
  /** تصویر نسبت به خط. */
  | { kind: 'reflectLine'; p: Id; line: Id }
  /** تصویر نسبت به نقطه. */
  | { kind: 'reflectPoint'; p: Id; c: Id }
  /** دوران حول مرکز. */
  | { kind: 'rotate'; p: Id; angle: NumRef; c: Id }
  /** انتقال با بردار. */
  | { kind: 'translate'; p: Id; vec: Id }
  /** تجانس از مرکز با نسبت. */
  | { kind: 'dilate'; p: Id; k: NumRef; c: Id }
  /** نقطهٔ روی مسیر تابع: x داده‌شده. */
  | { kind: 'onFunction'; fn: Id; x: number }

export type ObjSpec =
  | { kind: 'segment' | 'line' | 'ray' | 'vector'; a: Id; b: Id }
  /** خط عمود از یک نقطه بر یک خط */
  | { kind: 'perpendicular'; through: Id; line: Id }
  /** خط موازی با یک خط از یک نقطه */
  | { kind: 'parallel'; through: Id; line: Id }
  | { kind: 'polygon'; pts: Id[] }
  | { kind: 'circle'; center: Id; through?: Id; radius?: NumRef }
  /** دایرهٔ گذرنده از سه نقطه: محیطی، یا محاطی (inner). */
  | { kind: 'circleTriple'; a: Id; b: Id; c: Id; inner?: boolean }
  | { kind: 'ellipse'; center: Id; rx: NumRef; ry: NumRef }
  | { kind: 'parabola'; focus: Id; directrix: Id }
  | { kind: 'hyperbola'; center: Id; a: NumRef; b: NumRef }
  /** مخروطی از پنج نقطه (یا دایره از سه نقطه) */
  | { kind: 'conic'; pts: Id[] }
  | { kind: 'function'; expr: string; from?: number; to?: number }
  | { kind: 'measure'; m: MeasureSpec }
  | { kind: 'text'; text: string; at: Id; offset?: Vec }

export type MeasureSpec =
  | { kind: 'distance'; a: Id; b: Id }
  | { kind: 'angle'; a: Id; b: Id; c: Id }
  | { kind: 'area'; obj: Id }
  | { kind: 'perimeter'; obj: Id }
  | { kind: 'slope'; obj: Id }
  | { kind: 'radius'; obj: Id }
  | { kind: 'equation'; obj: Id }

export type Entity = {
  id: Id
  label: string
  /** تعریف نقطه یا شیء؛ یکی از دو حالت */
  point?: PointSpec
  object?: ObjSpec
  style?: Style
  /** لایه: ۰ = پایین، بزرگ‌تر = بالاتر */
  layer?: number
  /** توضیح ساخت، برای پنال جبر */
  definition?: string
  /** جابه‌جایی برچسب اندازه نسبت به جای پیش‌فرض (واحد جهان) */
  labelOffset?: { dx: number; dy: number }
}

export type Scene = {
  entities: Entity[]
  sliders: Record<string, Slider>
  /** متن آزاد برای پیام‌ها */
  version: 1
}

/* ───────────────────── ارزیابی ───────────────────── */

export type EvalPoint = { at: Vec; label: string; free: boolean; missing?: boolean }

export type EvalObject = {
  id: Id
  spec: ObjSpec
  label: string
  /** مسیر رسم/تقاطع: نقطه‌های نمونه (برای منحنی چندگانه) */
  path: Vec[][]
  /** مقدارهای اندازه‌گیری، اگر اندازه باشد */
  value?: string
  raw?: number
  kind: MeasureSpec['kind'] | ObjSpec['kind']
  style?: Style
  layer: number
  definition?: string
}

export type Evaluated = {
  points: Record<Id, EvalPoint>
  objects: EvalObject[]
  numbers: Record<string, number>
  errors: Record<Id, string>
}

const EMPTY: Scene = { entities: [], sliders: {}, version: 1 }

export function emptyScene(): Scene {
  return { entities: [], sliders: {}, version: 1 }
}

export function num(_scene: Scene, numbers: Record<string, number>, n: NumRef | undefined): number {
  if (n === undefined) return NaN
  if (typeof n === 'number') return n
  if ('ref' in n) return numbers[n.ref] ?? NaN
  const parsed = parse(n.expr)
  if (parsed.error || !parsed.node) return NaN
  return evaluate(parsed.node, numbers)
}

/** ساخت شیء از روی تعریف، با دادن نقاط حل‌شده و مسیر اشیا. */
function evalNumbers(scene: Scene): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [name, s] of Object.entries(scene.sliders)) out[name] = s.value
  /* عبارت‌ها ممکن است به هم وابسته باشند؛ چند گذر تا ثبات. */
  for (let pass = 0; pass < 6; pass++) {
    let changed = false
    for (const ent of scene.entities) {
      const m = /^([a-zA-Z_][a-zA-Z_0-9]*)\s*=\s*(.+)$/.exec(ent.definition ?? '')
      if (!m) continue
      if (scene.sliders[m[1]]) continue
      const parsed = parse(m[2])
      if (!parsed.node) continue
      const val = evaluate(parsed.node, out)
      if (Number.isFinite(val) && out[m[1]] !== val) {
        out[m[1]] = val
        changed = true
      }
    }
    if (!changed) break
  }
  return out
}

export function evaluateScene(scene: Scene): Evaluated {
  const numbers = evalNumbers(scene)
  const points: Record<Id, EvalPoint> = {}
  const errors: Record<Id, string> = {}
  const pointEnts = scene.entities.filter((e) => e.point)
  const objEnts = scene.entities.filter((e) => e.object)

  /* مسیر اشیا برای تقاطع/مقیدکردن؛ به‌تدریج پر می‌شود. */
  let objectPaths: Record<Id, Vec[][]> = {}
  const objValue = new Map<Id, EvalObject>()

  const tryObject = (ent: Entity): boolean => {
    if (!ent.object) return false
    const spec = ent.object
    const P = (id: Id) => points[id]?.at
    const pathOf = (id: Id) => objectPaths[id]
    const need = (ids: (Id | undefined)[]): boolean => ids.every((id) => !id || P(id))

    switch (spec.kind) {
      case 'segment':
      case 'line':
      case 'ray':
      case 'vector': {
        if (!need([spec.a, spec.b])) return false
        const A = P(spec.a)!
        const B = P(spec.b)!
        let path: Vec[][]
        if (spec.kind === 'segment') path = [[A, B]]
        else if (spec.kind === 'ray') path = [[A, add(A, mul(norm(sub(B, A)), 4000))]]
        else path = [[add(A, mul(norm(sub(A, B)), 4000)), add(B, mul(norm(sub(B, A)), 4000))]]
        objectPaths[ent.id] = path
        /* برای خط/پاره‌خط: خط نامتناهی برای تقاطع */
        objValue.set(ent.id, { ...baseObj(ent, spec), path })
        return true
      }
      case 'perpendicular':
      case 'parallel': {
        if (!need([spec.through])) return false
        const P0 = P(spec.through)!
        const linePath = pathOf(spec.line)
        if (!linePath || !linePath[0] || linePath[0].length < 2) return false
        const [la, lb] = linePath[0]
        const dir = norm(sub(lb, la))
        const u = spec.kind === 'perpendicular' ? { x: -dir.y, y: dir.x } : dir
        const path = [[add(P0, mul(u, -4000)), add(P0, mul(u, 4000))]]
        objectPaths[ent.id] = path
        objValue.set(ent.id, { ...baseObj(ent, spec), path })
        return true
      }
      case 'polygon': {
        if (!need(spec.pts)) return false
        const pts = spec.pts.map((id) => P(id)!)
        objectPaths[ent.id] = [[...pts, pts[0]]]
        objValue.set(ent.id, { ...baseObj(ent, spec), path: [[...pts, pts[0]]] })
        return true
      }
      case 'circle': {
        if (!need([spec.center])) return false
        const C = P(spec.center)!
        const r = spec.through ? (P(spec.through) ? dist(C, P(spec.through)!) : NaN) : num(scene, numbers, spec.radius)
        if (!Number.isFinite(r) || r <= 0) return false
        objectPaths[ent.id] = [circlePath(C, r)]
        objValue.set(ent.id, { ...baseObj(ent, spec), path: [circlePath(C, r)], raw: r })
        return true
      }
      case 'circleTriple': {
        if (!need([spec.a, spec.b, spec.c])) return false
        const A3 = P(spec.a)!
        const B3 = P(spec.b)!
        const C3 = P(spec.c)!
        const center = spec.inner ? incenter(A3, B3, C3) : circumcenter(A3, B3, C3)
        if (!center) return false
        /* مساحت = |ضرب خارجی| ÷ ۲ ؛ شعاع محاطی = ۲·مساحت ÷ محیط */
        const area2 = Math.abs((B3.x - A3.x) * (C3.y - A3.y) - (C3.x - A3.x) * (B3.y - A3.y))
        const per = dist(A3, B3) + dist(B3, C3) + dist(C3, A3)
        const r = spec.inner ? (per < 1e-12 ? NaN : area2 / per) : circumradius(A3, B3, C3)
        if (!Number.isFinite(r) || r <= 0) return false
        const path = [circlePath(center, r)]
        objectPaths[ent.id] = path
        objValue.set(ent.id, { ...baseObj(ent, spec), path, raw: r })
        return true
      }
      case 'ellipse': {
        if (!need([spec.center])) return false
        const C = P(spec.center)!
        const rx = num(scene, numbers, spec.rx)
        const ry = num(scene, numbers, spec.ry)
        if (!(rx > 0) || !(ry > 0)) return false
        const p = ellipsePath(C, rx, ry)
        objectPaths[ent.id] = [p]
        objValue.set(ent.id, { ...baseObj(ent, spec), path: [p] })
        return true
      }
      case 'parabola': {
        if (!need([spec.focus])) return false
        const F = P(spec.focus)!
        const linePath = pathOf(spec.directrix)
        if (!linePath || !linePath[0] || linePath[0].length < 2) return false
        const [a, b] = linePath[0]
        const d = distToLine(F, a, b)
        const dir = norm(sub(b, a))
        const n = { x: -dir.y, y: dir.x }
        /* رأس: وسط فاصلهٔ کانون تا خط */
        const foot = footOfPerp(F, a, b)
        const vertex = mid(F, foot)
        const pts: Vec[] = []
        for (let i = -60; i <= 60; i++) {
          const u = i * 3
          const w = (u * u) / (4 * Math.max(d, 1e-6))
          pts.push(add(vertex, add(mul(dir, u), mul(n, w))))
        }
        objectPaths[ent.id] = [pts]
        objValue.set(ent.id, { ...baseObj(ent, spec), path: [pts] })
        return true
      }
      case 'hyperbola': {
        if (!need([spec.center])) return false
        const C = P(spec.center)!
        const A = num(scene, numbers, spec.a)
        const B = num(scene, numbers, spec.b)
        if (!(A > 0) || !(B > 0)) return false
        const branch = (sgn: number) => {
          const pts: Vec[] = []
          for (let t = -2.6; t <= 2.6; t += 0.05) {
            pts.push({ x: C.x + sgn * A * Math.cosh(t), y: C.y + B * Math.sinh(t) })
          }
          return pts
        }
        const paths = [branch(1), branch(-1)]
        objectPaths[ent.id] = paths
        objValue.set(ent.id, { ...baseObj(ent, spec), path: paths })
        return true
      }
      case 'conic': {
        if (!need(spec.pts)) return false
        const pts = spec.pts.map((id) => P(id)!)
        const k = pts.length >= 5 ? conicFromFivePoints(pts.slice(0, 5)) : null
        if (!k) return false
        const path = conicPath(k, 16)
        if (!path.length) return false
        objectPaths[ent.id] = path
        objValue.set(ent.id, { ...baseObj(ent, spec), path })
        return true
      }
      case 'function': {
        const parsed = parse(spec.expr)
        if (!parsed.node) return false
        const from = spec.from ?? -12
        const to = spec.to ?? 12
        const pts: Vec[] = []
        const steps = 900
        for (let i = 0; i <= steps; i++) {
          const x = from + ((to - from) * i) / steps
          const y = evaluate(parsed.node, { ...numbers, x })
          if (Number.isFinite(y)) pts.push({ x, y })
          else pts.push({ x, y: NaN })
        }
        const clean = splitNaN(pts)
        objectPaths[ent.id] = clean
        objValue.set(ent.id, { ...baseObj(ent, spec), path: clean })
        return true
      }
      case 'text': {
        if (!need([spec.at])) return false
        const P0 = P(spec.at)!
        objectPaths[ent.id] = [[P0]]
        objValue.set(ent.id, { ...baseObj(ent, spec), path: [[P0]] })
        return true
      }
      case 'measure':
        return false
    }
  }

  /* گذرهای تکراری: نقطه‌ها و اشیا به هم وابسته‌اند */
  const MAXPASS = 8
  for (let pass = 0; pass < MAXPASS; pass++) {
    let progress = false
    for (const ent of pointEnts) {
      if (points[ent.id]) continue
      const p = tryPoint(ent, points, objectPaths, numbers, scene)
      if (p) {
        points[ent.id] = p
        progress = true
      }
    }
    for (const ent of objEnts) {
      if (objValue.has(ent.id)) continue
      if (tryObject(ent)) progress = true
    }
    if (!progress) break
  }

  /* اندازه‌گیری‌ها بعد از همه (چون به اشیا وابسته‌اند) */
  for (const ent of objEnts) {
    const spec = ent.object
    if (!spec || spec.kind !== 'measure') continue
    const m = evalMeasure(ent, spec.m, points, objectPaths, scene)
    if (m) objValue.set(ent.id, m)
  }

  /* خطاها */
  for (const ent of scene.entities) {
    const solved = ent.point ? points[ent.id] : objValue.get(ent.id)
    if (!solved) {
      errors[ent.id] = ent.point ? 'این نقطه ساخته نشد (وابستگی حل نشد یا شکل تباهیده است)' : 'این شیء ساخته نشد'
    }
  }

  const objects = scene.entities
    .filter((e) => objValue.has(e.id))
    .map((e) => objValue.get(e.id)!)
    .sort((a, b) => (a.layer ?? 0) - (b.layer ?? 0))

  return { points, objects, numbers, errors }
}

function baseObj(ent: Entity, spec: ObjSpec): EvalObject {
  return {
    id: ent.id,
    spec,
    label: ent.label,
    path: [],
    kind: spec.kind,
    style: ent.style,
    layer: ent.layer ?? 0,
    definition: ent.definition,
  }
}

function circlePath(c: Vec, r: number): Vec[] {
  const pts: Vec[] = []
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2
    pts.push({ x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) })
  }
  return pts
}

function ellipsePath(c: Vec, rx: number, ry: number): Vec[] {
  const pts: Vec[] = []
  for (let i = 0; i <= 140; i++) {
    const t = (i / 140) * Math.PI * 2
    pts.push({ x: c.x + rx * Math.cos(t), y: c.y + ry * Math.sin(t) })
  }
  return pts
}

function splitNaN(pts: Vec[]): Vec[][] {
  const out: Vec[][] = []
  let cur: Vec[] = []
  for (const p of pts) {
    if (Number.isFinite(p.y) && Math.abs(p.y) < 1e5) cur.push(p)
    else if (cur.length) {
      out.push(cur)
      cur = []
    }
  }
  if (cur.length) out.push(cur)
  return out
}

/* ───────────────────── نقطه‌ها ───────────────────── */

function tryPoint(
  ent: Entity,
  points: Record<Id, EvalPoint>,
  paths: Record<Id, Vec[][]>,
  numbers: Record<string, number>,
  scene: Scene,
): EvalPoint | null {
  const spec = ent.point!
  const P = (id: Id) => points[id]?.at
  const label = ent.label
  const y = (at: Vec, free = false): EvalPoint => ({ at, label, free })

  switch (spec.kind) {
    case 'free':
      return y(spec.at, true)
    case 'midpoint': {
      const a = P(spec.a)
      const b = P(spec.b)
      return a && b ? y(mid(a, b)) : null
    }
    case 'on': {
      const path = paths[spec.obj]
      if (!path || !path.length) return null
      const at = pointOnPaths(path, spec.t)
      return at ? y(at) : null
    }
    case 'onFunction': {
      const path = paths[spec.fn]
      if (!path) return null
      const parsed = (() => {
        const obj = scene.entities.find((e) => e.id === spec.fn)
        if (!obj?.object || obj.object.kind !== 'function') return null
        return parse(obj.object.expr)
      })()
      if (!parsed?.node) return null
      const yy = evaluate(parsed.node, { ...numbers, x: spec.x })
      return Number.isFinite(yy) ? y({ x: spec.x, y: yy }) : null
    }
    case 'intersect': {
      const A = paths[spec.a]
      const B = paths[spec.b]
      if (!A || !B) return null
      const hits = intersectPaths(A, B)
      const p = hits[spec.which] ?? hits[0]
      return p ? y(p) : null
    }
    case 'foot': {
      const p = P(spec.p)
      const line = paths[spec.line]
      if (!p || !line || !line[0] || line[0].length < 2) return null
      const [a, b] = line[0]
      return y(footOfPerp(p, a, b))
    }
    case 'circumcenter': {
      const a = P(spec.a)
      const b = P(spec.b)
      const c = P(spec.c)
      const o = a && b && c ? circumcenter(a, b, c) : null
      return o ? y(o) : null
    }
    case 'incenter': {
      const a = P(spec.a)
      const b = P(spec.b)
      const c = P(spec.c)
      const o = a && b && c ? incenter(a, b, c) : null
      return o ? y(o) : null
    }
    case 'centroid': {
      const a = P(spec.a)
      const b = P(spec.b)
      const c = P(spec.c)
      return a && b && c ? y({ x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }) : null
    }
    case 'orthocenter': {
      const a = P(spec.a)
      const b = P(spec.b)
      const c = P(spec.c)
      const o = a && b && c ? orthocenter(a, b, c) : null
      return o ? y(o) : null
    }
    case 'bisector': {
      const a = P(spec.a)
      const b = P(spec.b)
      const c = P(spec.c)
      if (!a || !b || !c) return null
      const d = angleBisectorPoint(a, b, c)
      return d ? y(d) : null
    }
    case 'reflectLine': {
      const p = P(spec.p)
      const line = paths[spec.line]
      if (!p || !line || !line[0] || line[0].length < 2) return null
      const [a, b] = line[0]
      const f = footOfPerp(p, a, b)
      return y(sub(mul(f, 2), p))
    }
    case 'reflectPoint': {
      const p = P(spec.p)
      const c = P(spec.c)
      return p && c ? y(sub(mul(c, 2), p)) : null
    }
    case 'rotate': {
      const p = P(spec.p)
      const c = P(spec.c)
      const ang = num(scene, numbers, spec.angle)
      return p && c && Number.isFinite(ang) ? y(rotate(p, ang, c)) : null
    }
    case 'translate': {
      const p = P(spec.p)
      const vec = paths[spec.vec]
      if (!p || !vec || !vec[0] || vec[0].length < 2) return null
      const [a, b] = vec[0]
      return y(add(p, sub(b, a)))
    }
    case 'dilate': {
      const p = P(spec.p)
      const c = P(spec.c)
      const k = num(scene, numbers, spec.k)
      if (!p || !c || !Number.isFinite(k)) return null
      return y(add(c, mul(sub(p, c), k)))
    }
  }
}

/** نقطه روی مسیرها با پارامتر ۰..۱ (دایره: زاویه). */
function pointOnPaths(path: Vec[][], t: number): Vec | null {
  const flat = path[0]
  if (!flat || flat.length === 0) return null
  const closed = flat.length > 2 && dist(flat[0], flat[flat.length - 1]) < 1e-6
  if (closed) {
    const ang = t * Math.PI * 2
    return circlePointFrom(flat, ang)
  }
  const segs = flat.length - 1
  if (segs < 1) return flat[0]
  const u = Math.max(0, Math.min(1, t)) * segs
  const i = Math.min(segs - 1, Math.floor(u))
  const f = u - i
  return add(flat[i], mul(sub(flat[i + 1], flat[i]), f))
}

function circlePointFrom(path: Vec[], ang: number): Vec {
  let cx = 0
  let cy = 0
  for (const p of path) {
    cx += p.x
    cy += p.y
  }
  cx /= path.length
  cy /= path.length
  const r = dist({ x: cx, y: cy }, path[0])
  return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) }
}

/** تقاطع دو مسیر (چندخطی شکسته)؛ خروجی مرتب. */
export function intersectPaths(A: Vec[][], B: Vec[][]): Vec[] {
  const out: Vec[] = []
  for (const pa of A) {
    for (let i = 0; i < pa.length - 1; i++) {
      for (const pb of B) {
        for (let j = 0; j < pb.length - 1; j++) {
          const hit = segIntersect(pa[i], pa[i + 1], pb[j], pb[j + 1])
          if (hit && !out.some((q) => dist(q, hit) < 1e-6)) out.push(hit)
        }
      }
    }
  }
  return out
}

function segIntersect(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Vec | null {
  const p = lineIntersect(a1, a2, b1, b2)
  if (!p) return null
  const within = (p: Vec, a: Vec, b: Vec) => {
    const d = dist(a, b)
    return dist(a, p) <= d + 1e-6 && dist(b, p) <= d + 1e-6
  }
  return within(p, a1, a2) && within(p, b1, b2) ? p : null
}

/* ───────────────────── اندازه‌گیری ───────────────────── */

function evalMeasure(
  ent: Entity,
  m: MeasureSpec,
  points: Record<Id, EvalPoint>,
  paths: Record<Id, Vec[][]>,
  scene: Scene,
): EvalObject | null {
  const base = baseObj(ent, { kind: 'measure', m: m } as ObjSpec)
  const P = (id: Id) => points[id]?.at
  const fa = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 2 })

  switch (m.kind) {
    case 'distance': {
      const a = P(m.a)
      const b = P(m.b)
      if (!a || !b) return null
      const d = dist(a, b)
      return { ...base, kind: 'measure', path: [[a, b]], value: fa(d), raw: d }
    }
    case 'angle': {
      const a = P(m.a)
      const b = P(m.b)
      const c = P(m.c)
      if (!a || !b || !c) return null
      const d = angleAt(a, b, c)
      return { ...base, kind: 'measure', path: [[b]], value: `${fa(d)}°`, raw: d }
    }
    case 'area': {
      const path = paths[m.obj]
      if (!path || !path[0]) return null
      const pts = path[0]
      const a = polygonArea(pts)
      return { ...base, kind: 'measure', path: [[centroidOf(pts)]], value: fa(a), raw: a }
    }
    case 'perimeter': {
      const path = paths[m.obj]
      if (!path || !path[0]) return null
      let s = 0
      const pts = path[0]
      for (let i = 0; i < pts.length - 1; i++) s += dist(pts[i], pts[i + 1])
      return { ...base, kind: 'measure', path: [[pts[0]]], value: fa(s), raw: s }
    }
    case 'slope': {
      const path = paths[m.obj]
      if (!path || !path[0] || path[0].length < 2) return null
      const [a, b] = [path[0][0], path[0][path[0].length - 1]]
      const s = Math.abs(b.x - a.x) < 1e-9 ? Infinity : (b.y - a.y) / (b.x - a.x)
      return { ...base, kind: 'measure', path: [[a]], value: Number.isFinite(s) ? fa(s) : 'تعریف‌نشده', raw: s }
    }
    case 'radius': {
      const path = paths[m.obj]
      if (!path || !path[0]) return null
      const c = centroidOf(path[0])
      const r = dist(c, path[0][0])
      return { ...base, kind: 'measure', path: [[c]], value: fa(r), raw: r }
    }
    case 'equation': {
      const obj = scene.entities.find((e) => e.id === m.obj)
      const path = paths[m.obj]
      if (!obj || !path || !path[0] || path[0].length < 2) return null
      const [a, b] = [path[0][0], path[0][path[0].length - 1]]
      const A = b.y - a.y
      const B = a.x - b.x
      const C = -(A * a.x + B * a.y)
      return { ...base, kind: 'measure', path: [[a]], value: equationText(A, B, C), raw: 0 }
    }
  }
}

function equationText(A: number, B: number, C: number): string {
  const fa = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 2 })
  const parts: string[] = []
  if (Math.abs(A) > 1e-9) parts.push(`${fa(A)}x`)
  if (Math.abs(B) > 1e-9) parts.push(`${B > 0 && parts.length ? '+' : ''}${fa(B)}y`)
  if (Math.abs(C) > 1e-9) parts.push(`${C > 0 && parts.length ? '+' : ''}${fa(C)}`)
  return `${parts.join(' ') || '۰'} = ۰`
}

function centroidOf(pts: Vec[]): Vec {
  let x = 0
  let y = 0
  for (const p of pts) {
    x += p.x
    y += p.y
  }
  return { x: x / pts.length, y: y / pts.length }
}

/* ───────────────────── کمکی‌ها برای رابط ───────────────────── */

export function labelOf(scene: Scene, id: Id): string {
  return scene.entities.find((e) => e.id === id)?.label ?? id
}

export function moveFreePoint(scene: Scene, id: Id, at: Vec): Scene {
  return {
    ...scene,
    entities: scene.entities.map((e) =>
      e.id === id && e.point?.kind === 'free' ? { ...e, point: { kind: 'free', at } } : e,
    ),
  }
}

export function moveSlider(scene: Scene, name: string, value: number): Scene {
  const s = scene.sliders[name]
  if (!s) return scene
  const clamped = Math.min(s.max, Math.max(s.min, value))
  const snapped = s.step > 0 ? Math.round(clamped / s.step) * s.step : clamped
  return { ...scene, sliders: { ...scene.sliders, [name]: { ...s, value: Number(snapped.toFixed(6)) } } }
}

export function nextLabel(scene: Scene): string {
  const used = new Set(scene.entities.map((e) => e.label))
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const c of letters) if (!used.has(c)) return c
  for (let i = 2; i < 40; i++) for (const c of letters) if (!used.has(`${c}${i}`)) return `${c}${i}`
  return `P${scene.entities.length + 1}`
}

export function nextId(scene: Scene, prefix = 'o'): string {
  let i = 1
  while (scene.entities.some((e) => e.id === `${prefix}${i}`)) i++
  return `${prefix}${i}`
}

export { EMPTY as EMPTY_SCENE, rad, add, sub, mul, dist, mid, norm }

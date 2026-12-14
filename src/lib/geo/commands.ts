/**
 * ─────────────────── زبان دستور ───────────────────
 * یک خط = یک دستور. نزدیک به قرارداد ابزارهای هندسهٔ تعاملی:
 *
 *   A = (1, 2)                    نقطهٔ آزاد
 *   s = Segment(A, B)             پاره‌خط
 *   l = Line(A, B)                خط
 *   r = Ray(A, B)                 پرتو
 *   v = Vector(A, B)              بردار
 *   c = Circle(A, 3)              دایره با مرکز و شعاع
 *   c = Circle(A, B)              دایره با مرکز و نقطه
 *   p = Polygon(A, B, C)          چندضلعی
 *   M = Midpoint(A, B)            وسط
 *   H = Intersect(l, c)           تقاطع
 *   F = Foot(A, l)                پای عمود
 *   O = Circumcenter(A, B, C)     مرکز دایرهٔ محیطی
 *   I = Incenter(A, B, C)         مرکز دایرهٔ محاطی
 *   G = Centroid(A, B, C)         مرکز ثقل
 *   A′ = Reflect(A, l)            تقارن نسبت به خط
 *   A″ = Reflect(A, P)            تقارن نسبت به نقطه
 *   A′ = Rotate(A, 90°, P)        دوران
 *   A′ = Translate(A, v)          انتقال
 *   A′ = Dilate(A, 2, P)          تجانس
 *   X = Point(c)                  نقطهٔ روی دایره
 *   f(x) = sin(x)                 تابع
 *   f = Function(x^2, -3, 3)      تابع با بازه
 *   e = Ellipse(O, 4, 2)          بیضی
 *   d = Parabola(F, l)            سهمی
 *   h = Hyperbola(O, 3, 2)        هذلولی
 *   m = Distance(A, B)            اندازه‌گیری طول
 *   α = Angle(A, B, C)            اندازه‌گیری زاویه
 *   S = Area(p)                   مساحت
 *   T = Text("سلام", A)           متن
 *   k = Slider(-5, 5, 1)          اسلایدر (در پنل اسلایدرها)
 *   a = 3                         متغیر عددی
 *   Delete(A)                     حذف
 *
 * اصول:
 *   • نام‌ها می‌توانند یک‌حرفی یا چندحرفی باشند؛ نام‌های تک‌حرفی بزرگ
 *     «نقطه» شمرده می‌شوند (A، B، M) و بقیه شیء یا عدد.
 *   • هر دستور یا کامل اجرا می‌شود یا با پیام فارسی رد می‌شود؛ چیزی
 *     نیمه‌کاره ساخته نمی‌شود.
 *   • هیچ eval و اجرای کد نیست؛ همه‌چیز با تجزیه‌گر امن `expr.ts` و نقشهٔ
 *     `scene.ts` انجام می‌شود.
 * ────────────────────────────────────────────────────
 */

import { parse as parseExpr } from './expr'
import type { Color, Entity, NumRef, Scene } from './scene'
import { v } from './vec'
import type { Vec } from './vec'

export type CommandResult = {
  scene: Scene
  ok: boolean
  message: string
}

const COLORS: Record<string, Color> = {
  آبی: 'brand',
  قرمز: 'danger',
  سبز: 'ok',
  نارنجی: 'orange',
  بنفش: 'purple',
  خاکستری: 'muted',
  طلایی: 'accent',
}

/** تجزیهٔ «(1, 2)» یا «(-3.5, 0)» یا «A+ (1,2)». */
function readPoint(src: string): Vec | null {
  const m = /^\(\s*(-?\d+(?:\.\d+)?)\s*[,،]\s*(-?\d+(?:\.\d+)?)\s*\)$/.exec(src.trim())
  if (!m) return null
  return v(Number(m[1]), Number(m[2]))
}

/** آرگومان‌ها را با احترام به پرانتز جدا می‌کند. */
function splitArgs(src: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  let inStr = false
  for (const ch of src) {
    if (ch === '"') inStr = !inStr
    if (!inStr) {
      if (ch === '(') depth++
      if (ch === ')') depth--
      if (ch === ',' && depth === 0) {
        out.push(cur.trim())
        cur = ''
        continue
      }
    }
    cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

function readNum(src: string): NumRef | null {
  const t = src.trim()
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t)
  if (/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(t)) return { ref: t }
  const p = parseExpr(t)
  if (p.error || !p.node) return null
  return { expr: t }
}

type Ctx = {
  scene: Scene
  errors: string[]
}

/** نام تازهٔ یک‌حرفی برای نقطه‌های خطی. */
function nextFreeName(scene: Scene): string {
  const used = new Set(scene.entities.map((e) => e.label))
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const c of letters) if (!used.has(c)) return c
  for (let i = 2; i < 40; i++) for (const c of letters) if (!used.has(`${c}${i}`)) return `${c}${i}`
  return `P${scene.entities.length + 1}`
}

function findId(scene: Scene, label: string): string | undefined {
  return scene.entities.find((e) => e.label === label || e.id === label)?.id
}

function addEntity(ctx: Ctx, ent: Entity): Entity {
  const scene = ctx.scene
  /* اگر همان نام هست، جایگزین می‌شود (مثل ویرایش در ورودی دستور) */
  const existing = scene.entities.findIndex((e) => e.label === ent.label)
  if (existing >= 0) {
    const old = scene.entities[existing]
    const entities = [...scene.entities]
    entities[existing] = { ...ent, id: old.id }
    ctx.scene = { ...scene, entities }
    return entities[existing]
  }
  const entities = [...scene.entities, ent]
  ctx.scene = { ...scene, entities }
  return ent
}

/**
 * اجرای یک خط دستور. `scene` ورودی تغییر نمی‌کند؛ نسخهٔ تازه برمی‌گردد.
 */
export function runCommand(input: string, scene: Scene): CommandResult {
  const line = input.trim()
  if (!line || line.startsWith('#') || line.startsWith('//')) {
    return { scene, ok: true, message: '' }
  }
  const ctx: Ctx = { scene, errors: [] }

  /* حذف */
  const del = /^Delete\s*\(\s*(.+?)\s*\)$/i.exec(line)
  if (del) {
    const id = findId(scene, del[1])
    if (!id) return { scene, ok: false, message: `«${del[1]}» پیدا نشد` }
    return {
      scene: {
        ...scene,
        entities: scene.entities.filter((e) => e.id !== id),
      },
      ok: true,
      message: `«${del[1]}» حذف شد`,
    }
  }

  /* تابع با نام: f(x) = ... */
  const fnDef = /^([a-zA-Z_][a-zA-Z_0-9]*)\s*\(\s*x\s*\)\s*=\s*(.+)$/i.exec(line)
  if (fnDef) {
    const [, name, src] = fnDef
    const p = parseExpr(src)
    if (p.error) return { scene, ok: false, message: `عبارت تابع: ${p.error.message}` }
    addEntity(ctx, {
      id: `f-${name}`,
      label: name,
      object: { kind: 'function', expr: src },
      definition: `f(x) = ${src}`,
      style: { color: 'purple' },
      layer: 0,
    })
    return { scene: ctx.scene, ok: true, message: `تابع ${name}(x) رسم شد` }
  }

  const m = /^([a-zA-Z_][a-zA-Z_0-9′'″]*|[α-ωΑ-Ω])\s*=\s*(.+)$/.exec(line)
  if (!m) return { scene, ok: false, message: 'الگو باید به شکل «نام = چیز» باشد' }
  const label = m[1]
  const rhs = m[2].trim()

  /* نقطهٔ آزاد: A = (1, 2) */
  const pt = readPoint(rhs)
  if (pt) {
    addEntity(ctx, { id: `p-${label}`, label, point: { kind: 'free', at: pt }, definition: `(${pt.x}, ${pt.y})` })
    return { scene: ctx.scene, ok: true, message: `نقطهٔ ${label} ساخته شد` }
  }

  /* عدد ساده یا عبارت */
  const pureNum = /^-?\d+(\.\d+)?$/.test(rhs)
  const pureExpr = /^[-+*/^().\s\d a-zA-Z_π]+$/.test(rhs) && !rhs.includes('(')
  if (pureNum || pureExpr) {
    addEntity(ctx, { id: `n-${label}`, label, definition: `${label} = ${rhs}` })
    return { scene: ctx.scene, ok: true, message: `مقدار ${label} ثبت شد` }
  }

  /* دستور با پرانتز */
  const call = /^([a-zA-Z_][a-zA-Z_0-9]*)\s*\((.*)\)$/s.exec(rhs)
  if (!call) return { scene, ok: false, message: 'این دستور را نمی‌شناسم' }
  const fn = call[1].toLowerCase()
  const args = splitArgs(call[2])
  /**
   * آرگومان نقطه‌ای: یا نام نقطهٔ موجود، یا مختصات خطی مثل (2, 3) که
   * همان‌جا ساخته می‌شود. اگر هیچ‌کدام نبود undefined.
   */
  const A = (i: number): string | undefined => {
    const raw = (args[i] ?? '').trim()
    if (!raw) return undefined
    const existing = findId(ctx.scene, raw)
    if (existing) return existing
    const inline = readPoint(raw)
    if (!inline) return undefined
    const name = nextFreeName(ctx.scene)
    const id = `p-${name}`
    ctx.scene = {
      ...ctx.scene,
      entities: [
        ...ctx.scene.entities,
        { id, label: name, point: { kind: 'free', at: inline }, definition: `(${inline.x}, ${inline.y})` },
      ],
    }
    return id
  }

  const requirePoints = (idx: number[], n: number): string | null => {
    for (const i of idx) {
      const id = A(i)
      if (!id) return `«${args[i]}» پیدا نشد`
      const ent = ctx.scene.entities.find((e) => e.id === id)
      if (!ent?.point) return `«${args[i]}» نقطه نیست`
    }
    void n
    return null
  }

  const fail = (msg: string): CommandResult => ({ scene, ok: false, message: msg })
  const done = (msg: string): CommandResult => ({ scene: ctx.scene, ok: true, message: msg })

  switch (fn) {
    case 'point': {
      /* X = Point(c) یا Point(c, 0.3) یا Point(A, B) */
      const objId = A(0)
      if (!objId) return fail(`«${args[0]}» پیدا نشد`)
      const t = args[1] ? Number(args[1]) : 0.3
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'on', obj: objId, t: Number.isFinite(t) ? t : 0.3 },
        definition: `Point(${args[0]})`,
      })
      return done(`نقطهٔ ${label} روی ${args[0]} نشست`)
    }
    case 'midpoint':
    case 'mid': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'midpoint', a: A(0)!, b: A(1)! },
        definition: `Midpoint(${args[0]}, ${args[1]})`,
      })
      return done(`وسط ${args[0]}${args[1]} نقطهٔ ${label} شد`)
    }
    case 'intersect': {
      const a = A(0)
      const b = A(1)
      if (!a) return fail(`«${args[0]}» پیدا نشد`)
      if (!b) return fail(`«${args[1]}» پیدا نشد`)
      const which = args[2] && args[2].toLowerCase().includes('دوم') ? 1 : 0
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'intersect', a, b, which: which as 0 | 1 },
        definition: `Intersect(${args[0]}, ${args[1]})`,
      })
      return done(`تقاطع ${args[0]} و ${args[1]} نقطهٔ ${label} شد`)
    }
    case 'foot': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const l = A(1)
      if (!l) return fail(`«${args[1]}» پیدا نشد`)
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'foot', p: A(0)!, line: l },
        definition: `Foot(${args[0]}, ${args[1]})`,
      })
      return done(`پای عمود از ${args[0]} بر ${args[1]} نقطهٔ ${label} شد`)
    }
    case 'circumcircle':
    case 'incircle': {
      const e = requirePoints([0, 1, 2], 3)
      if (e) return fail(e)
      const inner = fn === 'incircle'
      addEntity(ctx, {
        id: `c-${label}`,
        label,
        object: { kind: 'circleTriple', a: A(0)!, b: A(1)!, c: A(2)!, inner },
        definition: `${inner ? 'Incircle' : 'Circumcircle'}(${args.join(', ')})`,
      })
      return done(`${inner ? 'دایرهٔ محاطی' : 'دایرهٔ محیطی'} ${label} ساخته شد`)
    }
    case 'bisector': {
      const e = requirePoints([0, 1, 2], 3)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'bisector', a: A(0)!, b: A(1)!, c: A(2)! },
        definition: `Bisector(${args.join(', ')})`,
      })
      return done(`نقطهٔ ${label} روی نیمساز زاویهٔ ${args[1]} است`)
    }
    case 'orthocenter': {
      const e = requirePoints([0, 1, 2], 3)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'orthocenter', a: A(0)!, b: A(1)!, c: A(2)! },
        definition: `Orthocenter(${args.join(', ')})`,
      })
      return done(`مرکز ارتفاع‌های مثلث، نقطهٔ ${label} شد`)
    }
    case 'circumcenter':
    case 'incenter':
    case 'centroid': {
      const e = requirePoints([0, 1, 2], 3)
      if (e) return fail(e)
      const kind = fn === 'circumcenter' ? 'circumcenter' : fn === 'incenter' ? 'incenter' : 'centroid'
      const title = fn === 'circumcenter' ? 'مرکز دایرهٔ محیطی' : fn === 'incenter' ? 'مرکز دایرهٔ محاطی' : 'مرکز ثقل'
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind, a: A(0)!, b: A(1)!, c: A(2)! },
        definition: `${fn}(${args.join(', ')})`,
      })
      return done(`${title} نقطهٔ ${label} شد`)
    }
    case 'reflect': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const target = A(1)
      if (!target) return fail(`«${args[1]}» پیدا نشد`)
      const ent = ctx.scene.entities.find((x) => x.id === target)
      const spec = ent?.point
        ? ({ kind: 'reflectPoint', p: A(0)!, c: target } as const)
        : ({ kind: 'reflectLine', p: A(0)!, line: target } as const)
      addEntity(ctx, { id: `p-${label}`, label, point: spec, definition: `Reflect(${args[0]}, ${args[1]})` })
      return done(`تصویر ${args[0]} نقطهٔ ${label} شد`)
    }
    case 'rotate': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const angSrc = (args[1] ?? '').replace('°', '').replace('درجه', '')
      const ang = readNum(angSrc)
      if (ang === null) return fail('زاویهٔ دوران خوانده نشد')
      const center = A(2) ?? A(0)
      if (!center) return fail('مرکز دوران پیدا نشد')
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'rotate', p: A(0)!, angle: ang, c: center },
        definition: `Rotate(${args.join(', ')})`,
      })
      return done(`${args[0]} به اندازهٔ ${angSrc} درجه دوران کرد`)
    }
    case 'translate': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const vv = A(1)
      if (!vv) return fail(`«${args[1]}» پیدا نشد`)
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'translate', p: A(0)!, vec: vv },
        definition: `Translate(${args[0]}, ${args[1]})`,
      })
      return done(`${args[0]} با بردار ${args[1]} منتقل شد`)
    }
    case 'dilate': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const k = readNum(args[1] ?? '')
      if (k === null) return fail('نسبت تجانس خوانده نشد')
      const center = A(2) ?? A(0)
      if (!center) return fail('مرکز تجانس پیدا نشد')
      addEntity(ctx, {
        id: `p-${label}`,
        label,
        point: { kind: 'dilate', p: A(0)!, k, c: center },
        definition: `Dilate(${args.join(', ')})`,
      })
      return done(`${args[0]} با نسبت ${args[1]} بزرگ شد`)
    }
    case 'segment': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `s-${label}`,
        label,
        object: { kind: 'segment', a: A(0)!, b: A(1)! },
        definition: `Segment(${args[0]}, ${args[1]})`,
      })
      return done(`پاره‌خط ${args[0]}${args[1]} رسم شد`)
    }
    case 'line': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `l-${label}`,
        label,
        object: { kind: 'line', a: A(0)!, b: A(1)! },
        definition: `Line(${args[0]}, ${args[1]})`,
      })
      return done(`خط ${label} رسم شد`)
    }
    case 'ray': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `r-${label}`,
        label,
        object: { kind: 'ray', a: A(0)!, b: A(1)! },
        definition: `Ray(${args[0]}, ${args[1]})`,
      })
      return done(`پرتو ${label} رسم شد`)
    }
    case 'vector': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `v-${label}`,
        label,
        object: { kind: 'vector', a: A(0)!, b: A(1)! },
        definition: `Vector(${args[0]}, ${args[1]})`,
        style: { color: 'accent' },
      })
      return done(`بردار ${label} رسم شد`)
    }
    case 'polygon': {
      const idx = args.map((_, i) => i)
      const e = requirePoints(idx, args.length)
      if (e) return fail(e)
      if (args.length < 3) return fail('چندضلعی دست‌کم سه رأس دارد')
      addEntity(ctx, {
        id: `g-${label}`,
        label,
        object: { kind: 'polygon', pts: args.map((x) => findId(ctx.scene, x)!) },
        definition: `Polygon(${args.join(', ')})`,
      })
      return done(`چندضلعی ${label} رسم شد`)
    }
    case 'circle': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const center = A(0)!
      const second = A(1)
      /* سه نقطه ⇒ دایرهٔ گذرنده از هر سه (محیطی) */
      if (second && A(2)) {
        addEntity(ctx, {
          id: `c-${label}`,
          label,
          object: { kind: 'circleTriple', a: center, b: second, c: A(2)! },
          definition: `Circle(${args[0]}, ${args[1]}, ${args[2]})`,
        })
        return done(`دایرهٔ محیطی ${label} از ${args[0]} و ${args[1]} و ${args[2]}`)
      }
      if (second) {
        addEntity(ctx, {
          id: `c-${label}`,
          label,
          object: { kind: 'circle', center, through: second },
          definition: `Circle(${args[0]}, ${args[1]})`,
        })
        return done(`دایرهٔ ${label} با مرکز ${args[0]} و گذر از ${args[1]}`)
      }
      const r = readNum(args[1] ?? '')
      if (r === null) return fail('شعاع خوانده نشد')
      addEntity(ctx, {
        id: `c-${label}`,
        label,
        object: { kind: 'circle', center, radius: r },
        definition: `Circle(${args[0]}, ${args[1]})`,
      })
      return done(`دایرهٔ ${label} با شعاع ${args[1]}`)
    }
    case 'ellipse': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const rx = readNum(args[1] ?? '')
      const ry = readNum(args[2] ?? '')
      if (rx === null || ry === null) return fail('نیم‌محورها خوانده نشدند')
      addEntity(ctx, {
        id: `e-${label}`,
        label,
        object: { kind: 'ellipse', center: A(0)!, rx, ry },
        definition: `Ellipse(${args.join(', ')})`,
      })
      return done(`بیضی ${label} رسم شد`)
    }
    case 'parabola': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const dir = A(1)
      if (!dir) return fail(`«${args[1]}» پیدا نشد`)
      addEntity(ctx, {
        id: `h-${label}`,
        label,
        object: { kind: 'parabola', focus: A(0)!, directrix: dir },
        definition: `Parabola(${args[0]}, ${args[1]})`,
      })
      return done(`سهمی ${label} رسم شد`)
    }
    case 'hyperbola': {
      const e = requirePoints([0], 1)
      if (e) return fail(e)
      const a = readNum(args[1] ?? '')
      const b = readNum(args[2] ?? '')
      if (a === null || b === null) return fail('نیم‌محورها خوانده نشدند')
      addEntity(ctx, {
        id: `h-${label}`,
        label,
        object: { kind: 'hyperbola', center: A(0)!, a, b },
        definition: `Hyperbola(${args.join(', ')})`,
      })
      return done(`هذلولی ${label} رسم شد`)
    }
    case 'conic': {
      const e = requirePoints([0, 1, 2, 3, 4], 5)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `k-${label}`,
        label,
        object: { kind: 'conic', pts: [A(0)!, A(1)!, A(2)!, A(3)!, A(4)!] },
        definition: `Conic(${args.join(', ')})`,
      })
      return done(`مخروطی ${label} از پنج نقطه ساخته شد`)
    }
    case 'function': {
      const src = args[0] ?? ''
      const from = Number(args[1] ?? -12)
      const to = Number(args[2] ?? 12)
      const p = parseExpr(src)
      if (p.error) return fail(`عبارت تابع: ${p.error.message}`)
      addEntity(ctx, {
        id: `f-${label}`,
        label,
        object: { kind: 'function', expr: src, from, to },
        definition: `Function(${args.join(', ')})`,
        style: { color: 'purple' },
      })
      return done(`تابع ${label} رسم شد`)
    }
    case 'distance': {
      const e = requirePoints([0, 1], 2)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `m-${label}`,
        label,
        object: { kind: 'measure', m: { kind: 'distance', a: A(0)!, b: A(1)! } },
        definition: `Distance(${args[0]}, ${args[1]})`,
      })
      return done(`اندازهٔ ${label} ثبت شد`)
    }
    case 'angle': {
      const e = requirePoints([0, 1, 2], 3)
      if (e) return fail(e)
      addEntity(ctx, {
        id: `m-${label}`,
        label,
        object: { kind: 'measure', m: { kind: 'angle', a: A(0)!, b: A(1)!, c: A(2)! } },
        definition: `Angle(${args.join(', ')})`,
      })
      return done(`اندازهٔ زاویه ${label} ثبت شد`)
    }
    case 'area':
    case 'perimeter':
    case 'slope':
    case 'radius':
    case 'equation': {
      const id = A(0)
      if (!id) return fail(`«${args[0]}» پیدا نشد`)
      addEntity(ctx, {
        id: `m-${label}`,
        label,
        object: { kind: 'measure', m: { kind: fn, obj: id } as never },
        definition: `${fn}(${args[0]})`,
      })
      return done(`اندازهٔ ${label} ثبت شد`)
    }
    case 'text': {
      const text = (args[0] ?? '').replace(/^"|"$/g, '')
      const at = A(1)
      if (!at) return fail('نقطهٔ لنگر متن پیدا نشد')
      const offRaw = args[2] ? readPoint(args[2]) : null
      addEntity(ctx, {
        id: `t-${label}`,
        label,
        object: { kind: 'text', text, at, offset: offRaw ?? { x: 8, y: -8 } },
        definition: `Text("${text}")`,
      })
      return done(`متن ${label} اضافه شد`)
    }
    case 'slider': {
      const min = Number(args[0] ?? -5)
      const max = Number(args[1] ?? 5)
      const step = Number(args[2] ?? 1)
      if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) return fail('بازهٔ اسلایدر نامعتبر است')
      return {
        scene: {
          ...ctx.scene,
          sliders: { ...ctx.scene.sliders, [label]: { value: min, min, max, step: step > 0 ? step : 1, label } },
        },
        ok: true,
        message: `اسلایدر ${label} با بازهٔ [${min}, ${max}] ساخته شد`,
      }
    }
    default:
      return fail(`دستور «${call[1]}» را نمی‌شناسم`)
  }
}

/** رنگ برای دستور Style. */
export function colorOf(name: string): Color | undefined {
  return COLORS[name]
}

/** اجرای چندخطی؛ خطاها جدا گزارش می‌شوند. */
export function runScript(
  script: string,
  scene: Scene,
): { scene: Scene; messages: { line: number; ok: boolean; text: string }[] } {
  let cur = scene
  const messages: { line: number; ok: boolean; text: string }[] = []
  script.split('\n').forEach((line, i) => {
    if (!line.trim()) return
    const r = runCommand(line, cur)
    cur = r.scene
    if (r.message) messages.push({ line: i + 1, ok: r.ok, text: r.message })
  })
  return { scene: cur, messages }
}

/* ───────────────────── کتابخانهٔ فرمول ───────────────────── */

export const COMMAND_LIBRARY: { group: string; items: { syntax: string; note: string }[] }[] = [
  {
    group: 'نقطه',
    items: [
      { syntax: 'A = (1, 2)', note: 'نقطهٔ آزاد و کشیدنی' },
      { syntax: 'M = Midpoint(A, B)', note: 'وسط' },
      { syntax: 'X = Intersect(l, c)', note: 'تقاطع دو شیء' },
      { syntax: 'H = Foot(A, l)', note: 'پای عمود' },
      { syntax: 'O = Circumcenter(A, B, C)', note: 'مرکز دایرهٔ محیطی' },
      { syntax: 'I = Incenter(A, B, C)', note: 'مرکز دایرهٔ محاطی' },
      { syntax: 'G = Centroid(A, B, C)', note: 'مرکز ثقل' },
      { syntax: 'X = Point(c)', note: 'نقطهٔ مقید روی شیء' },
    ],
  },
  {
    group: 'خط و دایره',
    items: [
      { syntax: 's = Segment(A, B)', note: 'پاره‌خط' },
      { syntax: 'l = Line(A, B)', note: 'خط' },
      { syntax: 'r = Ray(A, B)', note: 'پرتو' },
      { syntax: 'v = Vector(A, B)', note: 'بردار' },
      { syntax: 'c = Circle(A, 3)', note: 'دایره با شعاع' },
      { syntax: 'c = Circle(A, B)', note: 'دایره با مرکز و نقطه' },
      { syntax: 'p = Polygon(A, B, C)', note: 'چندضلعی' },
    ],
  },
  {
    group: 'منحنی',
    items: [
      { syntax: 'f(x) = sin(x)', note: 'تابع' },
      { syntax: 'f = Function(x^2, -3, 3)', note: 'تابع با بازه' },
      { syntax: 'e = Ellipse(O, 4, 2)', note: 'بیضی' },
      { syntax: 'd = Parabola(F, l)', note: 'سهمی با کانون و خط هادی' },
      { syntax: 'h = Hyperbola(O, 3, 2)', note: 'هذلولی' },
      { syntax: 'k = Conic(A, B, C, D, E)', note: 'مخروطی از پنج نقطه' },
    ],
  },
  {
    group: 'تبدیل',
    items: [
      { syntax: 'A′ = Reflect(A, l)', note: 'تقارن نسبت به خط' },
      { syntax: 'A′ = Reflect(A, P)', note: 'تقارن نسبت به نقطه' },
      { syntax: 'A′ = Rotate(A, 90°, P)', note: 'دوران' },
      { syntax: 'A′ = Translate(A, v)', note: 'انتقال' },
      { syntax: 'A′ = Dilate(A, 2, P)', note: 'تجانس' },
    ],
  },
  {
    group: 'اندازه و متن',
    items: [
      { syntax: 'm = Distance(A, B)', note: 'طول' },
      { syntax: 'α = Angle(A, B, C)', note: 'زاویه' },
      { syntax: 'S = Area(p)', note: 'مساحت' },
      { syntax: 'P = Perimeter(p)', note: 'محیط' },
      { syntax: 'k = Slope(l)', note: 'شیب' },
      { syntax: 'T = Text("سلام", A)', note: 'متن' },
      { syntax: 'k = Slider(-5, 5, 1)', note: 'اسلایدر' },
      { syntax: 'Delete(A)', note: 'حذف' },
    ],
  },
]

/** نمونه‌های آماده، به زبان دستور. */
export const SCRIPT_PRESETS: { title: string; topic: string; script: string }[] = [
  {
    title: 'مثلث و وسط‌ها',
    topic: 'هندسه',
    script: [
      'A = (-3, -1)',
      'B = (3, -1)',
      'C = (0, 3)',
      'Tri = Polygon(A, B, C)',
      'M = Midpoint(A, B)',
      's1 = Segment(C, M)',
      'α = Angle(A, B, C)',
    ].join('\n'),
  },
  {
    title: 'دایرهٔ محیطی و تالس',
    topic: 'دایره',
    script: [
      'A = (-3, 0)',
      'C = (3, 0)',
      'O = Midpoint(A, C)',
      'c = Circle(O, A)',
      'B = Point(c)',
      'Tri = Polygon(A, B, C)',
      'β = Angle(A, B, C)',
    ].join('\n'),
  },
  {
    title: 'سهمی با اسلایدر',
    topic: 'تابع',
    script: ['a = Slider(-2, 2, 0.5)', 'f(x) = a*x^2', 'f = Function(a*x^2, -4, 4)'].join('\n'),
  },
  {
    title: 'تبدیل‌ها',
    topic: 'تبدیل',
    script: [
      'A = (-2, 1)',
      'B = (0, 3)',
      'C = (1, 0)',
      'Tri = Polygon(A, B, C)',
      'l = Line((-4, 2), (4, 2))',
      'A′ = Reflect(A, l)',
      'B′ = Reflect(B, l)',
      'C′ = Reflect(C, l)',
      'T2 = Polygon(A′, B′, C′)',
      'G = Centroid(A, B, C)',
    ].join('\n'),
  },
  {
    title: 'هم‌نهشتی ض‌ض‌ض',
    topic: 'هندسه',
    script: [
      'A = (-4, 2)',
      'B = (-1, 2)',
      'C = (-4, 0)',
      'D = (1, 2)',
      'E = (4, 2)',
      'F = (1, 0)',
      'T1 = Polygon(A, B, C)',
      'T2 = Polygon(D, E, F)',
      'm1 = Distance(A, B)',
      'm2 = Distance(D, E)',
    ].join('\n'),
  },
]

/** بررسی سریع دستور بدون اجرا (برای راهنمای زندهٔ ورودی). */
export function validate(text: string): string | null {
  const line = text.trim()
  if (!line) return null
  const m = /^([a-zA-Z_][a-zA-Z_0-9′'″]*|[α-ωΑ-Ω])\s*=\s*(.+)$/.exec(line)
  if (!m) return 'الگو: نام = چیز'
  const call = /^([a-zA-Z_][a-zA-Z_0-9]*)\s*\((.*)\)$/s.exec(m[2].trim())
  if (!call && !/^-?[\d.]+$/.test(m[2]) && !readPoint(m[2])) return 'بعد از = یک عدد، نقطه یا دستور بیاید'
  if (call) {
    const known = COMMAND_LIBRARY.some((g) =>
      g.items.some((it) => it.syntax.toLowerCase().startsWith(`${call[1].toLowerCase()}(`)),
    )
    if (!known) return `دستور «${call[1]}» در فهرست نیست`
  }
  return null
}

/**
 * ─────────────────── هستهٔ هندسهٔ پویا ───────────────────
 * این فایل «مدل ریاضی» تخته است، مستقل از رابط کاربری.
 *
 * قاعدهٔ سازنده:
 *   • هر نقطه یا «آزاد» است (با مختصات، کشیدنی) یا «وابسته» (از یک سازه
 *     ساخته می‌شود: وسط دو نقطه، تصویر عمود، نقطهٔ روی خط و…).
 *   • هر شیء (پاره‌خط، دایره، خط، زاویه، برچسب اندازه) وابستگی‌هایش را
 *     نگه می‌دارد و با هر جابه‌جایی والدها دوباره ساخته می‌شود.
 *   • پس وقتی رأس مثلث را می‌کشی، وسط ضلع، ارتفاع، نیمساز، دایرهٔ محیطی و
 *     اندازه‌ها خودشان به‌روز می‌شوند. این همان چیزی است که هندسه را
 *     «پویا» می‌کند، نه یک تصویر ثابت.
 *
 * هیچ چیز در این فایل به DOM، React یا شبکه وابسته نیست؛ همین باعث می‌شود
 * بتوان آن را با node و بدون مرورگر آزمود (scripts/geocheck.mjs).
 * ───────────────────────────────────────────────────────────────
 */

export type Vec = { x: number; y: number }

/** نوع نقطه: آزاد (کشیدنی) یا وابسته به یک سازه. */
export type PointDef =
  | { id: string; kind: 'free'; label: string; at: Vec; fixed?: boolean }
  | { id: string; kind: 'mid'; label: string; a: string; b: string }
  | { id: string; kind: 'foot'; label: string; from: string; a: string; b: string }
  | { id: string; kind: 'onSegment'; label: string; a: string; b: string; t: number }
  | { id: string; kind: 'onCircle'; label: string; center: string; through: string; angle: number }
  | { id: string; kind: 'intersect'; label: string; l1: [string, string]; l2: [string, string] }
  | { id: string; kind: 'incenter'; label: string; a: string; b: string; c: string }
  | { id: string; kind: 'centroid'; label: string; a: string; b: string; c: string }
  | { id: string; kind: 'circumcenter'; label: string; a: string; b: string; c: string }
  | { id: string; kind: 'reflect'; label: string; point: string; over: [string, string] }
  | { id: string; kind: 'mirror'; label: string; point: string; center: string }
  | { id: string; kind: 'vector'; label: string; from: string; to: string; scale: number }

export type ObjectDef =
  | { id: string; kind: 'segment'; points: [string, string]; dashed?: boolean; tone?: Tone; ticks?: 1 | 2 | 3 }
  | { id: string; kind: 'line'; points: [string, string]; dashed?: boolean; tone?: Tone }
  | { id: string; kind: 'ray'; from: string; through: string; dashed?: boolean; tone?: Tone }
  | { id: string; kind: 'circle'; center: string; through?: string; radius?: number; dashed?: boolean; tone?: Tone }
  | { id: string; kind: 'polygon'; points: string[]; tone?: Tone }
  | { id: string; kind: 'angle'; at: string; from: string; to: string }
  | { id: string; kind: 'label'; at: string; text?: string; offset?: Vec }

export type Tone = 'brand' | 'accent' | 'muted' | 'danger' | 'ok'

export type Scene = {
  points: PointDef[]
  objects: ObjectDef[]
}

export type Resolved = {
  points: Record<string, Vec>
  /** نقطه‌هایی که ساختشان ممکن نشد (مثلاً دو خط موازی) */
  broken: string[]
}

/* ───────────────────────── بردار ───────────────────────── */

export const v = (x: number, y: number): Vec => ({ x, y })
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
export const mul = (a: Vec, s: number): Vec => ({ x: a.x * s, y: a.y * s })
export const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const len = (a: Vec): number => Math.hypot(a.x, a.y)
export const dist = (a: Vec, b: Vec): number => len(sub(a, b))
export const norm = (a: Vec): Vec => {
  const l = len(a) || 1
  return { x: a.x / l, y: a.y / l }
}
export const perp = (a: Vec): Vec => ({ x: -a.y, y: a.x })
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y

/** زاویهٔ جهت‌دار بین دو بردار، بر حسب درجه. */
export function angleDeg(u: Vec, w: Vec): number {
  const c = dot(norm(u), norm(w))
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI
}

/** علامت ضرب خارجی: برای تشخیص سمت یک نقطه نسبت به یک خط. */
export const cross = (a: Vec, b: Vec): number => a.x * b.y - a.y * b.x

/**
 * تصویر عمود نقطه بر خط AB.
 * اگر AB تباهیده باشد (A = B)، خود نقطه برگردانده می‌شود تا صحنه نشکند.
 */
export function footOfPerp(p: Vec, a: Vec, b: Vec): Vec {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 < 1e-9) return { ...p }
  const t = dot(sub(p, a), ab) / l2
  return add(a, mul(ab, t))
}

/** تقاطع دو خط نامتناهی از دو جفت نقطه؛ اگر موازی باشند null. */
export function lineIntersect(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Vec | null {
  const d1 = sub(a2, a1)
  const d2 = sub(b2, b1)
  const den = cross(d1, d2)
  if (Math.abs(den) < 1e-9) return null
  const t = cross(sub(b1, a1), d2) / den
  return add(a1, mul(d1, t))
}

/** مرکز دایرهٔ محیطی مثلث؛ برای مثلث تباهیده null. */
export function circumcenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-9) return null
  const ax = a.x * a.x + a.y * a.y
  const bx = b.x * b.x + b.y * b.y
  const cx = c.x * c.x + c.y * c.y
  return {
    x: (ax * (b.y - c.y) + bx * (c.y - a.y) + cx * (a.y - b.y)) / d,
    y: (ax * (c.x - b.x) + bx * (a.x - c.x) + cx * (b.x - a.x)) / d,
  }
}

/** مرکز دایرهٔ محاطی مثلث (با نیمسازها). */
export function incenter(a: Vec, b: Vec, c: Vec): Vec | null {
  const la = dist(b, c)
  const lb = dist(a, c)
  const lc = dist(a, b)
  const s = la + lb + lc
  if (s < 1e-9) return null
  return { x: (la * a.x + lb * b.x + lc * c.x) / s, y: (la * a.y + lb * b.y + lc * c.y) / s }
}

/* ───────────────────────── حل صحنه ───────────────────────── */

/**
 * نقطه‌های آزاد اول حل می‌شوند، بعد وابسته‌ها به ترتیب تعریف.
 * اگر وابستگی حل نشد، در `broken` می‌نشیند و از صحنه حذف نمی‌شود تا کاربر
 * پیام روشن ببیند، نه شکلِ نیمه‌کاره.
 */
export function resolve(scene: Scene): Resolved {
  const points: Record<string, Vec> = {}
  const broken: string[] = []

  for (const def of scene.points) {
    if (def.kind === 'free') {
      points[def.id] = { ...def.at }
      continue
    }
    const p = compute(def, points)
    if (!p) {
      broken.push(def.id)
      continue
    }
    points[def.id] = p
  }
  return { points, broken }
}

function pt(points: Record<string, Vec>, id: string | undefined): Vec | null {
  if (!id) return null
  return points[id] ?? null
}

function compute(def: PointDef, points: Record<string, Vec>): Vec | null {
  switch (def.kind) {
    case 'free':
      return { ...def.at }
    case 'mid': {
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      return a && b ? mid(a, b) : null
    }
    case 'foot': {
      const p = pt(points, def.from)
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      return p && a && b ? footOfPerp(p, a, b) : null
    }
    case 'onSegment': {
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      return a && b ? add(a, mul(sub(b, a), def.t)) : null
    }
    case 'onCircle': {
      const c = pt(points, def.center)
      const t = pt(points, def.through)
      if (!c || !t) return null
      const r = dist(c, t)
      return { x: c.x + r * Math.cos((def.angle * Math.PI) / 180), y: c.y + r * Math.sin((def.angle * Math.PI) / 180) }
    }
    case 'intersect': {
      const a1 = pt(points, def.l1[0])
      const a2 = pt(points, def.l1[1])
      const b1 = pt(points, def.l2[0])
      const b2 = pt(points, def.l2[1])
      if (!a1 || !a2 || !b1 || !b2) return null
      return lineIntersect(a1, a2, b1, b2)
    }
    case 'incenter': {
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      const c = pt(points, def.c)
      return a && b && c ? incenter(a, b, c) : null
    }
    case 'centroid': {
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      const c = pt(points, def.c)
      return a && b && c ? { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 } : null
    }
    case 'circumcenter': {
      const a = pt(points, def.a)
      const b = pt(points, def.b)
      const c = pt(points, def.c)
      return a && b && c ? circumcenter(a, b, c) : null
    }
    case 'reflect': {
      const p = pt(points, def.point)
      const a = pt(points, def.over[0])
      const b = pt(points, def.over[1])
      if (!p || !a || !b) return null
      const f = footOfPerp(p, a, b)
      return sub(mul(f, 2), p)
    }
    case 'mirror': {
      const p = pt(points, def.point)
      const c = pt(points, def.center)
      return p && c ? sub(mul(c, 2), p) : null
    }
    case 'vector': {
      const a = pt(points, def.from)
      const b = pt(points, def.to)
      return a && b ? add(b, mul(sub(b, a), def.scale)) : null
    }
  }
}

/* ───────────────────── شناسه‌ها و ساخت‌ها ───────────────────── */

let counter = 0
export function nextId(prefix: string): string {
  counter++
  return `${prefix}-${counter}`
}
export function resetIds() {
  counter = 0
}

const LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export function nextLabel(used: string[]): string {
  for (const ch of LABELS) if (!used.includes(ch)) return ch
  for (const ch of LABELS) for (let i = 2; i < 10; i++) if (!used.includes(`${ch}${i}`)) return `${ch}${i}`
  return `P${used.length + 1}`
}

/* ───────────────────── اندازه‌گیری ───────────────────── */

export type Measurement = { id: string; label: string; value: string; raw: number; kind: 'length' | 'angle' | 'area' }

const fa = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 2 })

export function angleAt(a: Vec, b: Vec, c: Vec): number {
  return angleDeg(sub(a, b), sub(c, b))
}

export function triangleArea(a: Vec, b: Vec, c: Vec): number {
  return Math.abs(cross(sub(b, a), sub(c, a))) / 2
}

/** اندازه‌گیری‌های قابل نمایش برای یک شیء. */
export function measurements(scene: Scene, res: Resolved): Measurement[] {
  const out: Measurement[] = []
  const P = res.points
  const L = (id: string) => labelOf(scene, id)
  for (const o of scene.objects) {
    if (o.kind === 'segment') {
      const a = P[o.points[0]]
      const b = P[o.points[1]]
      if (!a || !b) continue
      out.push({
        id: `len-${o.id}`,
        label: `${L(o.points[0])}${L(o.points[1])}`,
        value: fa(dist(a, b)),
        raw: dist(a, b),
        kind: 'length',
      })
    }
    if (o.kind === 'circle') {
      const c = P[o.center]
      const t = o.through ? P[o.through] : null
      const r = o.radius ?? (c && t ? dist(c, t) : null)
      if (!r) continue
      out.push({ id: `rad-${o.id}`, label: `شعاع ${L(o.center)}`, value: fa(r), raw: r, kind: 'length' })
      out.push({
        id: `peri-${o.id}`,
        label: 'محیط دایره',
        value: fa(2 * Math.PI * r),
        raw: 2 * Math.PI * r,
        kind: 'length',
      })
      out.push({
        id: `area-${o.id}`,
        label: 'مساحت دایره',
        value: fa(Math.PI * r * r),
        raw: Math.PI * r * r,
        kind: 'area',
      })
    }
    if (o.kind === 'angle') {
      const a = P[o.at]
      const f = P[o.from]
      const t = P[o.to]
      if (!a || !f || !t) continue
      const deg = angleAt(f, a, t)
      out.push({
        id: `ang-${o.id}`,
        label: `∠${L(o.from)}${L(o.at)}${L(o.to)}`,
        value: `${fa(deg)}°`,
        raw: deg,
        kind: 'angle',
      })
    }
    if (o.kind === 'polygon' && o.points.length === 3) {
      const [a, b, c] = o.points.map((id) => P[id])
      if (!a || !b || !c) continue
      const ar = triangleArea(a, b, c)
      out.push({ id: `area-${o.id}`, label: `مساحت ${o.points.map(L).join('')}`, value: fa(ar), raw: ar, kind: 'area' })
    }
  }
  return out
}

/* ───────────────────── نمونه‌های آماده ───────────────────── */

export type Preset = {
  id: string
  title: string
  note: string
  topic: string
  scene: Scene
}

function tri(a: Vec, b: Vec, c: Vec, extra: (ids: { a: string; b: string; c: string }) => Scene): Scene {
  const ids = { a: nextId('p'), b: nextId('p'), c: nextId('p') }
  const base: Scene = {
    points: [
      { id: ids.a, kind: 'free', label: 'A', at: a },
      { id: ids.b, kind: 'free', label: 'B', at: b },
      { id: ids.c, kind: 'free', label: 'C', at: c },
    ],
    objects: [
      { id: nextId('o'), kind: 'segment', points: [ids.a, ids.b], ticks: 1 },
      { id: nextId('o'), kind: 'segment', points: [ids.b, ids.c], ticks: 1 },
      { id: nextId('o'), kind: 'segment', points: [ids.c, ids.a], ticks: 1 },
    ],
  }
  const more = extra(ids)
  return { points: [...base.points, ...more.points], objects: [...base.objects, ...more.objects] }
}

export function buildPresets(): Preset[] {
  resetIds()
  const list: Preset[] = []

  /* ۱) وسط ضلع و میانه — با کشیدن، میانه و اندازه‌ها زنده می‌مانند */
  {
    const d = nextId('p')
    const scene = tri(v(80, 300), v(360, 300), v(200, 70), (ids) => ({
      points: [{ id: d, kind: 'mid', label: 'M', a: ids.b, b: ids.c }],
      objects: [
        { id: nextId('o'), kind: 'segment', points: [ids.a, d], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'angle', at: ids.a, from: ids.b, to: ids.c },
        { id: nextId('o'), kind: 'angle', at: ids.b, from: ids.a, to: ids.c },
        { id: nextId('o'), kind: 'angle', at: ids.c, from: ids.a, to: ids.b },
      ],
    }))
    list.push({
      id: 'median',
      title: 'وسط ضلع و میانه',
      note: 'نقطهٔ M وسط BC است؛ رأس‌ها را بکش و ببین میانه و اندازه‌ها چطور عوض می‌شوند.',
      topic: 'هم‌نهشتی',
      scene,
    })
  }

  /* ۲) عمود از رأس و علامت قائمه */
  {
    const h = nextId('p')
    const scene = tri(v(70, 290), v(380, 290), v(210, 60), (ids) => ({
      points: [{ id: h, kind: 'foot', label: 'H', from: ids.c, a: ids.a, b: ids.b }],
      objects: [
        { id: nextId('o'), kind: 'segment', points: [ids.c, h], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'angle', at: ids.a, from: ids.b, to: ids.c },
        { id: nextId('o'), kind: 'angle', at: ids.c, from: ids.a, to: ids.b },
      ],
    }))
    list.push({
      id: 'altitude',
      title: 'ارتفاع و زاویهٔ قائمه',
      note: 'H پای عمود است. اگر C را روی خط AB بکشی، ارتفاع صفر می‌شود، نه اینکه شکل بشکند.',
      topic: 'اثبات',
      scene,
    })
  }

  /* ۳) هم‌نهشتی ض‌ض‌ض با تیک‌ها */
  {
    const d = nextId('p')
    const e = nextId('p')
    const f = nextId('p')
    const scene: Scene = {
      points: [
        { id: 'a1', kind: 'free', label: 'A', at: v(60, 160) },
        { id: 'b1', kind: 'free', label: 'B', at: v(200, 160) },
        { id: 'c1', kind: 'free', label: 'C', at: v(130, 60) },
        { id: d, kind: 'free', label: 'D', at: v(280, 240) },
        { id: e, kind: 'free', label: 'E', at: v(420, 240) },
        { id: f, kind: 'free', label: 'F', at: v(350, 140) },
      ],
      objects: [
        { id: nextId('o'), kind: 'polygon', points: ['a1', 'b1', 'c1'] },
        { id: nextId('o'), kind: 'polygon', points: [d, e, f] },
        { id: nextId('o'), kind: 'segment', points: ['a1', 'b1'], ticks: 1 },
        { id: nextId('o'), kind: 'segment', points: [d, e], ticks: 1 },
        { id: nextId('o'), kind: 'segment', points: ['b1', 'c1'], ticks: 2 },
        { id: nextId('o'), kind: 'segment', points: [e, f], ticks: 2 },
        { id: nextId('o'), kind: 'segment', points: ['c1', 'a1'], ticks: 3 },
        { id: nextId('o'), kind: 'segment', points: [f, d], ticks: 3 },
      ],
    }
    list.push({
      id: 'sss',
      title: 'هم‌نهشتی ض‌ض‌ض',
      note: 'ضلع‌های متناظر با تیک‌های یکسان مشخص شده‌اند. حرکت دادن یک رأس، برابری‌ها را نگه می‌دارد؟ بررسی کن.',
      topic: 'هم‌نهشتی',
      scene,
    })
  }

  /* ۴) دایره، وتر و مثلث با مرکز دایره */
  {
    const o = nextId('p')
    const a = nextId('p')
    const b = nextId('p')
    const scene: Scene = {
      points: [
        { id: o, kind: 'free', label: 'O', at: v(210, 170) },
        { id: a, kind: 'free', label: 'A', at: v(340, 170) },
        { id: b, kind: 'onCircle', label: 'B', center: o, through: a, angle: 210 },
      ],
      objects: [
        { id: nextId('o'), kind: 'circle', center: o, through: a },
        { id: nextId('o'), kind: 'segment', points: [o, a] },
        { id: nextId('o'), kind: 'segment', points: [o, b] },
        { id: nextId('o'), kind: 'segment', points: [a, b], tone: 'accent' },
        { id: nextId('o'), kind: 'angle', at: o, from: a, to: b },
      ],
    }
    list.push({
      id: 'circle',
      title: 'دایره، شعاع و زاویهٔ مرکزی',
      note: 'B روی دایره قید شده است؛ با کشیدن A شعاع عوض می‌شود و B روی دایره می‌ماند.',
      topic: 'حل مسئله',
      scene,
    })
  }

  /* ۵) نیمساز و مرکز دایرهٔ محاطی */
  {
    const i = nextId('p')
    const scene = tri(v(60, 300), v(400, 300), v(230, 60), (ids) => ({
      points: [{ id: i, kind: 'incenter', label: 'I', a: ids.a, b: ids.b, c: ids.c }],
      objects: [
        { id: nextId('o'), kind: 'segment', points: [ids.a, i], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'segment', points: [ids.b, i], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'segment', points: [ids.c, i], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'angle', at: ids.a, from: ids.b, to: ids.c },
      ],
    }))
    list.push({
      id: 'bisector',
      title: 'نیمسازها و مرکز دایرهٔ محاطی',
      note: 'I محل برخورد سه نیمساز است. با تغییر مثلث، I هم جابه‌جا می‌شود — چون وابسته است.',
      topic: 'اثبات',
      scene,
    })
  }

  /* ۶) قضیهٔ تالس: زاویهٔ محاطی مقابل قطر، همیشهٔ ۹۰ درجه */
  {
    const a = nextId('p')
    const c = nextId('p')
    const o = nextId('p')
    const b = nextId('p')
    const scene: Scene = {
      points: [
        { id: a, kind: 'free', label: 'A', at: v(90, 300) },
        { id: c, kind: 'free', label: 'C', at: v(360, 110) },
        { id: o, kind: 'mid', label: 'O', a, b: c },
        { id: b, kind: 'onCircle', label: 'B', center: o, through: a, angle: 205 },
      ],
      objects: [
        { id: nextId('o'), kind: 'circle', center: o, through: a, tone: 'muted' },
        { id: nextId('o'), kind: 'segment', points: [a, c], tone: 'accent', dashed: true },
        { id: nextId('o'), kind: 'polygon', points: [a, b, c] },
        { id: nextId('o'), kind: 'angle', at: b, from: a, to: c },
        { id: nextId('o'), kind: 'angle', at: o, from: a, to: c },
      ],
    }
    list.push({
      id: 'tales',
      title: 'قضیهٔ تالس',
      note: 'AC قطر است و B روی دایره. زاویهٔ B همیشه ۹۰ درجه می‌ماند؛ برای دیدنش B را بکش یا A/C را جابه‌جا کن.',
      topic: 'دایره',
      scene,
    })
  }

  /* ۷) تقارن نسبت به خط */
  {
    const a = nextId('p')
    const b = nextId('p')
    const p = nextId('p')
    const q = nextId('p')
    const r = nextId('p')
    const p2 = nextId('p')
    const q2 = nextId('p')
    const r2 = nextId('p')
    const scene: Scene = {
      points: [
        { id: a, kind: 'free', label: 'A', at: v(40, 300) },
        { id: b, kind: 'free', label: 'B', at: v(400, 300) },
        { id: p, kind: 'free', label: 'P', at: v(140, 140) },
        { id: q, kind: 'free', label: 'Q', at: v(260, 100) },
        { id: r, kind: 'free', label: 'R', at: v(210, 60) },
        { id: p2, kind: 'reflect', label: 'P′', point: p, over: [a, b] },
        { id: q2, kind: 'reflect', label: 'Q′', point: q, over: [a, b] },
        { id: r2, kind: 'reflect', label: 'R′', point: r, over: [a, b] },
      ],
      objects: [
        { id: nextId('o'), kind: 'line', points: [a, b], tone: 'muted', dashed: true },
        { id: nextId('o'), kind: 'polygon', points: [p, q, r] },
        { id: nextId('o'), kind: 'polygon', points: [p2, q2, r2], tone: 'accent' },
        { id: nextId('o'), kind: 'segment', points: [p, p2], dashed: true, tone: 'accent' },
        { id: nextId('o'), kind: 'segment', points: [q, q2], dashed: true, tone: 'accent' },
      ],
    }
    list.push({
      id: 'reflect',
      title: 'تقارن نسبت به خط',
      note: 'هر رأس تصویر خودش را دارد. خط تقارن را با A و B بچرخان و ببین تصویر چه می‌کند.',
      topic: 'هم‌نهشتی',
      scene,
    })
  }

  return list
}

/* ───────────────────── اندازه‌گیری برچسب‌ها ───────────────────── */

/** متن برچسب هر نقطه از نقطه‌های صحنه. */
export function labelOf(scene: Scene, id: string): string {
  return scene.points.find((p) => p.id === id)?.label ?? id
}

/** فهرست نقاط کشیدنی (آزاد) برای راهنمای کاربر. */
export function draggableIds(scene: Scene): string[] {
  return scene.points.filter((p) => p.kind === 'free' && !p.fixed).map((p) => p.id)
}

/** جای‌گذاری یک نقطهٔ آزاد (برای کشیدن). */
export function movePoint(scene: Scene, id: string, at: Vec): Scene {
  return {
    ...scene,
    points: scene.points.map((p) => (p.id === id && p.kind === 'free' ? { ...p, at } : p)),
  }
}

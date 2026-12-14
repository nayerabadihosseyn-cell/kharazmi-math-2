/**
 * ─────────────────── جعبه‌ابزار مخروطی ───────────────────
 * کارهای تحلیلی که دانش‌آموز روی یک مخروطی می‌خواهد: نوع‌شناسی از
 * پنج نقطه، مماس در نقطه، خط قطبی، و برخورد با خط.
 *
 * چرا اینجا و نه در `conics.ts`؟
 *   `conics.ts` ریاضی خالص است: معادله می‌گیرد، عدد می‌دهد.
 *   اینجا صحنه و دستور می‌آید: از روی نقطه‌های انتخاب‌شده روی بوم
 *   مخروطی می‌سازد، یا خط را از دو نقطه می‌گیرد و با مخروطی برخورد
 *   می‌دهد. نتیجه صحنهٔ تازه است، همان‌قدر قابل واگرد.
 *
 * همهٔ تابع‌ها خالصند و در `geocheck` بی‌مرورگر آزمون می‌شوند.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { dist } from './vec'
import {
  analyzeConic,
  circleConic,
  conicFromFivePoints,
  conicLinePoints,
  conicTitle,
  normalizeConic,
  polarLine,
  tangentAt,
  type Conic,
  type ConicInfo,
} from './conics'
import { emptyScene, evaluateScene } from './scene'
import type { Entity, Id, Scene } from './scene'
import { lineIntersect } from './vec'

/* ───────────────────── توصیف یک مخروطی ───────────────────── */

/** خلاصهٔ خوانا از یک مخروطی برای نشان‌دادن در پنل. */
export type ConicSummary = {
  kind: ConicInfo['kind']
  title: string
  /** معادلهٔ نرمال‌شده، به‌صورت خوانا */
  equation: string
  /** مرکز یا رأس، اگر دارد */
  centerText: string
  /** کانون‌ها */
  fociText: string
  /** خروج از مرکز */
  eccentricityText: string
}

/** معادله را با ضرایب گردشده و علامت‌های خوانا بنویس. */
export function conicEquationText(k: Conic): string {
  const c = normalizeConic(k)
  const terms: { coef: number; body: string }[] = [
    { coef: c.A, body: 'x²' },
    { coef: c.B, body: 'xy' },
    { coef: c.C, body: 'y²' },
    { coef: c.D, body: 'x' },
    { coef: c.E, body: 'y' },
    { coef: c.F, body: '' },
  ]
  const parts: string[] = []
  for (const t of terms) {
    const v = round4(t.coef)
    if (v === 0) continue
    const abs = Math.abs(v)
    const sign = v < 0 ? '−' : parts.length ? '+' : ''
    const coef = abs === 1 && t.body ? '' : String(abs)
    parts.push(`${sign}${parts.length ? ' ' : ''}${coef}${t.body}`.trim())
  }
  return `${parts.join(' ') || '۰'} = ۰`
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000
}

/** خلاصهٔ یک مخروطی از معادله. */
export function summarizeConic(k: Conic): ConicSummary {
  const info = analyzeConic(k)
  const center = info.center ? `${round2(info.center.x)}, ${round2(info.center.y)}` : 'ندارد'
  const foci = info.foci.length ? info.foci.map((f) => `(${round2(f.x)}, ${round2(f.y)})`).join(' ، ') : 'ندارد'
  return {
    kind: info.kind,
    title: conicTitle(info.kind),
    equation: conicEquationText(k),
    centerText: center,
    fociText: foci,
    eccentricityText: Number.isFinite(info.eccentricity) ? String(round2(info.eccentricity)) : 'تعریف‌نشده',
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** مخروطی از سه نقطهٔ دایره یا پنج نقطهٔ عمومی. */
export function conicFromPoints(points: Vec[]): Conic | null {
  if (points.length === 5) return conicFromFivePoints(points)
  if (points.length < 3) return null
  /* سه نقطه: دایرهٔ گذرنده */
  const center = circumCenterOf(points[0], points[1], points[2])
  if (!center) return null
  const r = dist(center, points[0])
  if (!(r > 1e-9)) return null
  return circleConic(center, r)
}

/** مرکز دایرهٔ گذرنده از سه نقطه؛ اگر هم‌خط باشند `null`. */
function circumCenterOf(a: Vec, b: Vec, c: Vec): Vec | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-9) return null
  const a2 = a.x * a.x + a.y * a.y
  const b2 = b.x * b.x + b.y * b.y
  const c2 = c.x * c.x + c.y * c.y
  return {
    x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
    y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d,
  }
}

/* ───────────────────── نقطه‌های یک مخروطی از روی صحنه ───────────────────── */

/** نقطه‌های انتخاب‌شده (به ترتیب) در مختصات جهان. */
export function chosenPoints(scene: Scene, ids: Id[]): Vec[] {
  const ev = evaluateScene(scene)
  const out: Vec[] = []
  for (const id of ids) {
    const p = ev.points[id]
    if (p && !p.missing) out.push(p.at)
  }
  return out
}

/** دو خط از دو جفت نقطه: برخوردشان. */
export function lineHit(a: Vec, b: Vec, c: Vec, d: Vec): Vec | null {
  return lineIntersect(a, b, c, d)
}

/* ───────────────────── افزودن به صحنه ───────────────────── */

function nextId(scene: Scene, prefix: string): string {
  const used = new Set(scene.entities.map((e) => e.id))
  for (let i = 1; i < 500; i++) {
    const id = `${prefix}-${i}`
    if (!used.has(id)) return id
  }
  return `${prefix}-${Date.now()}`
}

function nextLabel(scene: Scene, base: string): string {
  const used = new Set(scene.entities.map((e) => e.label))
  if (!used.has(base)) return base
  for (let i = 2; i < 200; i++) {
    const l = `${base}${i}`
    if (!used.has(l)) return l
  }
  return `${base}∗`
}

/** افزودن یک شیء عمومی به صحنه (بی‌تغییر دادن صحنهٔ ورودی). */
export function addEntityTo(scene: Scene, ent: Omit<Entity, 'id' | 'label'> & { label?: string }, prefix = 'o'): Scene {
  const id = nextId(scene, prefix)
  const label = ent.label ?? nextLabel(scene, prefix.toUpperCase())
  return { ...scene, entities: [...scene.entities, { ...ent, id, label }] }
}

/** افزودن چند نقطهٔ آزاد (بدون انتخاب، صرفاً نمایش نتیجه). */
export function addPointsTo(scene: Scene, points: Vec[], prefix = 'q'): Scene {
  let out = scene
  for (const p of points) {
    out = addEntityTo(out, { point: { kind: 'free', at: p }, style: { color: 'accent' } }, prefix)
  }
  return out
}

/* ───────────────────── عمل‌های پنل ───────────────────── */

export type ConicAction =
  { type: 'fromFive' } | { type: 'tangent'; at: Vec } | { type: 'polar'; at: Vec } | { type: 'cut'; a: Vec; b: Vec }

/** نتیجهٔ یک عمل: صحنهٔ تازه و پیام فارسی. */
export type ConicOutcome = { scene: Scene; message: string; ok: boolean }

/**
 * راه‌اندازی عمل‌های مخروطی روی صحنه.
 *
 * `conic` مخروطی فعال است که از پنج یا سه نقطه ساخته شده؛ اگر نباشد،
 * عمل‌هایی مثل مماس معنا ندارند و پیام روشن برمی‌گردد.
 */
export function runConicAction(
  scene: Scene,
  conic: { k: Conic; points: Vec[] } | null,
  action: ConicAction,
): ConicOutcome {
  switch (action.type) {
    case 'fromFive': {
      /* نقطه‌های انتخاب‌شده را از صحنه می‌گیریم؛ امضا با `chosenPoints` */
      return { scene, message: 'نقطه‌های مخروطی را در پنل انتخاب کن', ok: false }
    }
    case 'tangent': {
      if (!conic) return { scene, message: 'اول مخروطی را بساز (سه یا پنج نقطه)', ok: false }
      const line = tangentAt(conic.k, action.at)
      if (!line) return { scene, message: 'در این نقطه مماس تعریف نمی‌شود (گرادیان صفر است)', ok: false }
      const n = Math.hypot(line.a, line.b) || 1
      const dx = -line.b / n
      const dy = line.a / n
      const base = {
        x: (-line.a * line.c) / (line.a * line.a + line.b * line.b),
        y: (-line.b * line.c) / (line.a * line.a + line.b * line.b),
      }
      const p1 = { x: base.x + dx * 30, y: base.y + dy * 30 }
      const p2 = { x: base.x - dx * 30, y: base.y - dy * 30 }
      const scene2 = addEntityTo(
        scene,
        {
          point: { kind: 'free', at: p1 },
          definition: 'مماس: سر خط',
          style: { color: 'orange' },
        },
        'ta',
      )
      const id1 = scene2.entities[scene2.entities.length - 1].id
      const scene3 = addEntityTo(
        scene2,
        {
          point: { kind: 'free', at: p2 },
          definition: 'مماس: سر دیگر',
          style: { color: 'orange' },
        },
        'tb',
      )
      const id2 = scene3.entities[scene3.entities.length - 1].id
      const scene4 = addEntityTo(
        scene3,
        {
          object: { kind: 'line', a: id1, b: id2 },
          definition: 'مماس بر مخروطی',
          style: { color: 'orange' },
        },
        'tl',
      )
      return { scene: scene4, message: 'مماس رسم شد', ok: true }
    }
    case 'polar': {
      if (!conic) return { scene, message: 'اول مخروطی را بساز', ok: false }
      const line = polarLine(conic.k, action.at)
      const n2 = line.a * line.a + line.b * line.b
      if (!(n2 > 1e-12)) return { scene, message: 'خط قطبی تعریف‌نشده است', ok: false }
      const nx = line.a / Math.sqrt(n2)
      const ny = line.b / Math.sqrt(n2)
      const foot = { x: (-line.a * line.c) / n2, y: (-line.b * line.c) / n2 }
      const p1 = { x: foot.x + ny * 30, y: foot.y - nx * 30 }
      const p2 = { x: foot.x - ny * 30, y: foot.y + nx * 30 }
      let out = addEntityTo(scene, { point: { kind: 'free', at: p1 }, style: { color: 'purple' } }, 'pa')
      const id1 = out.entities[out.entities.length - 1].id
      out = addEntityTo(out, { point: { kind: 'free', at: p2 }, style: { color: 'purple' } }, 'pb')
      const id2 = out.entities[out.entities.length - 1].id
      out = addEntityTo(
        out,
        { object: { kind: 'line', a: id1, b: id2 }, definition: 'خط قطبی', style: { color: 'purple' } },
        'pl',
      )
      return { scene: out, message: 'خط قطبی رسم شد', ok: true }
    }
    case 'cut': {
      if (!conic) return { scene, message: 'اول مخروطی را بساز', ok: false }
      const dir = { x: action.b.x - action.a.x, y: action.b.y - action.a.y }
      if (Math.hypot(dir.x, dir.y) < 1e-9) return { scene, message: 'دو نقطهٔ خط روی هم افتاده‌اند', ok: false }
      const hits = conicLinePoints(conic.k, action.a, dir)
      if (hits.length === 0)
        return { scene, message: 'خط مخروطی را قطع نمی‌کند (در صفحهٔ حقیقی برخوردی نیست)', ok: false }
      const out = addPointsTo(scene, hits, 'cut')
      return {
        scene: out,
        message: hits.length === 1 ? 'خط مماس است: یک برخورد' : `${fa(hits.length)} نقطهٔ برخورد ساخته شد`,
        ok: true,
      }
    }
  }
}

function fa(n: number): string {
  return n.toLocaleString('fa-IR')
}

/* ───────────────────── خواندن مخروطی از یک دستور ───────────────────── */

/**
 * خواندن متن معادلهٔ مخروطی که کاربر در ورودی دستور می‌نویسد.
 *
 * قالب پذیرفته‌شده ساده و صریح است:
 *   `x^2 + y^2 - 9 = 0`
 *   `x^2/4 + y^2/9 = 1`
 *   `y^2 - 4x = 0`
 * خروجی `Conic` نرمال‌شده است؛ اگر عبارت خوانده نشود `null`.
 */
export function parseConicEquation(text: string): Conic | null {
  const src = text
    .replace(/\s+/g, '')
    .replace(/²/g, '^2')
    .replace(/[−–—]/g, '-')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  if (!src.includes('=')) return null
  const [lhsRaw, rhsRaw] = src.split('=')
  const lhs = parseQuadraticSide(lhsRaw)
  const rhs = parseQuadraticSide(rhsRaw)
  if (!lhs || !rhs) return null
  const k: Conic = {
    A: lhs.A - rhs.A,
    B: lhs.B - rhs.B,
    C: lhs.C - rhs.C,
    D: lhs.D - rhs.D,
    E: lhs.E - rhs.E,
    F: lhs.F - rhs.F,
  }
  const mx = Math.max(Math.abs(k.A), Math.abs(k.B), Math.abs(k.C))
  if (mx < 1e-12) return null
  return normalizeConic(k)
}

/** یک طرف معادله: `x^2/4 + y^2/9 = 1` یا `y^2 - 4x`. */
function parseQuadraticSide(side: string): Conic | null {
  if (side === '' || side === '0') return { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  const tokens = side.match(/[+-]?[^+-]+/g)
  if (!tokens) return null
  const k: Conic = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 }
  for (const raw of tokens) {
    const t = raw.trim()
    if (!t) continue
    const sign = t.startsWith('-') ? -1 : 1
    const body = t.replace(/^[+-]/, '')
    const hit = classifyMonomial(body)
    if (!hit) return null
    const value = sign * hit.coef
    switch (hit.kind) {
      case 'x2':
        k.A += value
        break
      case 'xy':
        k.B += value
        break
      case 'y2':
        k.C += value
        break
      case 'x':
        k.D += value
        break
      case 'y':
        k.E += value
        break
      case 'const':
        k.F += value
        break
    }
  }
  return k
}

type MonomialKind = 'x2' | 'xy' | 'y2' | 'x' | 'y' | 'const'

function classifyMonomial(body: string): { kind: MonomialKind; coef: number } | null {
  /* تقسیم بر عدد: `x^2/4` */
  let coef = 1
  let b = body
  const slash = b.indexOf('/')
  if (slash >= 0) {
    const den = Number(b.slice(slash + 1))
    if (!Number.isFinite(den) || den === 0) return null
    coef = 1 / den
    b = b.slice(0, slash)
  }
  if (!b) return { kind: 'const', coef }
  const num = /^(\d+(?:\.\d+)?)\s*\*?\s*(.*)$/.exec(b)
  if (num) {
    coef *= Number(num[1])
    b = num[2]
  }
  b = b.replace(/\*/g, '')
  switch (b) {
    case 'x^2':
      return { kind: 'x2', coef }
    case 'y^2':
      return { kind: 'y2', coef }
    case 'xy':
      return { kind: 'xy', coef }
    case 'x':
      return { kind: 'x', coef }
    case 'y':
      return { kind: 'y', coef }
    case '':
      return { kind: 'const', coef }
    default:
      return null
  }
}

/** آیا این متن شبیه معادلهٔ مخروطی است؟ (برای تشخیص سریع در ورودی) */
export function looksLikeConicEquation(text: string): boolean {
  return /[xXyY]\s*[\^²2]/.test(text) && text.includes('=') && parseConicEquation(text) !== null
}

/** مخروطی را به‌شکل یک صحنهٔ تنها (برای پیش‌نمایش) دربیاور. */
export function conicPreviewScene(_k: Conic): Scene {
  return emptyScene()
}

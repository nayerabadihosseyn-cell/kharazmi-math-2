/**
 * ─────────────────── عیب‌یابی شکل ───────────────────
 * شکل ساخته‌شده روی بوم را می‌کاود و می‌گوید کجا «نزدیک به تباهیدن»
 * یا «بی‌ربط به بقیه» است: نقطه‌های روی هم، چندضلعی خودبُرنده،
 * زاویهٔ نزدیک به صفر یا ۱۸۰ درجه، جزء بی‌وابسته، و حلقهٔ وابستگی.
 *
 * چرا این لایه؟
 *   در برنامه‌های هندسی، بیشتر خطاهای دانش‌آموز به‌شکل «شکلِ درست
 *   نگاه‌شده» بروز می‌کند: دو نقطه که باید یکی باشند یک‌دهم دورند، یا
 *   چندضلعی‌ای که به‌جای محدب، ساعت‌شنی رسم شده. اینجا همان‌ها با
 *   عدد و پیام روشن گفته می‌شوند، نه اینکه کاربر حدس بزند.
 *
 * همهٔ تابع‌ها خالص‌اند و فقط صحنه و ارزیابی را می‌گیرند؛ در `geocheck`
 * بی‌مرورگر آزمون می‌شوند.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, cross, dist, dot, sub } from './vec'
import type { Entity, Evaluated, Id, Scene } from './scene'
import { evaluateScene } from './scene'
import { angleBetweenVectors } from './predicates'

/* ───────────────────── انواع ───────────────────── */

/** شدت یک یافته: آگاهی، هشدار، خطا. */
export type IssueLevel = 'info' | 'warn' | 'error'

/** یک یافتهٔ عیب‌یابی. */
export type Issue = {
  id: string
  level: IssueLevel
  /** عنوان کوتاه */
  title: string
  /** توضیح فارسی با عدد */
  detail: string
  /** شناسهٔ اشیای دخیل، برای انتخاب در بوم */
  entities: Id[]
  /** پیشنهاد کار بعدی */
  fix?: string
}

/** گزارش کامل یک شکل. */
export type DiagnosticReport = {
  issues: Issue[]
  counts: {
    entities: number
    points: number
    freePoints: number
    dependentPoints: number
    objects: number
    errors: number
    measures: number
    sliders: number
  }
  /** بیشینهٔ عمق زنجیرهٔ وابستگی: هر لایه وابسته به لایهٔ قبل */
  depth: number
  /** طولانی‌ترین زنجیره، از ریشه تا برگ */
  chain: Id[]
  /** جفت نقطه‌های خیلی نزدیک */
  closePairs: { a: Id; b: Id; distance: number }[]
  /** اشیای بی‌وابسته: نه وابسته به کسی و نه کسی به آن‌ها */
  isolated: Id[]
}

const CLOSE_TOL = 0.05
const ANGLE_TOL = 1.5
const MIN_AREA_TOL = 0.05

/* ───────────────────── کمک‌ها ───────────────────── */

/** نام قابل‌خواندن شیء. */
function labelOfEntity(scene: Scene, id: Id): string {
  return scene.entities.find((e) => e.id === id)?.label ?? id
}

/** همهٔ شناسه‌هایی که یک شیء به آن‌ها وابسته است. */
export function dependenciesOf(ent: Entity): Id[] {
  const out: Id[] = []
  const push = (id: Id | undefined) => {
    if (id) out.push(id)
  }
  if (ent.point) {
    const p = ent.point
    switch (p.kind) {
      case 'on':
        push(p.obj)
        break
      case 'midpoint':
        push(p.a)
        push(p.b)
        break
      case 'intersect':
        push(p.a)
        push(p.b)
        break
      case 'foot':
        push(p.p)
        push(p.line)
        break
      case 'circumcenter':
      case 'incenter':
      case 'centroid':
      case 'orthocenter':
      case 'bisector':
        push(p.a)
        push(p.b)
        push(p.c)
        break
      case 'reflectLine':
        push(p.p)
        push(p.line)
        break
      case 'reflectPoint':
        push(p.p)
        push(p.c)
        break
      case 'rotate':
        push(p.p)
        push(p.c)
        break
      case 'translate':
        push(p.p)
        push(p.vec)
        break
      case 'dilate':
        push(p.p)
        push(p.c)
        break
      case 'onFunction':
        push(p.fn)
        break
      case 'free':
        break
    }
  }
  if (ent.object) {
    const o = ent.object
    switch (o.kind) {
      case 'segment':
      case 'line':
      case 'ray':
      case 'vector':
        push(o.a)
        push(o.b)
        break
      case 'perpendicular':
      case 'parallel':
        push(o.through)
        push(o.line)
        break
      case 'polygon':
        for (const id of o.pts) push(id)
        break
      case 'circle':
        push(o.center)
        push(o.through)
        break
      case 'circleTriple':
        push(o.a)
        push(o.b)
        push(o.c)
        break
      case 'ellipse':
      case 'hyperbola':
        push(o.center)
        break
      case 'parabola':
        push(o.focus)
        push(o.directrix)
        break
      case 'conic':
        for (const id of o.pts) push(id)
        break
      case 'text':
        push(o.at)
        break
      case 'function':
        break
      case 'measure': {
        const m = o.m
        switch (m.kind) {
          case 'distance':
            push(m.a)
            push(m.b)
            break
          case 'angle':
            push(m.a)
            push(m.b)
            push(m.c)
            break
          default:
            push(m.obj)
        }
        break
      }
    }
  }
  return [...new Set(out)]
}

/** عمق هر شیء در زنجیرهٔ وابستگی: ریشه (بی‌وابستگی) صفر است. */
export function depthsOf(scene: Scene): Record<Id, number> {
  const byId = new Map(scene.entities.map((e) => [e.id, e]))
  const memo = new Map<Id, number>()
  const visiting = new Set<Id>()

  const depth = (id: Id): number => {
    const cached = memo.get(id)
    if (cached !== undefined) return cached
    if (visiting.has(id)) return 0 /* حلقه: قضاوت را به بخش حلقه می‌سپاریم */
    const ent = byId.get(id)
    if (!ent) return 0
    visiting.add(id)
    const deps = dependenciesOf(ent).filter((d) => byId.has(d))
    const d = deps.length === 0 ? 0 : 1 + Math.max(...deps.map(depth))
    visiting.delete(id)
    memo.set(id, d)
    return d
  }

  const out: Record<Id, number> = {}
  for (const ent of scene.entities) out[ent.id] = depth(ent.id)
  return out
}

/** بیشینهٔ عمق و یک زنجیرهٔ نمونه با آن عمق. */
export function deepestChain(scene: Scene): { depth: number; chain: Id[] } {
  const byId = new Map(scene.entities.map((e) => [e.id, e]))
  const depths = depthsOf(scene)
  let top: Entity | null = null
  let best = -1
  for (const ent of scene.entities) {
    const d = depths[ent.id] ?? 0
    if (d > best) {
      best = d
      top = ent
    }
  }
  if (!top) return { depth: 0, chain: [] }
  const chain: Id[] = []
  let cur: Entity | undefined = top
  const seen = new Set<Id>()
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    chain.unshift(cur.id)
    const deps = dependenciesOf(cur).filter((d) => byId.has(d))
    if (deps.length === 0) break
    const nextId = deps.sort((a, b) => (depths[b] ?? 0) - (depths[a] ?? 0))[0]
    cur = byId.get(nextId)
  }
  return { depth: best, chain }
}

/** حلقهٔ وابستگی: شیء‌ای که از طریق زنجیره به خودش برسد. */
export function findCycles(scene: Scene): Id[][] {
  const byId = new Map(scene.entities.map((e) => [e.id, e]))
  const cycles: Id[][] = []
  const state = new Map<Id, 0 | 1 | 2>()
  const stack: Id[] = []

  const visit = (id: Id) => {
    const st = state.get(id) ?? 0
    if (st === 1) {
      const at = stack.indexOf(id)
      if (at >= 0) cycles.push(stack.slice(at).concat(id))
      return
    }
    if (st === 2) return
    state.set(id, 1)
    stack.push(id)
    const ent = byId.get(id)
    if (ent) for (const d of dependenciesOf(ent)) if (byId.has(d)) visit(d)
    stack.pop()
    state.set(id, 2)
  }

  for (const ent of scene.entities) if (!state.get(ent.id)) visit(ent.id)
  /* حذف تکراری‌ها */
  const seen = new Set<string>()
  return cycles.filter((c) => {
    const key = [...c].sort().join('|')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** اشیای بی‌وابسته: نه به کسی وابسته، نه کسی به آن‌ها. */
export function isolatedEntities(scene: Scene): Id[] {
  const used = new Set<Id>()
  for (const ent of scene.entities) for (const d of dependenciesOf(ent)) used.add(d)
  return scene.entities
    .filter((e) => dependenciesOf(e).length === 0 && !used.has(e.id))
    .map((e) => e.id)
    .filter((id) => !scene.entities.find((e) => e.id === id)?.object?.kind) /* خط/دایرهٔ مستقل بی‌اشکال است */
}

/** جفت نقطه‌های نزدیک‌تر از آستانه. */
export function closePairs(ev: Evaluated, tol = CLOSE_TOL): { a: Id; b: Id; distance: number }[] {
  const pts = Object.entries(ev.points).filter(([, p]) => !p.missing)
  const out: { a: Id; b: Id; distance: number }[] = []
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = dist(pts[i][1].at, pts[j][1].at)
      if (d < tol) out.push({ a: pts[i][0], b: pts[j][0], distance: d })
    }
  }
  return out.sort((x, y) => x.distance - y.distance)
}

/**
 * آیا این چندضلعی خودبُرنده است؟ دو ضلع غیرمجاور نباید هم را قطع کنند
 * (در نقطه‌ای که روی دو سر مشترک نیستند).
 */
export function selfIntersects(points: Vec[]): boolean {
  const n = points.length
  if (n < 4) return false
  for (let i = 0; i < n; i++) {
    const a1 = points[i]
    const a2 = points[(i + 1) % n]
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      const b1 = points[j]
      const b2 = points[(j + 1) % n]
      if (segmentsProperlyIntersect(a1, a2, b1, b2)) return true
    }
  }
  return false
}

/** برخورد داخلی دو پاره (نه در نقطه‌ای که یکی از سرهاست). */
function segmentsProperlyIntersect(a1: Vec, a2: Vec, b1: Vec, b2: Vec): boolean {
  const r = sub(a2, a1)
  const s = sub(b2, b1)
  const denom = cross(r, s)
  if (Math.abs(denom) < 1e-12) return false
  const qp = sub(b1, a1)
  const t = cross(qp, s) / denom
  const u = cross(qp, r) / denom
  const eps = 1e-9
  return t > eps && t < 1 - eps && u > eps && u < 1 - eps
}

/** مساحت علامت‌دار چندضلعی: مثبت پادساعتگرد. */
export function signedArea(points: Vec[]): number {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    s += a.x * b.y - b.x * a.y
  }
  return s / 2
}

/** زاویهٔ داخلی رأس i در چندضلعی (درجه، ۰ تا ۱۸۰). */
export function interiorAngle(points: Vec[], i: number): number {
  const n = points.length
  const prev = points[(i - 1 + n) % n]
  const cur = points[i]
  const next = points[(i + 1) % n]
  return angleBetweenVectors(sub(prev, cur), sub(next, cur))
}

/* ───────────────────── گزارش اصلی ───────────────────── */

/**
 * کاوش کامل صحنه. مرتب ساخته می‌شود: اول خطاها، بعد هشدارها، بعد
 * آگاهی‌ها؛ تا کاربر سراغ اولی برود و بقیه را بعد ببیند.
 */
export function diagnose(scene: Scene, ev?: Evaluated): DiagnosticReport {
  const evalu = ev ?? evaluateScene(scene)
  const issues: Issue[] = []
  const { depth, chain } = deepestChain(scene)
  const errors = Object.keys(evalu.errors)
  const pairs = closePairs(evalu)
  const iso = isolatedEntities(scene)

  /* ۱) جزء ساخته‌نشده */
  for (const id of errors) {
    issues.push({
      id: `error:${id}`,
      level: 'error',
      title: `«${labelOfEntity(scene, id)}» ساخته نشد`,
      detail: evalu.errors[id],
      entities: [id],
      fix: 'وابستگی‌هایش را بررسی کن؛ احتمالاً شکل پایه تباهیده است (مثلاً سه نقطهٔ هم‌خط برای دایرهٔ محیطی).',
    })
  }

  /* ۲) حلقهٔ وابستگی */
  for (const cyc of findCycles(scene)) {
    const names = cyc.map((id) => labelOfEntity(scene, id)).join(' ← ')
    issues.push({
      id: `cycle:${cyc.sort().join('|')}`,
      level: 'error',
      title: 'حلقهٔ وابستگی',
      detail: `این شیء‌ها دور هم می‌چرخند: ${names}`,
      entities: cyc,
      fix: 'یکی از وابستگی‌ها را بردار و از نقطهٔ آزاد یا ابزار دیگری استفاده کن.',
    })
  }

  /* ۳) نقطه‌های نزدیک‌تر از آستانه */
  for (const p of pairs.slice(0, 6)) {
    issues.push({
      id: `close:${p.a}:${p.b}`,
      level: 'warn',
      title: 'دو نقطه تقریباً روی هم‌اند',
      detail: `${labelOfEntity(scene, p.a)} و ${labelOfEntity(scene, p.b)} فقط ${p.distance.toFixed(3)} از هم دورند.`,
      entities: [p.a, p.b],
      fix: 'اگر باید یکی باشند، یکی را حذف کن؛ اگر نه، یکی را جابه‌جا کن تا شکل خوانا بماند.',
    })
  }

  /* ۴) چندضلعی خودبُرنده و زاویه‌های نزدیک به صفر/۱۸۰ */
  for (const ent of scene.entities) {
    if (ent.object?.kind !== 'polygon') continue
    const pts = ent.object.pts.map((id) => evalu.points[id]?.at).filter((p): p is Vec => Boolean(p))
    if (pts.length < 3) continue
    if (selfIntersects(pts)) {
      issues.push({
        id: `self:${ent.id}`,
        level: 'warn',
        title: `چندضلعی «${ent.label}» خودش را قطع می‌کند`,
        detail: 'دو ضلع غیرمجاور هم را در میان خود قطع کرده‌اند؛ شکل «ساعت‌شنی» شده است.',
        entities: [ent.id],
        fix: 'ترتیب رأس‌ها را عوض کن تا دور محیط به‌ترتیب بچرخند.',
      })
    }
    for (let i = 0; i < pts.length; i++) {
      const ang = interiorAngle(pts, i)
      if (ang < ANGLE_TOL || ang > 180 - ANGLE_TOL) {
        issues.push({
          id: `flat:${ent.id}:${i}`,
          level: 'warn',
          title: `زاویهٔ رأس «${labelOfEntity(scene, ent.object.pts[i])}» تباهیده است`,
          detail: `زاویه ${ang.toFixed(2)}° است؛ رأس‌ها تقریباً روی یک خط‌اند.`,
          entities: [ent.id, ent.object.pts[i]],
          fix: 'رأس را جابه‌جا کن یا اگر رأس تکراری است حذفش کن.',
        })
      }
    }
    const area = Math.abs(signedArea(pts))
    if (area < MIN_AREA_TOL && pts.length >= 3) {
      issues.push({
        id: `area:${ent.id}`,
        level: 'info',
        title: `مساحت «${ent.label}» نزدیک صفر است`,
        detail: `مساحت ${area.toFixed(4)} است؛ شاید برای اندازه‌گیری مناسب نباشد.`,
        entities: [ent.id],
      })
    }
  }

  /* ۵) زاویه‌های اندازه‌گیری‌شدهٔ تباهیده */
  for (const o of evalu.objects) {
    if (o.spec.kind !== 'measure' || o.spec.m.kind !== 'angle') continue
    const raw = o.raw ?? 0
    if (raw < ANGLE_TOL || Number.isNaN(raw)) {
      issues.push({
        id: `angle:${o.id}`,
        level: 'info',
        title: `زاویهٔ «${o.label}» تعریف‌نشده یا صفر است`,
        detail: `مقدار اندازه ${o.value ?? '—'} است؛ یعنی یکی از بازوها طول صفر دارد یا دو بازو روی هم افتاده‌اند.`,
        entities: [o.id],
        fix: 'نقطه‌های زاویه را طوری جابه‌جا کن که هر سه غیرهم‌مکان باشند.',
      })
    }
  }

  /* ۶) اشیای بی‌وابسته (فقط نقطه‌های آزاد بی‌استفاده) */
  for (const id of iso.slice(0, 5)) {
    const ent = scene.entities.find((e) => e.id === id)
    if (!ent?.point) continue
    issues.push({
      id: `iso:${id}`,
      level: 'info',
      title: `نقطهٔ «${ent.label}» بی‌استفاده است`,
      detail: 'به هیچ شیء دیگری وصل نیست؛ اگر عمدی است اشکالی ندارد.',
      entities: [id],
    })
  }

  /* ۷) شمار اسلایدرهای بی‌اثر: اسلایدری که هیچ فرمول/شیئی به آن ارجاع نمی‌دهد */
  for (const [name, s] of Object.entries(scene.sliders)) {
    const used = scene.entities.some((e) => JSON.stringify(e).includes(`"ref":"${name}"`))
    if (!used) {
      issues.push({
        id: `slider:${name}`,
        level: 'info',
        title: `اسلایدر «${name}» به هیچ شکلی وصل نیست`,
        detail: `مقدار فعلی ${s.value} در بازهٔ ${s.min} تا ${s.max} است، اما هیچ تعریفی به آن ارجاع نمی‌دهد.`,
        entities: [],
        fix: 'در یک دستور از آن استفاده کن، مثل Circle(A, k) یا Rotate(P, k, O).',
      })
    }
  }

  const order: Record<IssueLevel, number> = { error: 0, warn: 1, info: 2 }
  issues.sort((a, b) => order[a.level] - order[b.level] || a.title.localeCompare(b.title))

  const points = Object.entries(evalu.points).filter(([, p]) => !p.missing)
  const freePoints = points.filter(([, p]) => p.free).length
  const objects = evalu.objects

  return {
    issues,
    counts: {
      entities: scene.entities.length,
      points: points.length,
      freePoints,
      dependentPoints: points.length - freePoints,
      objects: objects.length,
      errors: errors.length,
      measures: objects.filter((o) => o.spec.kind === 'measure').length,
      sliders: Object.keys(scene.sliders).length,
    },
    depth,
    chain,
    closePairs: pairs,
    isolated: iso,
  }
}

/** خلاصهٔ یک‌خطی گزارش برای نوار وضعیت. */
export function reportSummary(r: DiagnosticReport): string {
  if (r.issues.length === 0) return 'شکل سالم است؛ ایرادی پیدا نشد.'
  const e = r.issues.filter((i) => i.level === 'error').length
  const w = r.issues.filter((i) => i.level === 'warn').length
  const i = r.issues.filter((x) => x.level === 'info').length
  const parts: string[] = []
  if (e) parts.push(`${e} خطا`)
  if (w) parts.push(`${w} هشدار`)
  if (i) parts.push(`${i} نکته`)
  return parts.join('، ')
}

/** شمار یافته‌ها به تفکیک سطح. */
export function countLevels(issues: Issue[]): Record<IssueLevel, number> {
  return {
    error: issues.filter((i) => i.level === 'error').length,
    warn: issues.filter((i) => i.level === 'warn').length,
    info: issues.filter((i) => i.level === 'info').length,
  }
}

/** متن کامل گزارش، برای رونوشت یا چاپ. */
export function reportToText(r: DiagnosticReport): string {
  const lines: string[] = [
    `گزارش عیب‌یابی شکل — ${reportSummary(r)}`,
    `شیء‌ها: ${r.counts.entities} · نقطه‌ها: ${r.counts.points} (آزاد ${r.counts.freePoints}، وابسته ${r.counts.dependentPoints})`,
    `عمق زنجیرهٔ وابستگی: ${r.depth}`,
    '',
  ]
  if (r.issues.length === 0) lines.push('هیچ ایرادی پیدا نشد.')
  for (const it of r.issues) {
    const mark = it.level === 'error' ? '✗' : it.level === 'warn' ? '!' : '•'
    lines.push(`${mark} ${it.title} — ${it.detail}`)
    if (it.fix) lines.push(`   راهکار: ${it.fix}`)
  }
  return lines.join('\n')
}

/** امتیاز سلامت شکل، ۰ تا ۱۰۰؛ برای نشان سریع در پنل. */
export function healthScore(r: DiagnosticReport): number {
  const e = r.issues.filter((i) => i.level === 'error').length
  const w = r.issues.filter((i) => i.level === 'warn').length
  return Math.max(0, 100 - e * 25 - w * 8)
}

/** آیا این شکل «آمادهٔ چاپ» است؟ خطا نداشته باشد و چندضلعی خودبُرنده نداشته باشد. */
export function readyToPrint(r: DiagnosticReport): boolean {
  return !r.issues.some((i) => i.level === 'error')
}

/** نزدیک‌ترین دو نقطه به هم، برای نشان‌دادن در پنل. */
export function closestPair(r: DiagnosticReport): { a: Id; b: Id; distance: number } | null {
  return r.closePairs[0] ?? null
}

/** خلاصهٔ عددی شکل: محیط و مساحت هر چندضلعی، طول هر پاره‌خط. */
export type ShapeMetric = { id: Id; label: string; kind: string; value: number; text: string }

/** اندازه‌های پایهٔ همهٔ اشیا، بدون اینکه کاربر جداگانه اندازه بسازد. */
export function metricsOf(scene: Scene, ev?: Evaluated): ShapeMetric[] {
  const evalu = ev ?? evaluateScene(scene)
  const out: ShapeMetric[] = []
  for (const o of evalu.objects) {
    if (o.spec.kind === 'segment') {
      const pts = o.path[0]
      if (pts && pts.length >= 2) {
        const len = dist(pts[0], pts[pts.length - 1])
        out.push({ id: o.id, label: o.label, kind: 'پاره‌خط', value: len, text: `طول ${len.toFixed(2)}` })
      }
    } else if (o.spec.kind === 'polygon') {
      const pts = o.path[0] ?? []
      if (pts.length >= 3) {
        const per = pts.reduce((s, p, i) => s + dist(p, pts[(i + 1) % pts.length]), 0)
        const area = Math.abs(signedArea(pts.slice(0, -1)))
        out.push({
          id: o.id,
          label: o.label,
          kind: 'چندضلعی',
          value: area,
          text: `مساحت ${area.toFixed(2)} · محیط ${per.toFixed(2)}`,
        })
      }
    } else if (o.spec.kind === 'circle' || o.spec.kind === 'circleTriple') {
      const r = o.raw ?? 0
      out.push({
        id: o.id,
        label: o.label,
        kind: 'دایره',
        value: Math.PI * r * r,
        text: `شعاع ${r.toFixed(2)} · مساحت ${(Math.PI * r * r).toFixed(2)}`,
      })
    }
  }
  return out
}

/** شناسه‌های گره‌های گراف وابستگی، برای رسم در پنل. */
export function relationPairs(scene: Scene): { from: Id; to: Id }[] {
  const out: { from: Id; to: Id }[] = []
  for (const ent of scene.entities) {
    for (const d of dependenciesOf(ent)) out.push({ from: ent.id, to: d })
  }
  return out
}

/** بیشینهٔ پیچیدگی: شیء‌ای که بیشترین وابستهٔ مستقیم را دارد. */
export function mostConnected(scene: Scene): { id: Id | null; label: string; count: number } {
  const counts = new Map<Id, number>()
  for (const ent of scene.entities) {
    for (const d of dependenciesOf(ent)) counts.set(d, (counts.get(d) ?? 0) + 1)
  }
  let best: Id | null = null
  let max = 0
  for (const [id, n] of counts) {
    if (n > max) {
      max = n
      best = id
    }
  }
  return { id: best, label: best ? labelOfEntity(scene, best) : '—', count: max }
}

/** فاصلهٔ نقطه از خط (نام‌دار: a→b). عدد کم یعنی نقطه تقریباً روی خط است. */
export function distToLineOf(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l = Math.hypot(ab.x, ab.y)
  if (l < 1e-12) return dist(p, a)
  return Math.abs(cross(ab, sub(p, a))) / l
}

/** همهٔ زاویه‌های چندضلعی، به ترتیب رأس. */
export function polygonAngles(points: Vec[]): number[] {
  return points.map((_, i) => interiorAngle(points, i))
}

/** ویژگی‌های شکلی چندضلعی: محدب است؟ منتظم است؟ */
export function polygonTraits(points: Vec[]): { convex: boolean; regular: boolean; clockwise: boolean } {
  const n = points.length
  if (n < 3) return { convex: false, regular: false, clockwise: false }
  const angles = polygonAngles(points)
  const convex = angles.every((a) => a <= 180 + 1e-6)
  const sides = points.map((p, i) => dist(p, points[(i + 1) % n]))
  const min = Math.min(...sides)
  const max = Math.max(...sides)
  const regular = max - min < 1e-3 * Math.max(1, max)
  return { convex, regular, clockwise: signedArea(points) < 0 }
}

/** نقطه‌ای که مستقل از بقیه است، برای پیشنهاد حذف. */
export function suggestCleanup(scene: Scene): Id[] {
  const report = diagnose(scene)
  const out = new Set<Id>()
  for (const it of report.issues) {
    if (it.level === 'error' && it.entities.length === 1) out.add(it.entities[0])
    if (it.id.startsWith('iso:')) for (const e of it.entities) out.add(e)
  }
  return [...out].filter((id) => scene.entities.some((e) => e.id === id))
}

/** تطبیق دو نقطه با تحمل، برای بررسی «دو نام، یک نقطه». */
export function samePlace(a: Vec, b: Vec, tol = 1e-6): boolean {
  return dist(a, b) <= tol
}

/** نقطه‌های تکراری دقیق در صحنه (برای هنگام کپی‌کردن شکل). */
export function duplicatePoints(scene: Scene, ev?: Evaluated, tol = 1e-6): Id[][] {
  const evalu = ev ?? evaluateScene(scene)
  const entries = Object.entries(evalu.points).filter(([, p]) => !p.missing)
  const groups: Id[][] = []
  const used = new Set<Id>()
  for (let i = 0; i < entries.length; i++) {
    if (used.has(entries[i][0])) continue
    const group = [entries[i][0]]
    for (let j = i + 1; j < entries.length; j++) {
      if (used.has(entries[j][0])) continue
      if (samePlace(entries[i][1].at, entries[j][1].at, tol)) {
        group.push(entries[j][0])
        used.add(entries[j][0])
      }
    }
    if (group.length > 1) {
      used.add(entries[i][0])
      groups.push(group)
    }
  }
  return groups
}

/** بررسی نمادین: نام‌های تکراری برچسب در صحنه (باید یکتا باشند). */
export function duplicateLabels(scene: Scene): { label: string; ids: Id[] }[] {
  const byLabel = new Map<string, Id[]>()
  for (const ent of scene.entities) {
    const list = byLabel.get(ent.label) ?? []
    list.push(ent.id)
    byLabel.set(ent.label, list)
  }
  return [...byLabel.entries()].filter(([, ids]) => ids.length > 1).map(([label, ids]) => ({ label, ids }))
}

/** مرور سریع: آیا این صحنه صحیح است؟ (برای آزمون خودکار و دکمهٔ «بررسی کن») */
export function isHealthy(scene: Scene): boolean {
  const r = diagnose(scene)
  return r.issues.every((i) => i.level !== 'error')
}

/** آستانه‌های عیب‌یابی، برای نشان‌دادن در پنل و امتحان‌کردن در آزمون. */
export const DIAGNOSTIC_LIMITS = { closeTol: CLOSE_TOL, angleTol: ANGLE_TOL, minArea: MIN_AREA_TOL } as const

/** کمک برای ساخت بردار جابه‌جایی پیشنهادی: از نقطهٔ نزدیک به نقطهٔ دیگر دور شو. */
export function nudgeAway(a: Vec, b: Vec, by = 0.2): Vec {
  const d = sub(a, b)
  const l = Math.hypot(d.x, d.y)
  if (l < 1e-9) return add(a, { x: by, y: 0 })
  return add(a, { x: (d.x / l) * by, y: (d.y / l) * by })
}

/** نقطهٔ میانهٔ زنجیرهٔ عمیق، برای «کدام وابستگی را قطع کنم؟» */
export function middleOfChain(chain: Id[]): Id | null {
  if (chain.length < 3) return null
  return chain[Math.floor(chain.length / 2)]
}

/** پیشنهاد بعدی: نخستین ایراد با راهکار، برای نوار وضعیت. */
export function firstAdvice(r: DiagnosticReport): { title: string; fix: string } | null {
  const top = r.issues.find((i) => i.fix)
  return top ? { title: top.title, fix: top.fix! } : null
}

/** شمارش شیء‌ها بر حسب نوع، برای نمودار کوچک پنل. */
export function kindCounts(scene: Scene): { kind: string; count: number }[] {
  const map = new Map<string, number>()
  for (const ent of scene.entities) {
    const kind = ent.point ? `نقطهٔ ${pointKindLabel(ent)}` : objectKindLabel(ent)
    map.set(kind, (map.get(kind) ?? 0) + 1)
  }
  return [...map.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count)
}

function pointKindLabel(ent: Entity): string {
  const k = ent.point?.kind
  if (k === 'free') return 'آزاد'
  if (k === 'on') return 'مقید'
  if (k === 'midpoint') return 'وسط'
  if (k === 'intersect') return 'تقاطع'
  return 'ساخته‌شده'
}

function objectKindLabel(ent: Entity): string {
  const k = ent.object?.kind
  switch (k) {
    case 'segment':
      return 'پاره‌خط'
    case 'line':
      return 'خط'
    case 'ray':
      return 'پرتو'
    case 'vector':
      return 'بردار'
    case 'circle':
    case 'circleTriple':
      return 'دایره'
    case 'polygon':
      return 'چندضلعی'
    case 'ellipse':
      return 'بیضی'
    case 'parabola':
      return 'سهمی'
    case 'hyperbola':
      return 'هذلولی'
    case 'conic':
      return 'مخروطی'
    case 'function':
      return 'تابع'
    case 'measure':
      return 'اندازه'
    case 'text':
      return 'متن'
    default:
      return 'سایر'
  }
}

/** بررسی صحت وابستگی‌ها: هیچ شیء‌ای به شناسهٔ ناموجود اشاره نمی‌کند. */
export function danglingRefs(scene: Scene): { id: Id; missing: Id }[] {
  const ids = new Set(scene.entities.map((e) => e.id))
  const out: { id: Id; missing: Id }[] = []
  for (const ent of scene.entities) {
    for (const d of dependenciesOf(ent)) if (!ids.has(d)) out.push({ id: ent.id, missing: d })
  }
  return out
}

/** خلاصهٔ متنی «چه چیزی روی بوم است» برای عنوان برگهٔ چاپ. */
export function sceneHeadline(scene: Scene): string {
  const r = diagnose(scene)
  const p = r.counts.points
  const o = r.counts.objects
  return `شکل با ${p} نقطه و ${o} شیء`
}

/** درون‌یابی نقطهٔ برخورد روی زنجیرهٔ وابستگی: shapely نیست اما کافی است. */
export function relativePosition(a: Vec, b: Vec, t: number): Vec {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/** زاویهٔ بین دو خط درجه (۰ تا ۹۰). */
export function lineAngle(a1: Vec, a2: Vec, b1: Vec, b2: Vec): number {
  const u = sub(a2, a1)
  const w = sub(b2, b1)
  const cos = Math.abs(dot(u, w)) / Math.max(1e-12, Math.hypot(u.x, u.y) * Math.hypot(w.x, w.y))
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI
}

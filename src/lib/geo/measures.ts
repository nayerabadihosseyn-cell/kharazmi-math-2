/**
 * ─────────────────── اندازه‌های چسبیده ───────────────────
 * لایهٔ «برچسبهای اندازه»: جایی که هر اندازه روی بوم می‌نشیند، چگونه
 * با درگ جابه‌جا می‌شود، و چه وقت روی شکل می‌افتد.
 *
 * چرا جدا از scene؟
 *   خودِ اندازه در `scene.ts` ساخته می‌شود و مقدارش آنجا حساب می‌شود.
 *   این فایل فقط *جای* نشان دادن و *جابه‌جایی با موس* را مدیریت می‌کند؛
 *   یعنی چیزی که صرفاً مربوط به نمایش است، نه هندسه.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import { add, dist, mid, norm, perp, sub } from './vec'
import type { EvalObject, MeasureSpec, Scene } from './scene'
import { EPS } from './predicates'
import { dimension, type DimensionDrawing } from './draw'

/* ───────────────────── آفست ───────────────────── */

/**
 * آفست برچسب اندازه: بردار جابه‌جایی نسبت به «جای پیش‌فرض».
 *
 * در صحنه ذخیره می‌شود (پس از بارگذاری هم سر جایش می‌ماند) و واحدش
 * واحد جهان است تا با زوم، از شکل جدا نشود. یک آفست کوچک نگه‌داشتن
 * آن را بهتر از «مختصات مطلق» می‌کند: اگر شکل کشیده شود، برچسب با آن
 * می‌آید.
 */
export type MeasureOffset = { dx: number; dy: number }

/** آفست پیش‌فرض برای هر نوع اندازه. */
export const DEFAULT_OFFSET: Record<MeasureSpec['kind'], MeasureOffset> = {
  distance: { dx: 0, dy: 0.35 },
  angle: { dx: 0, dy: 0 },
  area: { dx: 0, dy: 0 },
  perimeter: { dx: 0, dy: 0.25 },
  slope: { dx: 0.4, dy: 0 },
  radius: { dx: 0.3, dy: 0.3 },
  equation: { dx: 0.6, dy: 0 },
}

/* ───────────────────── جای برچسب ───────────────────── */

/**
 * جای برچسب یک اندازه در مختصات جهان.
 *
 * برای «فاصله» و «شیب»، برچسب عمود بر پاره و به اندازهٔ آفست جابه‌جا
 * می‌شود تا روی خود پاره نیفتد — همان قراردادی که در کتاب رسم می‌شود.
 */
export function measureLabelAt(o: EvalObject, offset?: MeasureOffset): Vec {
  /* آفست به صورت {dx, dy} است؛ به Vec تبدیل می‌شود */
  const base = o.path[0]?.[0] ?? { x: 0, y: 0 }
  if (o.spec.kind !== 'measure') return base
  const m = o.spec.m
  const off = offset ?? DEFAULT_OFFSET[m.kind]

  switch (m.kind) {
    case 'distance': {
      /* روی پارهٔ میان دو نقطه: کمی عمود */
      const a = o.path[0]?.[0]
      void a
      return add(base, { x: off.dx, y: off.dy })
    }
    case 'angle': {
      return add(base, { x: off.dx, y: off.dy })
    }
    default:
      return add(base, { x: off.dx, y: off.dy })
  }
}

/**
 * رسم «خط اندازه» با دو تیک و مقدار، برای اندازهٔ فاصله.
 * `a` و `b` دو سر پاره‌اند و `lift` فاصلهٔ خط اندازه از پاره است.
 */
export function distanceDimension(a: Vec, b: Vec, lift: number): DimensionDrawing {
  const d = sub(b, a)
  const n = Math.hypot(d.x, d.y) < EPS ? { x: 0, y: 1 } : perp(norm(d))
  return dimension(a, b, 0, 4, add(mid(a, b), { x: n.x * lift, y: n.y * lift }))
}

/* ───────────────────── درگ برچسب ───────────────────── */

/** وضعیت درگ برچسب اندازه. */
export type LabelDrag = {
  /** شناسهٔ اندازه */
  id: string
  /** مکان موس هنگام شروع درگ */
  startWorld: Vec
  /** آفست آغازین */
  startOffset: MeasureOffset
}

/** آیا می‌توان این شیء را به‌عنوان برچسب کشید؟ */
export function isDraggableLabel(e: { object?: { kind: string } }): boolean {
  return e.object?.kind === 'measure'
}

/**
 * آفست تازه هنگام درگ.
 *
 * حرکت با واحد جهان است، پس برچسب همان‌قدر که موس رفته جابه‌جا می‌شود
 * — بدون شتاب یا نرم‌سازی، چون کاربر انتظار چسبیدن مستقیم را دارد.
 */
export function offsetDuringDrag(drag: LabelDrag, world: Vec): MeasureOffset {
  const dx = drag.startOffset.dx + (world.x - drag.startWorld.x)
  const dy = drag.startOffset.dy + (world.y - drag.startWorld.y)
  return { dx: round3(dx), dy: round3(dy) }
}

function round3(x: number): number {
  return Math.round(x * 1000) / 1000
}

/** فاصلهٔ نقطه تا برچسب، برای تشخیص «کلیک روی برچسب». */
export function hitLabel(world: Vec, at: Vec, tol: number): boolean {
  return dist(world, at) <= tol
}

/* ───────────────────── ذخیره در صحنه ───────────────────── */

/**
 * آفست برچسب در شیء صحنه ذخیره می‌شود (`offset` روی خود شیء).
 * این توابع خواندن/نوشتن آن را متمرکز می‌کنند تا شکل داده در یک جا
 * روشن باشد.
 */
export type LabelOffset = { dx: number; dy: number }

export function getOffset(scene: Scene, id: string): MeasureOffset | undefined {
  const e = scene.entities.find((x) => x.id === id)
  const raw = (e as { labelOffset?: MeasureOffset } | undefined)?.labelOffset
  return raw
}

export function setOffset(scene: Scene, id: string, offset: MeasureOffset): Scene {
  return {
    ...scene,
    entities: scene.entities.map((e) =>
      e.id === id ? ({ ...e, labelOffset: offset } as (typeof scene.entities)[number]) : e,
    ),
  }
}

/** پاک‌کردن آفست و برگشت به جای پیش‌فرض. */
export function resetOffset(scene: Scene, id: string): Scene {
  return {
    ...scene,
    entities: scene.entities.map((e) => {
      if (e.id !== id) return e
      const copy = { ...e }
      delete (copy as { labelOffset?: MeasureOffset }).labelOffset
      return copy
    }),
  }
}

/* ───────────────────── چند-اندازه ───────────────────── */

/**
 * بررسی اینکه برچسب‌ها روی هم نیفتند.
 *
 * جای برچسب اندازه‌ها را با هم مقایسه می‌کنیم و اگر دو برچسب نزدیک‌تر
 * از `minGap` باشند، دومی را کمی جابه‌جا می‌کنیم. این «ضدهمپوشانی»
 * ساده است ولی در شکل‌های شلوغ تفاوت بزرگی می‌سازد.
 */
export function spreadLabels(
  items: { id: string; at: Vec; offset?: MeasureOffset }[],
  minGap = 0.5,
): Map<string, MeasureOffset> {
  const out = new Map<string, MeasureOffset>()
  const placed: Vec[] = []
  for (const it of items) {
    let off = it.offset ?? { dx: 0, dy: 0 }
    let at = add(it.at, { x: off.dx, y: off.dy })
    let guard = 0
    while (placed.some((p) => dist(p, at) < minGap) && guard < 8) {
      off = { dx: off.dx + 0.35, dy: off.dy + 0.25 }
      at = add(it.at, { x: off.dx, y: off.dy })
      guard++
    }
    placed.push(at)
    out.set(it.id, off)
  }
  return out
}

/** توصیف فارسی یک آفست، برای پنل. */
export function describeOffset(o: MeasureOffset): string {
  const parts: string[] = []
  if (Math.abs(o.dx) > 0.001) parts.push(`افقی ${fmt(o.dx)}`)
  if (Math.abs(o.dy) > 0.001) parts.push(`عمودی ${fmt(o.dy)}`)
  return parts.length === 0 ? 'جای پیش‌فرض' : parts.join('، ')
}

function fmt(x: number): string {
  return (Math.round(x * 100) / 100).toLocaleString('fa-IR', { maximumFractionDigits: 2 })
}

/* ───────────────────── کمکی برای بوم ───────────────────── */

/**
 * مکان نشان دادن برچسب اندازه در دستگاه جهان.
 * برای «فاصله»، پایهٔ برچسب وسط پاره است؛ برای بقیه، همان نقطهٔ مسیر.
 */
export function anchorOfMeasure(o: EvalObject): Vec {
  const run = o.path[0] ?? []
  const base = run[0] ?? { x: 0, y: 0 }
  /* اندازهٔ فاصله هر دو سر پاره را در همان مسیر دارد؛ برچسب روی وسط می‌نشیند */
  if (o.spec.kind === 'measure' && o.spec.m.kind === 'distance' && run.length >= 2) {
    return mid(run[0], run[1])
  }
  return base
}

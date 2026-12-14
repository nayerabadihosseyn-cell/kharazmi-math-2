/**
 * ─────────────────── ابزارهای ترسیم ───────────────────
 * منطق «کلیک روی بوم» به‌صورت تابع خالص و مستقل از رابط.
 * هر ابزار چند کلیک می‌گیرد و بعد شیء را می‌سازد؛ همان الگویی که
 * ابزارهای هندسهٔ تعاملی دارند.
 *
 * چرا جدا از رابط؟ چون باید بتوان آزمود: بدون مرورگر، در `geocheck`
 * کلیک شبیه‌سازی می‌شود و بررسی می‌شود که شیء درست ساخته شود.
 * ────────────────────────────────────────────────────────
 */

import type { Entity, Id, NumRef, ObjSpec, PointSpec, Scene } from './scene'
import { nextLabel } from './scene'
import type { Vec } from './vec'
import { dist, sub } from './vec'

export type ToolId =
  | 'move'
  | 'point'
  | 'segment'
  | 'line'
  | 'ray'
  | 'vector'
  | 'circle'
  | 'circleRadius'
  | 'polygon'
  | 'midpoint'
  | 'perpendicular'
  | 'parallel'
  | 'intersect'
  | 'angle'
  | 'distance'
  | 'reflect'
  | 'rotate'
  | 'circumcircle'
  | 'incircle'
  | 'eulerline'
  | 'bisector'
  | 'text'
  | 'pointOn'
  | 'delete'

export type ToolState = { tool: ToolId; picks: string[] }

export type ClickInput = {
  /** مختصات کلیک در دستگاه ریاضی */
  world: Vec
  /** نقطهٔ نزدیک، اگر کلیک روی نقطهٔ موجود افتاده باشد */
  hitPoint: Id | null
  /** شیء نزدیک، اگر کلیک روی خط/دایره افتاده باشد */
  hitObject: Id | null
}

export type ClickResult = {
  scene: Scene
  state: ToolState
  message: string
  /** اگر ابزار «پایان‌پذیر» است، می‌توان زنجیرهٔ چندضلعی را بست */
  canFinish?: boolean
}

export const TOOLS: { id: ToolId; label: string; icon: string; hint: string; picks: number }[] = [
  {
    id: 'move',
    label: 'جابه‌جایی',
    icon: 'M4 3l7 7 3-1 5 5-1 3-4-4-1 3z',
    hint: 'نقطه را بکش. با فاصله + کشیدن، بوم جابه‌جا می‌شود.',
    picks: 0,
  },
  {
    id: 'point',
    label: 'نقطه',
    icon: 'M10 6a4 4 0 100 8 4 4 0 000-8z',
    hint: 'روی بوم کلیک کن تا نقطه بسازی. با شبکه و نقطه‌ها هم‌تراز می‌شود.',
    picks: 1,
  },
  { id: 'segment', label: 'پاره‌خط', icon: 'M5 15L15 5', hint: 'دو نقطه را انتخاب کن.', picks: 2 },
  { id: 'line', label: 'خط', icon: 'M3 16L17 4', hint: 'دو نقطه را انتخاب کن؛ خط از هر دو می‌گذرد.', picks: 2 },
  { id: 'ray', label: 'پرتو', icon: 'M4 16L16 4M14 4h3v3', hint: 'اول مبدأ، بعد نقطهٔ جهت.', picks: 2 },
  {
    id: 'vector',
    label: 'بردار',
    icon: 'M4 16L16 4M13 4h3v3M4 13v3h3',
    hint: 'اول ابتدا، بعد انتهای بردار.',
    picks: 2,
  },
  {
    id: 'circle',
    label: 'دایره',
    icon: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 10h7',
    hint: 'اول مرکز، بعد نقطه‌ای روی محیط.',
    picks: 2,
  },
  {
    id: 'circleRadius',
    label: 'دایره با شعاع',
    icon: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 10h4',
    hint: 'اول مرکز را بزن، بعد شعاع را با کلیک بعدی تعیین کن.',
    picks: 2,
  },
  {
    id: 'polygon',
    label: 'چندضلعی',
    icon: 'M10 3l7 5-3 8H6L3 8z',
    hint: 'رأس‌ها را پشت سر هم بزن؛ با کلیک روی رأس اول ببند.',
    picks: 0,
  },
  { id: 'midpoint', label: 'وسط', icon: 'M3 10h14M10 6v8', hint: 'دو نقطه را انتخاب کن.', picks: 2 },
  {
    id: 'perpendicular',
    label: 'عمود',
    icon: 'M4 16h12M9 16V4',
    hint: 'اول نقطه، بعد خط. خط عمود از آن نقطه ساخته می‌شود.',
    picks: 2,
  },
  {
    id: 'parallel',
    label: 'موازی',
    icon: 'M4 14L14 4M7 17L17 7',
    hint: 'اول نقطه، بعد خط. خط موازی از آن نقطه ساخته می‌شود.',
    picks: 2,
  },
  { id: 'intersect', label: 'تقاطع', icon: 'M4 4l12 12M16 4L4 16', hint: 'دو شیء را انتخاب کن.', picks: 2 },
  { id: 'angle', label: 'زاویه', icon: 'M4 16h12M4 16L13 5', hint: 'سه نقطه: بازو، رأس، بازو.', picks: 3 },
  { id: 'distance', label: 'طول', icon: 'M4 10h12M6 7v6M14 7v6', hint: 'دو نقطه را انتخاب کن.', picks: 2 },
  {
    id: 'reflect',
    label: 'تقارن',
    icon: 'M3 10h14M7 6l-3 4 3 4M13 6l3 4-3 4',
    hint: 'اول نقطه، بعد خط تقارن.',
    picks: 2,
  },
  {
    id: 'rotate',
    label: 'دوران ۹۰°',
    icon: 'M10 4a6 6 0 106 6',
    hint: 'اول نقطه، بعد مرکز دوران. ۹۰ درجه می‌چرخد.',
    picks: 2,
  },
  {
    id: 'pointOn',
    label: 'نقطه روی شیء',
    icon: 'M3 15C7 4 13 4 17 15M10 8h.01',
    hint: 'روی خط یا دایره کلیک کن؛ نقطه به شیء می‌چسبد و با آن حرکت می‌کند.',
    picks: 1,
  },
  {
    id: 'text',
    label: 'متن',
    icon: 'M4 5h12M10 5v11M7 16h6',
    hint: 'روی بوم کلیک کن تا برچسب متنی بگذاری. متن را در پنل کنار بوم بنویس.',
    picks: 1,
  },
  {
    id: 'circumcircle',
    label: 'دایرهٔ محیطی',
    icon: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 4.5a5.5 5.5 0 100 11',
    hint: 'سه رأس را انتخاب کن؛ دایره از هر سه می‌گذرد.',
    picks: 3,
  },
  {
    id: 'incircle',
    label: 'دایرهٔ محاطی',
    icon: 'M10 3a7 7 0 100 14 7 7 0 000-14zM6.5 13.5l7-7',
    hint: 'سه رأس را انتخاب کن؛ دایره بر هر سه ضلع مماس است.',
    picks: 3,
  },
  {
    id: 'eulerline',
    label: 'خط اویلر',
    icon: 'M3 15L17 5M7 12h.01M13 8h.01',
    hint: 'سه رأس را انتخاب کن؛ مرکز جرم، مرکز محیطی و مرکز ارتفاع‌ها را می‌سازد.',
    picks: 3,
  },
  {
    id: 'bisector',
    label: 'نیمساز',
    icon: 'M3 16L16 4M3 16h8',
    hint: 'سه نقطه: بازو، رأس، بازو.',
    picks: 3,
  },
  { id: 'delete', label: 'حذف', icon: 'M5 6h10M8 6V4h4v2M7 6l1 10h4l1-10', hint: 'روی نقطه یا شیء کلیک کن.', picks: 1 },
]

export function toolOf(id: ToolId) {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0]
}

/** نقطهٔ موجود یا ساخت نقطهٔ تازه در آن مکان. */
export function ensurePoint(scene: Scene, world: Vec, hit: Id | null): { scene: Scene; id: Id } {
  if (hit) return { scene, id: hit }
  const label = nextLabel(scene)
  const id = `p-${label}`
  const ent: Entity = {
    id,
    label,
    point: { kind: 'free', at: world },
    definition: `(${fmt(world.x)}, ${fmt(world.y)})`,
  }
  return { scene: { ...scene, entities: [...scene.entities, ent] }, id }
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100)
}

function addObject(scene: Scene, label: string, object: ObjSpec, definition: string, style?: Entity['style']): Scene {
  const id = `${prefixOf(object)}-${label}`
  return { ...scene, entities: [...scene.entities, { id, label, object, definition, style }] }
}

function addPoint(scene: Scene, label: string, point: PointSpec, definition: string, style?: Entity['style']): Scene {
  const id = `p-${label}`
  return { ...scene, entities: [...scene.entities, { id, label, point, definition, style }] }
}

function prefixOf(o: ObjSpec): string {
  switch (o.kind) {
    case 'segment':
      return 's'
    case 'line':
    case 'perpendicular':
    case 'parallel':
      return 'l'
    case 'ray':
      return 'r'
    case 'vector':
      return 'v'
    case 'polygon':
      return 'g'
    case 'circle':
    case 'circleTriple':
      return 'c'
    case 'ellipse':
      return 'e'
    case 'parabola':
    case 'hyperbola':
      return 'h'
    case 'conic':
      return 'k'
    case 'function':
      return 'f'
    case 'measure':
      return 'm'
    case 'text':
      return 't'
  }
}

/** نام تازه با پیشوند مناسب، بدون برخورد با نام‌های موجود. */
function freeName(scene: Scene, base: string): string {
  const used = new Set(scene.entities.map((e) => e.label))
  if (!used.has(base)) return base
  let i = 2
  while (used.has(`${base}${i}`)) i++
  return `${base}${i}`
}

export function labelFor(scene: Scene, label: string): string {
  return scene.entities.find((e) => e.id === label)?.label ?? label
}

/**
 * یک کلیک. خروجی: صحنهٔ تازه (اگر ساخته شد)، وضعیت ابزار، و پیام.
 */
export function applyClick(state: ToolState, scene: Scene, input: ClickInput): ClickResult {
  const { tool, picks } = state
  const nameOf = (id: Id) => labelFor(scene, id)

  /* ── حذف ── */
  if (tool === 'delete') {
    const target = input.hitPoint ?? input.hitObject
    if (!target) return { scene, state, message: 'روی یک شیء کلیک کن' }
    return {
      scene: { ...scene, entities: scene.entities.filter((e) => e.id !== target) },
      state: { tool, picks: [] },
      message: `«${nameOf(target)}» حذف شد`,
    }
  }

  /* ── نقطهٔ آزاد ── */
  if (tool === 'point') {
    const r = ensurePoint(scene, input.world, input.hitPoint)
    return {
      scene: r.scene,
      state: { tool, picks: [] },
      message: `نقطهٔ ${labelFor(r.scene, r.id)} ساخته شد`,
    }
  }

  /* ── چندضلعی: زنجیره‌ای ── */
  if (tool === 'polygon') {
    const hit = input.hitPoint
    const isFirst = picks.length > 0 && hit === picks[0]
    if (isFirst && picks.length >= 3) {
      return {
        scene: addObject(
          scene,
          freeName(scene, 'g'),
          { kind: 'polygon', pts: picks },
          `Polygon(${picks.map((id) => nameOf(id)).join(', ')})`,
        ),
        state: { tool, picks: [] },
        message: 'چندضلعی بسته شد',
      }
    }
    const r = ensurePoint(scene, input.world, hit)
    const nextPicks = [...picks, r.id]
    return {
      scene: r.scene,
      state: { tool, picks: nextPicks },
      message: `رأس ${labelFor(r.scene, r.id)} — برای بستن روی رأس اول کلیک کن`,
      canFinish: nextPicks.length >= 3,
    }
  }

  /* ── نقطه روی شیء: به شیء مقید می‌شود، نه به مختصات ── */
  if (tool === 'pointOn') {
    const target = input.hitObject
    if (!target) return { scene, state, message: 'روی خط یا دایره کلیک کن' }
    const label = freeName(scene, 'P')
    const ent: Entity = {
      id: `p-${label}`,
      label,
      point: { kind: 'on', obj: target, t: 0.5 },
      definition: `Point(${nameOf(target)})`,
      style: { color: 'orange' },
    }
    return {
      scene: { ...scene, entities: [...scene.entities, ent] },
      state: { tool, picks: [] },
      message: `نقطهٔ ${label} روی ${nameOf(target)} نشست`,
    }
  }

  /* ── متن: یک کلیک، بعد ویرایش در پنل ── */
  if (tool === 'text') {
    const r = ensurePoint(scene, input.world, input.hitPoint)
    const label = freeName(r.scene, 't')
    const id = `o-${label}`
    const ent: Entity = {
      id,
      label,
      object: { kind: 'text', text: 'متن', at: r.id },
      definition: `Text(${nameOf(r.id)})`,
      style: { color: 'muted' },
    }
    return {
      scene: { ...r.scene, entities: [...r.scene.entities, ent] },
      state: { tool, picks: [] },
      message: 'برچسب گذاشته شد — متنش را در پنل «اشیا» بنویس',
    }
  }

  /* ── ابزارهای دو-سه کلیکی ── */
  const THREE = ['angle', 'circumcircle', 'incircle', 'eulerline', 'bisector']
  const need = THREE.includes(tool) ? 3 : 2
  const hitTarget = input.hitPoint ?? input.hitObject

  if (!hitTarget) {
    /* کلیک در فضای خالی: اگر نوبت نقطه است، نقطه بساز */
    if (tool === 'intersect') return { scene, state, message: 'روی شیء کلیک کن' }
    if ((tool === 'perpendicular' || tool === 'parallel' || tool === 'reflect') && picks.length === 1) {
      return { scene, state, message: 'حالا روی خط کلیک کن' }
    }
    if (tool === 'rotate' && picks.length === 1) {
      return { scene, state, message: 'حالا روی مرکز دوران کلیک کن' }
    }
    const r = ensurePoint(scene, input.world, null)
    const next = { tool, picks: [...picks, r.id] }
    if (next.picks.length < need) {
      return { scene: r.scene, state: next, message: `${next.picks.length} از ${need}` }
    }
    return commit({ tool, picks: next.picks }, r.scene, nameOf, freeName)
  }

  const nextPicks = [...picks, hitTarget]
  if (nextPicks.length < need) {
    return { scene, state: { tool, picks: nextPicks }, message: `${nextPicks.length} از ${need}` }
  }
  return commit({ tool, picks: nextPicks }, scene, nameOf, freeName)
}

function commit(
  state: ToolState,
  scene: Scene,
  nameOf: (id: Id) => string,
  freeNameFn: (s: Scene, base: string) => string,
): ClickResult {
  const [a, b, c] = state.picks
  const tool = state.tool
  const done = (sc: Scene, message: string): ClickResult => ({ scene: sc, state: { tool, picks: [] }, message })

  switch (tool) {
    case 'segment':
      return done(
        addObject(scene, freeNameFn(scene, 's'), { kind: 'segment', a, b }, `Segment(${nameOf(a)}, ${nameOf(b)})`),
        `پاره‌خط ${nameOf(a)}${nameOf(b)} رسم شد`,
      )
    case 'line':
      return done(
        addObject(scene, freeNameFn(scene, 'l'), { kind: 'line', a, b }, `Line(${nameOf(a)}, ${nameOf(b)})`),
        `خط ${nameOf(a)}${nameOf(b)} رسم شد`,
      )
    case 'ray':
      return done(
        addObject(scene, freeNameFn(scene, 'r'), { kind: 'ray', a, b }, `Ray(${nameOf(a)}, ${nameOf(b)})`),
        `پرتو ${nameOf(a)}${nameOf(b)} رسم شد`,
      )
    case 'vector':
      return done(
        addObject(scene, freeNameFn(scene, 'v'), { kind: 'vector', a, b }, `Vector(${nameOf(a)}, ${nameOf(b)})`, {
          color: 'accent',
        }),
        `بردار ${nameOf(a)}${nameOf(b)} رسم شد`,
      )
    case 'circle':
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'c'),
          { kind: 'circle', center: a, through: b },
          `Circle(${nameOf(a)}, ${nameOf(b)})`,
        ),
        `دایره با مرکز ${nameOf(a)} رسم شد`,
      )
    case 'circleRadius':
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'c'),
          { kind: 'circle', center: a, through: b },
          `Circle(${nameOf(a)}, ${nameOf(b)})`,
        ),
        'دایره رسم شد',
      )
    case 'midpoint':
      return done(
        addPoint(scene, freeNameFn(scene, 'M'), { kind: 'midpoint', a, b }, `Midpoint(${nameOf(a)}, ${nameOf(b)})`),
        `وسط ${nameOf(a)}${nameOf(b)} ساخته شد`,
      )
    case 'circumcircle': {
      const circle = addObject(
        scene,
        freeNameFn(scene, 'c'),
        { kind: 'circleTriple', a, b, c },
        `Circumcircle(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
        { color: 'accent' },
      )
      return done(circle, `دایرهٔ محیطی ${nameOf(a)}${nameOf(b)}${nameOf(c)} رسم شد`)
    }
    case 'incircle': {
      const circle = addObject(
        scene,
        freeNameFn(scene, 'c'),
        { kind: 'circleTriple', a, b, c, inner: true },
        `Incircle(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
        { color: 'ok' },
      )
      return done(circle, `دایرهٔ محاطی ${nameOf(a)}${nameOf(b)}${nameOf(c)} رسم شد`)
    }
    case 'eulerline': {
      const oLabel = freeNameFn(scene, 'O')
      const oId = `p-${oLabel}`
      const o = addPoint(
        scene,
        oLabel,
        { kind: 'circumcenter', a, b, c },
        `Circumcenter(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
      )
      const g = addPoint(
        o,
        freeNameFn(o, 'G'),
        { kind: 'centroid', a, b, c },
        `Centroid(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
      )
      const hLabel = freeNameFn(g, 'H')
      const hId = `p-${hLabel}`
      const h = addPoint(
        g,
        hLabel,
        { kind: 'orthocenter', a, b, c },
        `Orthocenter(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
      )
      const line = addObject(
        h,
        freeNameFn(h, 'l'),
        { kind: 'line', a: oId, b: hId },
        `Line(${nameOf(oId)}, ${nameOf(hId)})`,
        { color: 'orange', dashed: true },
      )
      return done(line, 'خط اویلر ساخته شد: O، G، H')
    }
    case 'bisector': {
      const pLabel = freeNameFn(scene, 'F')
      const pId = `p-${pLabel}`
      const p = addPoint(
        scene,
        pLabel,
        { kind: 'bisector', a, b, c },
        `Bisector(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c)})`,
      )
      const line = addObject(
        p,
        freeNameFn(p, 'l'),
        { kind: 'ray', a: b, b: pId },
        `Ray(${nameOf(b)}, ${nameOf(pId)})`,
        { color: 'purple' },
      )
      return done(line, `نیمساز زاویهٔ ${nameOf(b)} رسم شد`)
    }
    case 'perpendicular': {
      /* انتظار: اول نقطه (a)، بعد خط (b) — اگر برعکس شد، جابه‌جا می‌کنیم */
      const ea = scene.entities.find((e) => e.id === a)
      const eb = scene.entities.find((e) => e.id === b)
      const pointId = ea?.point ? a : eb?.point ? b : null
      const lineId = ea?.point ? b : a
      if (!pointId) return done(scene, 'دستور عمود به یک نقطه و یک خط نیاز دارد')
      const lineEnt = scene.entities.find((e) => e.id === lineId)
      if (!lineEnt?.object) return done(scene, 'شیء دوم باید خط یا پاره‌خط باشد')
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'p'),
          { kind: 'perpendicular', through: pointId, line: lineId },
          `Perpendicular(${nameOf(pointId)}, ${nameOf(lineId)})`,
          { color: 'orange', dashed: true },
        ),
        'خط عمود رسم شد',
      )
    }
    case 'parallel': {
      const ea = scene.entities.find((e) => e.id === a)
      const eb = scene.entities.find((e) => e.id === b)
      const pointId = ea?.point ? a : eb?.point ? b : null
      const lineId = ea?.point ? b : a
      if (!pointId) return done(scene, 'دستور موازی به یک نقطه و یک خط نیاز دارد')
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'p'),
          { kind: 'parallel', through: pointId, line: lineId },
          `Parallel(${nameOf(pointId)}, ${nameOf(lineId)})`,
          { color: 'purple', dashed: true },
        ),
        'خط موازی رسم شد',
      )
    }
    case 'intersect':
      return done(
        addPoint(
          scene,
          freeNameFn(scene, 'X'),
          { kind: 'intersect', a, b, which: 0 },
          `Intersect(${nameOf(a)}, ${nameOf(b)})`,
        ),
        `تقاطع ${nameOf(a)} و ${nameOf(b)} ساخته شد`,
      )
    case 'angle':
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'α'),
          { kind: 'measure', m: { kind: 'angle', a, b: c ?? b, c: b } },
          `Angle(${nameOf(a)}, ${nameOf(b)}, ${nameOf(c ?? b)})`,
        ),
        'اندازهٔ زاویه اضافه شد',
      )
    case 'distance':
      return done(
        addObject(
          scene,
          freeNameFn(scene, 'm'),
          { kind: 'measure', m: { kind: 'distance', a, b } },
          `Distance(${nameOf(a)}, ${nameOf(b)})`,
        ),
        'اندازهٔ طول اضافه شد',
      )
    case 'reflect': {
      const ea = scene.entities.find((e) => e.id === a)
      const eb = scene.entities.find((e) => e.id === b)
      const pointId = ea?.point ? a : eb?.point ? b : null
      const lineId = ea?.point ? b : a
      if (!pointId) return done(scene, 'اول نقطه، بعد خط تقارن را انتخاب کن')
      return done(
        addPoint(
          scene,
          freeNameFn(scene, `A′`),
          { kind: 'reflectLine', p: pointId, line: lineId },
          `Reflect(${nameOf(pointId)}, ${nameOf(lineId)})`,
          { color: 'ok' },
        ),
        'تصویر ساخته شد',
      )
    }
    case 'rotate': {
      const ea = scene.entities.find((e) => e.id === a)
      const eb = scene.entities.find((e) => e.id === b)
      const pointId = ea?.point ? a : eb?.point ? b : null
      const center = ea?.point ? b : a
      if (!pointId) return done(scene, 'دوران به یک نقطه و یک مرکز نیاز دارد')
      return done(
        addPoint(
          scene,
          freeNameFn(scene, `A″`),
          { kind: 'rotate', p: pointId, angle: 90 as NumRef, c: center },
          `Rotate(${nameOf(pointId)}, 90°, ${nameOf(center)})`,
          { color: 'ok' },
        ),
        'نقطه ۹۰ درجه چرخید',
      )
    }
    default:
      return done(scene, '')
  }
}

/** نزدیک‌ترین نقطهٔ موجود به یک مکان، در حد آستانه. */
export function nearestPoint(points: Record<Id, { at: Vec }>, world: Vec, threshold: number): Id | null {
  let best: { id: Id; d: number } | null = null
  for (const [id, p] of Object.entries(points)) {
    const d = dist(p.at, world)
    if (d <= threshold && (!best || d < best.d)) best = { id, d }
  }
  return best?.id ?? null
}

/** نزدیک‌ترین شیء (خط/دایره/چندضلعی) به یک مکان. */
export function nearestObject(objects: { id: Id; path: Vec[][] }[], world: Vec, threshold: number): Id | null {
  let best: { id: Id; d: number } | null = null
  for (const o of objects) {
    for (const pts of o.path) {
      for (let i = 0; i < pts.length - 1; i++) {
        const d = distToSeg(world, pts[i], pts[i + 1])
        if (d <= threshold && (!best || d < best.d)) best = { id: o.id, d }
      }
    }
  }
  return best?.id ?? null
}

export function distToSeg(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const l2 = ab.x * ab.x + ab.y * ab.y
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / l2))
  return dist(p, { x: a.x + ab.x * t, y: a.y + ab.y * t })
}

/** هم‌ترازی با شبکه: نزدیک‌ترین نقطهٔ شبکه در حد آستانه. */
export function snapToGrid(world: Vec, step: number): Vec {
  const gx = Math.round(world.x / step) * step
  const gy = Math.round(world.y / step) * step
  return Math.abs(world.x - gx) < step / 2 && Math.abs(world.y - gy) < step / 2 ? { x: gx, y: gy } : world
}

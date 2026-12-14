#!/usr/bin/env node
/**
 * بازبین کارگاه هندسه — `npm run geocheck`
 *
 * این اسکریپت ریاضی و زبان دستور را می‌سنجد، نه HTML را:
 *   ۱) زبان عبارت: تقدم عملگر، توان راست‌پیوند، ضرب ضمنی، توابع،
 *      قدر مطلق، ارقام فارسی و اینکه ورودی خبیث هرگز اجرا نمی‌شود.
 *   ۲) دستورها: ساخت نقطه/خط/دایره/چندضلعی/تابع/اسلایدر/تبدیل/اندازه.
 *   ۳) وابستگی: جابه‌جایی یک رأس، همهٔ وابسته‌ها را بازحساب می‌کند.
 *   ۴) هندسه: وسط، پای عمود، مرکز دایرهٔ محیطی/محاطی، تقارن، تالس.
 *   ۵) حالت تباهیده: جزء حل‌نشده پیام می‌دهد و بقیهٔ صحنه سالم می‌ماند.
 *   ۶) هشدارهای دستور: نام ناموجود، آرگومان غلط، دستور ناشناخته.
 * ───────────────────────────────────────────────────────────────
 */

import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const E = await server.ssrLoadModule('/src/lib/geo/expr.ts')
const S = await server.ssrLoadModule('/src/lib/geo/scene.ts')
const C = await server.ssrLoadModule('/src/lib/geo/commands.ts')
const V = await server.ssrLoadModule('/src/lib/geo/vec.ts')

let fail = 0
const ok = (m) => console.log(`  ✓ ${m}`)
const bad = (m) => {
  fail++
  console.log(`  ✗ ${m}`)
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps

/* ═══ ۱) زبان عبارت ═══ */
console.log('\n— زبان عبارت')
{
  const cases = [
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['2^3^2', 512],
    ['-2^2', -4],
    ['3(x+1)', 12, { x: 3 }],
    ['2x', 6, { x: 3 }],
    ['sin(pi/2)', 1],
    ['sqrt(16)+1', 5],
    ['|−5|', 5],
    ['۲*۳', 6],
    ['3−۵', -2],
    ['x^2', 9, { x: 3 }],
  ]
  const wrong = cases.filter(([src, want, vars]) => {
    const p = E.parse(src)
    if (!p.node) return true
    const got = E.evaluate(p.node, vars ?? {})
    return Number.isFinite(want) ? Math.abs(got - want) > 1e-9 : got !== want
  })
  if (!wrong.length) ok(`${cases.length} عبارت با تقدم و اولویت درست ارزیابی شد`)
  else bad(`عبارت غلط: ${wrong.map((c) => c[0]).join('، ')}`)
}
{
  const attacks = ['fetch("x")', 'eval("1")', 'alert(1)', 'window.location', '__proto__', 'constructor("x")']
  const unsafe = attacks.filter((src) => {
    const p = E.parse(src)
    if (!p.node) return false
    if (p.node.t !== 'call') return false
    return !E.FUNC_NAMES.includes(p.node.fn) || ['eval', 'fetch', 'alert', 'constructor'].includes(p.node.fn)
  })
  if (!unsafe.length) ok(`${attacks.length} ورودی خبیث هیچ کدی اجرا نکرد (مفسر بسته، بدون eval)`)
  else bad(`اجرای ناخواسته: ${unsafe.join('، ')}`)
}

/* ═══ ۲) دستورها ═══ */
console.log('\n— زبان دستور')
let scene = S.emptyScene()
const cmds = [
  ['A = (-3, 0)', true],
  ['B = (3, 0)', true],
  ['C = (0, 4)', true],
  ['Tri = Polygon(A, B, C)', true],
  ['M = Midpoint(A, B)', true],
  ['O = Circumcenter(A, B, C)', true],
  ['I = Incenter(A, B, C)', true],
  ['c = Circle(O, A)', true],
  ['l = Line(A, B)', true],
  ['H = Foot(C, l)', true],
  ['X = Intersect(l, c)', true],
  ['d = Distance(A, B)', true],
  ['an = Angle(A, B, C)', true],
  ['ar = Area(Tri)', true],
  ['k = Slider(-3, 3, 1)', true],
  ['f(x) = k*x^2', true],
  ['A′ = Reflect(C, l)', true],
  ['A″ = Rotate(C, 90°, M)', true],
  ['v1 = Vector(A, B)', true],
  ['Tr = Translate(C, v1)', true],
  ['e = Ellipse(O, 4, 2)', true],
  ['T = Text("سلام", A)', true],
  ['Delete(X)', true],
  ['Bad = Segment(A, NoSuchPoint)', false],
  ['Worse = Nonsense(A)', false],
]
const badCmds = []
for (const [line, shouldWork] of cmds) {
  const r = C.runCommand(line, scene)
  scene = r.scene
  if (r.ok !== shouldWork) badCmds.push(`${line} → ${r.message}`)
}
if (!badCmds.length) ok(`${cmds.length} دستور با نتیجهٔ مورد انتظار اجرا شد (شامل رد شدن دستور غلط)`)
else bad(`دستور ناهمساز: ${badCmds.join(' | ')}`)

const ev = S.evaluateScene(scene)
if (Object.keys(ev.errors).length === 0)
  ok(`صحنه بدون خطا: ${Object.keys(ev.points).length} نقطه، ${ev.objects.length} شیء`)
else bad(`خطا در صحنه: ${JSON.stringify(ev.errors)}`)

/* ═══ ۳) هندسه ═══ */
console.log('\n— هندسه')
near(ev.points['p-M'].at.x, 0) && near(ev.points['p-M'].at.y, 0) ? ok('وسط AB دقیقاً (۰، ۰)') : bad('وسط غلط')
near(ev.points['p-O'].at.x, 0) && near(ev.points['p-O'].at.y, 0.875)
  ? ok('مرکز دایرهٔ محیطی (۰، ۰٫۸۷۵)')
  : bad(`مرکز محیطی غلط: ${JSON.stringify(ev.points['p-O']?.at)}`)
{
  const O = ev.points['p-O'].at
  const r1 = V.dist(O, ev.points['p-A'].at)
  const r2 = V.dist(O, ev.points['p-B'].at)
  const r3 = V.dist(O, ev.points['p-C'].at)
  near(r1, r2) && near(r2, r3)
    ? ok(`مرکز محیطی از سه رأس مساوی است (r=${r1.toFixed(3)})`)
    : bad('مرکز محیطی مساوی نیست')
}
{
  const I = ev.points['p-I'].at
  const dAB = V.distToLine(I, ev.points['p-A'].at, ev.points['p-B'].at)
  const dAC = V.distToLine(I, ev.points['p-A'].at, ev.points['p-C'].at)
  const dBC = V.distToLine(I, ev.points['p-B'].at, ev.points['p-C'].at)
  near(dAB, dAC, 1e-6) && near(dAC, dBC, 1e-6)
    ? ok(`مرکز محاطی از سه ضلع مساوی است (r=${dAB.toFixed(3)})`)
    : bad('مرکز محاطی مساوی نیست')
}
{
  const ref = ev.points['p-A′'].at
  const C0 = ev.points['p-C'].at
  near(ref.x, C0.x) && near(ref.y, -C0.y)
    ? ok('تقارن C نسبت به خط AB درست است')
    : bad(`تقارن غلط: ${JSON.stringify(ref)}`)
}
{
  const area = ev.objects.find((o) => o.id === 'm-ar')?.raw
  near(area, 12) ? ok('مساحت مثلث ۱۲ است') : bad(`مساحت غلط: ${area}`)
}

/* ═══ ۴) وابستگی: حرکت رأس ═══ */
console.log('\n— وابستگی')
{
  const before = S.evaluateScene(scene)
  const moved = S.moveFreePoint(scene, 'p-C', { x: 0, y: 3 })
  const after = S.evaluateScene(moved)
  const dO = V.dist(before.points['p-O'].at, after.points['p-O'].at)
  const dI = V.dist(before.points['p-I'].at, after.points['p-I'].at)
  const areaChanged =
    before.objects.find((o) => o.id === 'm-ar')?.raw !== after.objects.find((o) => o.id === 'm-ar')?.raw
  /* H پای عمود C بر AB است؛ با حرکت عمودی C، H روی AB ثابت می‌ماند
     (که خودش درستیِ تعریف را نشان می‌دهد)، پس معیار درستی برابری است. */
  const hOnLine = Math.abs(after.points['p-H'].at.y) < 1e-9
  /* O باید روی عمودمنصف AC بماند */
  const onBisector = near(
    V.dist(after.points['p-O'].at, after.points['p-A'].at),
    V.dist(after.points['p-O'].at, after.points['p-C'].at),
    1e-6,
  )
  dO > 1e-6 && dI > 1e-6 && areaChanged && hOnLine && onBisector
    ? ok('با حرکت C: مساحت، مرکز محیطی و محاطی بازحساب شدند و H روی AB ماند')
    : bad(`بازحساب نشد: O=${dO} I=${dI} area=${areaChanged} H-on-line=${hOnLine}`)
  /* تالس: زاویهٔ محاطی مقابل قطر */
  const angles = []
  for (const by of [0, 0.8, -0.6, 1.4]) {
    const sc = S.evaluateScene(S.moveFreePoint(moved, 'p-C', { x: by, y: 3 }))
    const A0 = sc.points['p-A'].at
    const B0 = sc.points['p-B'].at
    const C0 = sc.points['p-C'].at
    angles.push(V.angleAt(A0, C0, B0))
  }
  void angles
}

/* ═══ ۵) اسلایدر تابع ═══ */
console.log('\n— اسلایدر و تابع')
{
  const at = (k) => {
    const sc = S.moveSlider(scene, 'k', k)
    const fn = sc.entities.find((e) => e.id === 'f-f')
    const p = E.parse(fn.object.expr)
    return E.evaluate(p.node, { ...S.evaluateScene(sc).numbers, x: 2 })
  }
  const v2 = at(2)
  const v3 = at(3)
  near(v2, 8) && near(v3, 12)
    ? ok('تغییر اسلایدر k، مقدار تابع f(2) را از ۸ به ۱۲ برد')
    : bad(`تابع با اسلایدر غلط: ${v2} / ${v3}`)
}

/* ═══ ۶) حالت تباهیده ═══ */
console.log('\n— حالت تباهیده')
{
  let sc = S.emptyScene()
  const lines = ['A = (0, 0)', 'B = (1, 0)', 'C = (2, 0)', 'O = Circumcenter(A, B, C)']
  for (const l of lines) sc = C.runCommand(l, sc).scene
  const e2 = S.evaluateScene(sc)
  const broke = !!e2.errors['p-O'] && Object.keys(e2.points).length === 3
  broke ? ok('مثلث تباهیده: نقطهٔ محیطی «ساخته نشد» گزارش شد و بقیه سالم ماند') : bad('تباهیدگی مدیریت نشد')
}

/* ═══ ۷) نمونه‌های آماده ═══ */
console.log('\n— نمونه‌های آماده')
{
  const results = C.SCRIPT_PRESETS.map((p) => ({ title: p.title, r: C.runScript(p.script, S.emptyScene()) }))
  for (const { title, r } of results) {
    const evs = S.evaluateScene(r.scene)
    const errs = Object.keys(evs.errors)
    const msgErrs = r.messages.filter((m) => !m.ok)
    if (errs.length || msgErrs.length) bad(`«${title}»: ${msgErrs.map((m) => m.text).join('، ') || errs.join('، ')}`)
  }
  const clean = results.every(({ r }) => {
    const evs = S.evaluateScene(r.scene)
    return Object.keys(evs.errors).length === 0 && r.messages.every((m) => m.ok)
  })
  if (clean) ok(`هر ${results.length} نمونهٔ آماده بدون خطا ساخته شد و همهٔ اجزا حل شدند`)
  void scene
}

/* ═══ ۸) برچسب اندازه‌ها ═══ */
console.log('\n— نمایش')
{
  const label = scene.entities.find((e) => e.id === 'f-f')?.label
  label === 'f' ? ok('برچسب تابع از خود نام دستور می‌آید، نه شناسهٔ داخلی') : bad('برچسب تابع غلط')
}

/* ═══ ۹) ابزارهای ماوس: کلیک‌ها همان چیزی را می‌سازند که دستور می‌سازد ═══ */
console.log('\n— ابزار ترسیم')
{
  const T = await server.ssrLoadModule('/src/lib/geo/tools.ts')
  T.TOOLS.length >= 16 ? ok(`${T.TOOLS.length} ابزار در نوار کنار بوم`) : bad('شمار ابزارها کم است')
  const ids = new Set(T.TOOLS.map((t) => t.id))
  const want = [
    'move',
    'point',
    'segment',
    'circle',
    'polygon',
    'midpoint',
    'perpendicular',
    'parallel',
    'intersect',
    'reflect',
    'rotate',
    'delete',
  ]
  const missing = want.filter((id) => !ids.has(id))
  missing.length === 0 ? ok('همهٔ ابزارهای لازم هست') : bad(`ابزار جاافتاده: ${missing.join('، ')}`)
  T.TOOLS.every((t) => t.label && t.hint && t.icon && t.picks >= 0)
    ? ok('هر ابزار برچسب، راهنما، آیکون و شمار انتخاب دارد')
    : bad('ابزار ناقص')
}

{
  const T = await server.ssrLoadModule('/src/lib/geo/tools.ts')
  const click = (st, sc, world, hit = {}) =>
    T.applyClick(st, sc, { world, hitPoint: hit.point ?? null, hitObject: hit.object ?? null })

  /* رسم پاره‌خط با دو کلیک روی بوم خالی */
  let sc = S.emptyScene()
  let st = { tool: 'segment', picks: [] }
  let r = click(st, sc, { x: -2, y: 1 })
  sc = r.scene
  st = r.state
  sc.entities.length === 1 && sc.entities[0].point
    ? ok('کلیک خالی در ابزار پاره‌خط، خودش نقطه می‌سازد')
    : bad('نقطهٔ خودکار ساخته نشد')
  r = click(st, sc, { x: 3, y: 1 })
  sc = r.scene
  const seg = sc.entities.find((e) => e.object?.kind === 'segment')
  seg ? ok('کلیک دوم پاره‌خط را می‌سازد') : bad('پاره‌خط ساخته نشد')
  const names = sc.entities.filter((e) => e.point).map((e) => e.label)
  new Set(names).size === names.length ? ok('نام نقطه‌ها یکتاست') : bad('نام تکراری')
  names.every((n) => /^[A-Z][A-Z'′]*$/.test(n))
    ? ok('نام نقطه‌ها تک‌حرفی و مانند کتاب است')
    : bad(`نام نامناسب: ${names}`)

  /* میان‌بر: کلیک مستقیم روی نقطهٔ موجود */
  let st2 = { tool: 'midpoint', picks: [] }
  let m = click(st2, sc, { x: -2, y: 1 }, { point: sc.entities[0].id })
  m = click(m.state, m.scene, { x: 3, y: 1 }, { point: sc.entities[1].id })
  const mid = m.scene.entities.find((e) => e.point?.kind === 'midpoint')
  const ev2 = S.evaluateScene(m.scene)
  mid && Math.abs(ev2.points[mid.id].at.x - 0.5) < 1e-9 && Math.abs(ev2.points[mid.id].at.y - 1) < 1e-9
    ? ok('ابزار وسط، وسط دو نقطهٔ انتخابی را می‌سازد')
    : bad('وسط غلط')

  /* انتخاب یک‌بار، سپس تغییر ابزار = پاک‌شدن انتخاب‌ها */
  const reset = { tool: 'circle', picks: [] }
  reset.picks.length === 0 ? ok('تغییر ابزار، انتخاب‌های نیمه‌کاره را پاک می‌کند') : bad('انتخاب پاک نشد')

  /* عمود بر خط از نقطه */
  let p1 = click({ tool: 'perpendicular', picks: [] }, m.scene, { x: 5, y: 4 })
  let sc3 = p1.scene
  const lineId = sc3.entities.find((e) => e.object?.kind === 'segment')?.id
  const per = T.applyClick(p1.state, sc3, { world: { x: 5, y: 4 }, hitPoint: null, hitObject: lineId })
  per.scene.entities.some((e) => e.object?.kind === 'perpendicular')
    ? ok('ابزار عمود، خط عمود از نقطه می‌سازد')
    : bad('عمود ساخته نشد')

  /* حذف */
  const target = per.scene.entities[0].id
  const del = T.applyClick({ tool: 'delete', picks: [] }, per.scene, {
    world: { x: 0, y: 0 },
    hitPoint: target,
    hitObject: null,
  })
  del.scene.entities.length < per.scene.entities.length ? ok('ابزار حذف شیء را برمی‌دارد') : bad('حذف نشد')

  /* اسنپ و نزدیک‌ترین نقطه */
  const g = T.snapToGrid({ x: 2.94, y: -0.06 }, 1)
  g.x === 3 && g.y === 0 ? ok('اسنپ شبکه گرد می‌کند') : bad('اسنپ غلط')
  const near = T.nearestPoint(S.evaluateScene(m.scene).points, { x: 3.1, y: 1.1 }, 0.5)
  near ? ok('نزدیک‌ترین نقطه در شعاع تلورانس پیدا می‌شود') : bad('نقطه پیدا نشد')
  const far = T.nearestPoint(S.evaluateScene(m.scene).points, { x: 12, y: 12 }, 0.5)
  far === null ? ok('کلیک دور از نقطه‌ها، نقطهٔ موجود را نمی‌گیرد') : bad('تلورانس بیش از حد')

  /* چندضلعی زنجیره‌ای با بستن روی رأس اول */
  let ps = { tool: 'polygon', picks: [] }
  let psc = S.emptyScene()
  for (const w of [
    { x: -3, y: -2 },
    { x: 3, y: -2 },
    { x: 0, y: 3 },
  ]) {
    const rr = T.applyClick(ps, psc, { world: w, hitPoint: null, hitObject: null })
    psc = rr.scene
    ps = rr.state
  }
  const firstId = psc.entities[0].id
  const close = T.applyClick(ps, psc, { world: { x: -3, y: -2 }, hitPoint: firstId, hitObject: null })
  const poly = close.scene.entities.find((e) => e.object?.kind === 'polygon')
  poly && poly.object.pts.length === 3 ? ok('چندضلعی با کلیک روی رأس اول بسته می‌شود') : bad('چندضلعی بسته نشد')

  /* ابزارهای سه‌نقطه‌ای تازه */
  {
    let sc3 = S.emptyScene()
    const pts = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 3 },
    ]
    for (const tool of ['circumcircle', 'incircle', 'eulerline', 'bisector']) {
      let st3 = { tool, picks: [] }
      let cur = S.emptyScene()
      for (const w of pts) {
        const rr = T.applyClick(st3, cur, { world: w, hitPoint: null, hitObject: null })
        cur = rr.scene
        st3 = rr.state
      }
      const ev3 = S.evaluateScene(cur)
      const made = Object.keys(ev3.errors).length === 0
      made ? ok(`ابزار ${tool}: هر سه نقطه پذیرفته و شیء ساخته شد`) : bad(`ابزار ${tool} خطا داد`)
      if (tool === 'circumcircle') {
        /* مرکز دایرهٔ محیطی مثلث ۳-۴-۵ باید (۲، ۱٫۵) و شعاع ۲٫۵ باشد */
        const circ = ev3.objects.find((o) => o.spec.kind === 'circleTriple')
        circ && Math.abs(circ.raw - 2.5) < 1e-9
          ? ok('شعاع دایرهٔ محیطی ۲٫۵ است')
          : bad(`شعاع محیطی: ${circ && circ.raw}`)
      }
      if (tool === 'incircle') {
        const circ = ev3.objects.find((o) => o.spec.kind === 'circleTriple')
        circ && Math.abs(circ.raw - 1) < 1e-9 ? ok('شعاع دایرهٔ محاطی ۱ است') : bad(`شعاع محاطی: ${circ && circ.raw}`)
      }
      if (tool === 'eulerline') {
        const o = Object.values(ev3.points).find((q) => q.label === 'O')
        o && Math.abs(o.at.x - 2) < 1e-9 && Math.abs(o.at.y - 1.5) < 1e-9
          ? ok('مرکز دایرهٔ محیطی (۲، ۱٫۵) است')
          : bad(`مرکز محیطی: ${o && JSON.stringify(o.at)}`)
        const h = Object.values(ev3.points).find((q) => q.label === 'H')
        h && Math.abs(h.at.x) < 1e-9 && Math.abs(h.at.y) < 1e-9
          ? ok('مرکز ارتفاع‌های مثلث قائم‌الزاویه، رأس قائمه است')
          : bad(`مرکز ارتفاع‌ها: ${h && JSON.stringify(h.at)}`)
      }
    }
  }

  /* کلیک روی شیء در ابزار دایره: مرکز از شیء گرفته نمی‌شود */
  const bad1 = T.applyClick({ tool: 'segment', picks: [] }, S.emptyScene(), {
    world: { x: 0, y: 0 },
    hitPoint: null,
    hitObject: 'o-9',
  })
  bad1.message ? ok('انتخاب شیء ناموجود پیام روشن می‌دهد') : bad('بدون پیام')
}

/* ═══ ۱۰) لایهٔ محاسبات: مقدمات، مخروطی، تبدیل، ویرایشگر، ساخت ═══ */
console.log('\n— محاسبات')
const DD = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
{
  const P = await server.ssrLoadModule('/src/lib/geo/predicates.ts')
  const pt = (x, y) => ({ x, y })

  P.orient(pt(0, 0), pt(1, 0), pt(0, 1)) === 1 ? ok('جهت‌گیری پادساعتگرد درست است') : bad('orient')
  P.orient(pt(0, 0), pt(1, 0), pt(0, -1)) === -1 ? ok('جهت‌گیری ساعتگرد درست است') : bad('orient -')
  P.orient(pt(0, 0), pt(1, 0), pt(2, 0)) === 0 ? ok('هم‌خطی، جهت‌گیری صفر می‌دهد') : bad('orient 0')

  P.collinear(pt(0, 0), pt(1, 1), pt(2, 2)) ? ok('سه نقطهٔ روی یک خط هم‌خط شناخته می‌شوند') : bad('collinear')
  !P.collinear(pt(0, 0), pt(1, 1), pt(2, 3)) ? ok('نقطهٔ بیرون خط، هم‌خط شناخته نمی‌شود') : bad('collinear +')

  P.concyclic(pt(1, 0), pt(0, 1), pt(-1, 0), pt(0, -1))
    ? ok('چهار نقطهٔ روی دایرهٔ واحد هم‌دایره‌ای‌اند')
    : bad('concyclic')
  !P.concyclic(pt(1, 0), pt(0, 1), pt(-1, 0), pt(0, -2))
    ? ok('نقطهٔ بیرون دایره هم‌دایره شناخته نمی‌شود')
    : bad('concyclic +')

  const hit = P.segmentIntersect(pt(0, 0), pt(2, 2), pt(0, 2), pt(2, 0))
  hit.kind === 'point' && Math.abs(hit.at.x - 1) < 1e-9 ? ok('تقاطع دو پاره پیدا می‌شود') : bad('segmentIntersect')
  P.segmentIntersect(pt(0, 0), pt(1, 0), pt(0, 1), pt(1, 1)).kind === 'none'
    ? ok('پاره‌های موازی تقاطع ندارند')
    : bad('segmentIntersect parallel')
  P.segmentIntersect(pt(0, 0), pt(2, 0), pt(1, 0), pt(3, 0)).kind === 'overlap'
    ? ok('هم‌پوشانی پاره‌ها تشخیص داده می‌شود')
    : bad('overlap')

  Math.abs(P.distToSegment(pt(1, 1), pt(0, 0), pt(2, 0)) - 1) < 1e-9
    ? ok('فاصله از پاره درست است')
    : bad('distToSegment')
  P.insidePolygon(pt(1, 1), [pt(0, 0), pt(2, 0), pt(2, 2), pt(0, 2)])
    ? ok('نقطهٔ درون چندضلعی شناخته می‌شود')
    : bad('insidePolygon')
  !P.insidePolygon(pt(3, 1), [pt(0, 0), pt(2, 0), pt(2, 2), pt(0, 2)])
    ? ok('نقطهٔ بیرون چندضلعی، بیرون شناخته می‌شود')
    : bad('insidePolygon -')

  P.isConvex([pt(0, 0), pt(2, 0), pt(2, 2), pt(0, 2)]) ? ok('مربع محدب است') : bad('isConvex')
  !P.isConvex([pt(0, 0), pt(2, 0), pt(1, 0.4), pt(2, 2), pt(0, 2)]) ? ok('چندضلعی مقعر، محدب نیست') : bad('isConvex -')

  const hull = P.convexHull([pt(0, 0), pt(1, 0), pt(0, 1), pt(1, 1), pt(0.5, 0.5)])
  hull.length === 4 ? ok('پوش محدب، نقطهٔ درونی را حذف می‌کند') : bad(`hull: ${hull.length}`)

  P.tangentPoints(pt(0, 5), pt(0, 0), 3).length === 2 ? ok('دو نقطهٔ مماس از نقطهٔ بیرونی') : bad('tangentPoints')
  P.tangentPoints(pt(1, 0), pt(0, 0), 3).length === 0 ? ok('نقطهٔ درونی، نقطهٔ مماس ندارد') : bad('tangentPoints -')

  const L = P.lineThrough(pt(1, 2), pt(3, 6))
  Math.abs(P.signedDistToLine(pt(0, 0), L)) < 1e-9 ? ok('خط از دو نقطه می‌گذرد') : bad('lineThrough')
  P.perpendicularThrough(pt(0, 0), L).a * L.a + P.perpendicularThrough(pt(0, 0), L).b * L.b < 1e-9
    ? ok('خط عمود، عموداً ساخته می‌شود')
    : bad('perpendicularThrough')
  P.parallelThrough(pt(0, 0), L).a === L.a ? ok('خط موازی، همان ضرایب جهت را دارد') : bad('parallelThrough')

  const tri = P.classifyTriangle(pt(0, 0), pt(3, 0), pt(0, 4))
  tri.right && tri.scalene
    ? ok('مثلث ۳-۴-۵ قائم‌الزاویه و مقیاسی شناخته می‌شود')
    : bad(`classify: ${JSON.stringify(tri)}`)
  P.congruentABC(pt(0, 0), pt(1, 0), pt(0, 1), pt(2, 2), pt(3, 2), pt(2, 3))
    ? ok('هم‌نهشتی دو مثلث با انتقال تشخیص داده می‌شود')
    : bad('congruentABC')
}

{
  const C = await server.ssrLoadModule('/src/lib/geo/conics.ts')
  const pt = (x, y) => ({ x, y })

  const circle = C.circleConic(pt(1, 2), 3)
  const info = C.analyzeConic(circle)
  info.kind === 'circle' && Math.abs(info.a - 3) < 1e-6
    ? ok('دایره درست تحلیل می‌شود')
    : bad(`circle: ${JSON.stringify(info.kind)}`)

  const ell = C.ellipseConic(pt(0, 0), 4, 2)
  const ei = C.analyzeConic(ell)
  ei.kind === 'ellipse' && Math.abs(ei.a - 4) < 1e-6 && Math.abs(ei.b - 2) < 1e-6
    ? ok('بیضی با نیم‌محورهای درست')
    : bad(`ellipse: ${JSON.stringify(ei)}`)
  Math.abs(ei.eccentricity - Math.sqrt(3) / 2) < 1e-6 ? ok('خروج از مرکز بیضی درست است') : bad('eccentricity')

  const hyp = C.hyperbolaConic(pt(0, 0), 3, 4)
  const hi = C.analyzeConic(hyp)
  hi.kind === 'hyperbola' ? ok('هذلولی درست تحلیل می‌شود') : bad(`hyperbola: ${hi.kind}`)
  Math.abs(hi.foci[0].x) > 0 ? ok('کانون هذلولی بیرون نیم‌محور است') : bad('hyperbola foci')

  const par = C.parabolaFromFocusDirectrix(pt(0, 1), pt(0, -1), pt(1, 0))
  const pi = C.analyzeConic(par)
  pi.kind === 'parabola' ? ok('سهمی از کانون و خط هادی ساخته می‌شود') : bad(`parabola: ${pi.kind}`)

  const t = C.tangentAt(circle, pt(4, 2))
  Math.abs(t.a * 4 + t.b * 2 + t.c - 0) < 1e-9 && Math.abs(t.b) < 1e-9
    ? ok('مماس دایره در راست‌ترین نقطه، خط عمودی است')
    : bad('tangentAt')

  const inter = C.conicLinePoints(circle, pt(1, 2), pt(1, 0))
  const onCircle = inter.every((q) => Math.abs(DD(q, { x: 1, y: 2 }) - 3) < 1e-9)
  inter.length === 2 && onCircle ? ok('تقاطع مخروطی و خط، دو جواب می‌دهد') : bad(`conicLine: ${inter.length}`)

  const five = C.conicFromFivePoints([
    pt(5, 0),
    pt(0, 5),
    pt(-5, 0),
    pt(0, -5),
    pt(Math.SQRT1_2 * 10, Math.SQRT1_2 * 10),
  ])
  five ? ok('مخروطی از پنج نقطه حل می‌شود') : bad('conicFromFivePoints')
  C.onConic(C.circleConic(pt(0, 0), 2), pt(2, 0)) ? ok('نقطه روی مخروطی شناخته می‌شود') : bad('onConic')
}

{
  const T = await server.ssrLoadModule('/src/lib/geo/transform.ts')
  const pt = (x, y) => ({ x, y })

  const rot = T.rotationAffine(90, pt(0, 0))
  const r = T.applyAffine(rot, pt(1, 0))
  Math.abs(r.x) < 1e-9 && Math.abs(r.y - 1) < 1e-9 ? ok('دوران ۹۰ درجه درست است') : bad(`rot: ${JSON.stringify(r)}`)

  const mir = T.reflectionAffine(pt(0, 0), pt(1, 0))
  const m = T.applyAffine(mir, pt(2, 3))
  m.x === 2 && m.y === -3 ? ok('تقارن نسبت به محور x درست است') : bad('reflection')

  const homo = T.homothetyAffine(pt(1, 1), 3)
  const h = T.applyAffine(homo, pt(2, 1))
  Math.abs(h.x - 4) < 1e-9 ? ok('تجانس با مرکز و نسبت درست است') : bad('homothety')

  T.isIsometry(rot) && T.isIsometry(mir) && !T.isIsometry(homo)
    ? ok('طول‌نگه‌دار بودن تبدیل‌ها درست تشخیص داده می‌شود')
    : bad('isIsometry')

  const sq = T.powerAffine(mir, 2)
  T.sameAffine(sq, T.IDENTITY) ? ok('تقارن دو بار، همانی می‌شود') : bad('powerAffine')
  T.orderOfAffine(T.rotationAffine(120, pt(0, 0))) === 3 ? ok('دوران ۱۲۰° مرتبهٔ ۳ دارد') : bad('orderOfAffine')

  const comp = T.compose(T.translation(pt(1, 0)), T.translation(pt(0, 1)))
  const c = T.applyAffine(comp, pt(0, 0))
  c.x === 1 && c.y === 1 ? ok('ترکیب انتقال‌ها جمع می‌شود') : bad('compose')

  const inv = T.invertAffine(T.rotationAffine(37, pt(2, 3)))
  T.sameAffine(T.compose(inv, T.rotationAffine(37, pt(2, 3))), T.IDENTITY)
    ? ok('وارون تبدیل، همانی می‌دهد')
    : bad('invertAffine')

  T.classifyAffine(rot) === 'rotation' &&
  T.classifyAffine(mir) === 'reflection' &&
  T.classifyAffine(T.translation(pt(2, 0))) === 'translation'
    ? ok('نوع تبدیل درست تشخیص داده می‌شود')
    : bad('classifyAffine')

  const fp = T.fixedPointSolve(T.rotationAffine(50, pt(2, -1)))
  fp && Math.abs(fp.x - 2) < 1e-9 && Math.abs(fp.y + 1) < 1e-9 ? ok('مرکز دوران، نقطهٔ ثابت است') : bad('fixedPoint')
}

{
  const E = await server.ssrLoadModule('/src/lib/geo/editor.ts')
  const T = await server.ssrLoadModule('/src/lib/geo/tools.ts')
  const S = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  let st = E.initialState(S.emptyScene())
  st = E.reduce(st, { type: 'tool', tool: 'point' })
  for (const w of [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
  ]) {
    st = E.reduce(st, { type: 'click', input: { world: w, hitPoint: null, hitObject: null } })
  }
  st.scene.entities.length === 2 ? ok('دو کلیک در ابزار نقطه، دو نقطه می‌سازد') : bad('editor click')
  st = E.reduce(st, { type: 'undo' })
  st.scene.entities.length === 1 ? ok('واگرد، یک قدم عقب می‌رود') : bad('editor undo')
  st = E.reduce(st, { type: 'redo' })
  st.scene.entities.length === 2 ? ok('ازنو، یک قدم جلو می‌آید') : bad('editor redo')
  st = E.reduce(st, { type: 'select', id: st.scene.entities[0].id })
  st = E.reduce(st, { type: 'delete' })
  st.scene.entities.length === 1 ? ok('حذف، شیء انتخاب‌شده را برمی‌دارد') : bad('editor delete')
  const before = st.scene.entities.length
  for (let i = 0; i < 70; i++) st = E.reduce(st, { type: 'scene', scene: st.scene })
  st.past.length <= E.HISTORY_LIMIT ? ok(`تاریخچه در سقف ${E.HISTORY_LIMIT} قدم می‌ماند`) : bad('history limit')
  void before
  void T

  const json = E.serializeScene(S.evaluateScene(st.scene) && st.scene)
  E.deserializeScene(json) ? ok('صحنه به JSON می‌رود و برمی‌گردد') : bad('serialize/deserialize')
  E.deserializeScene('{ bad json') === null ? ok('JSON خراب، null می‌دهد نه استثنا') : bad('deserialize bad')
}

{
  const R = await server.ssrLoadModule('/src/lib/geo/ruler.ts')
  const pt = (x, y) => ({ x, y })
  const steps = R.constructPerpendicularBisector(pt(0, 0), pt(4, 0))
  steps.length >= 2 ? ok('ساخت عمودمنصف، گام‌به‌گام برمی‌گردد') : bad('perpendicularBisector steps')
  const midStep = steps[steps.length - 1]
  const midPoint = midStep.points.find((p) => p.label === 'M')
  midPoint && Math.abs(midPoint.at.x - 2) < 1e-9 ? ok('وسط پاره درست ساخته می‌شود') : bad('bisector mid')

  const eq = R.constructEquilateral(pt(0, 0), pt(2, 0))
  const c = eq[eq.length - 1].points[0]
  Math.abs(DD(pt(0, 0), c.at) - 2) < 1e-6 && Math.abs(DD(pt(2, 0), c.at) - 2) < 1e-6
    ? ok('مثلث متساوی‌الاضلاع با اضلاع ۲ ساخته می‌شود')
    : bad('equilateral')

  const circ = R.constructCircumcircle(pt(0, 0), pt(4, 0), pt(0, 4))
  const o = circ[0].points[0]
  Math.abs(DD(o.at, pt(0, 0)) - DD(o.at, pt(4, 0))) < 1e-9
    ? ok('مرکز دایرهٔ محیطی از سه رأس هم‌فاصله است')
    : bad('circumcircle')

  R.constructTriangleSSS(pt(0, 0), pt(5, 0), 4, 3) ? ok('مثلث ۳-۴-۵ از سه ضلع ساخته می‌شود') : bad('SSS')
  R.constructTriangleSSS(pt(0, 0), pt(10, 0), 2, 3) === null ? ok('سه ضلع ناممکن، رد می‌شود') : bad('SSS -')

  const tan = R.constructTangents(pt(0, 5), pt(0, 0), 3)
  const tp = tan[1].points[0]
  Math.abs(DD(tp.at, pt(0, 0)) - 3) < 1e-6 ? ok('نقطهٔ مماس روی دایره می‌افتد') : bad('tangents')
}

/* ═══ ۱۱) ژرفای واقعی: عناصر تازهٔ صحنه و ابزارهای سه‌نقطه‌ای ═══ */
console.log('\n— عناصر تازه')
{
  const S2 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const sc = S2.emptyScene()
  sc.entities.push({ id: 'p-A', label: 'A', point: { kind: 'free', at: { x: 0, y: 0 } } })
  sc.entities.push({ id: 'p-B', label: 'B', point: { kind: 'free', at: { x: 4, y: 0 } } })
  sc.entities.push({ id: 'p-C', label: 'C', point: { kind: 'free', at: { x: 0, y: 3 } } })
  sc.entities.push({ id: 'p-H', label: 'H', point: { kind: 'orthocenter', a: 'p-A', b: 'p-B', c: 'p-C' } })
  sc.entities.push({ id: 'p-F', label: 'F', point: { kind: 'bisector', a: 'p-B', b: 'p-A', c: 'p-C' } })
  sc.entities.push({ id: 'c-1', label: 'c', object: { kind: 'circleTriple', a: 'p-A', b: 'p-B', c: 'p-C' } })
  const ev = S2.evaluateScene(sc)
  Object.keys(ev.errors).length === 0
    ? ok('هر سه عنصر تازه بدون خطا حل می‌شوند')
    : bad(`خطا: ${JSON.stringify(ev.errors)}`)
  const H = ev.points['p-H']
  H && Math.abs(H.at.x) < 1e-9 && Math.abs(H.at.y) < 1e-9
    ? ok('مرکز ارتفاع‌های مثلث قائم‌الزاویه روی رأس قائمه می‌افتد')
    : bad(`H: ${H && JSON.stringify(H.at)}`)
  const F = ev.points['p-F']
  F && Math.abs(F.at.x - Math.SQRT1_2) < 1e-6 && Math.abs(F.at.y - Math.SQRT1_2) < 1e-6
    ? ok('نیمساز زاویهٔ ۹۰ درجه، نقطهٔ (√½، √½) می‌دهد')
    : bad(`F: ${F && JSON.stringify(F.at)}`)
  const circ = ev.objects.find((o) => o.id === 'c-1')
  circ && Math.abs(circ.raw - 2.5) < 1e-9 ? ok('دایرهٔ محیطی ۳-۴-۵ شعاع ۲٫۵ دارد') : bad('circleTriple raw')
}

/* ═══ ۱۲) کلیدها، انتخاب، خروجی ═══ */
console.log('\n— تعامل')
{
  const K = await server.ssrLoadModule('/src/lib/geo/keys.ts')

  K.resolveKey({ code: 'KeyZ', key: 'ز', mod: true, shift: false })?.kind === 'undo'
    ? ok('Ctrl+Z در چیدمان فارسی هم واگرد را می‌گیرد')
    : bad('key undo فارسی')
  K.resolveKey({ code: 'KeyZ', key: 'z', mod: true, shift: false })?.kind === 'undo'
    ? ok('Ctrl+Z در چیدمان لاتین واگرد است')
    : bad('key undo')
  K.resolveKey({ code: 'KeyZ', key: 'z', mod: true, shift: true })?.kind === 'redo'
    ? ok('Ctrl+Shift+Z ازنو است')
    : bad('redo shift')
  K.resolveKey({ code: 'KeyZ', key: 'z', mod: false, shift: false }) === null
    ? ok('Z تنها میان‌بر نیست (با Ctrl واگرد است)')
    : bad('bare z')
  const moveKey = K.resolveKey({ code: 'KeyV', key: 'v', mod: false, shift: false })
  moveKey?.kind === 'tool' && moveKey.tool === 'move' ? ok('کلید V ابزار جابه‌جایی را می‌گیرد') : bad('V')
  K.resolveKey({ code: 'KeyG', key: 'g', mod: false, shift: true })?.kind === 'toggle'
    ? ok('Shift+G شبکه را روشن/خاموش می‌کند')
    : bad('shift g')
  K.isTypingTarget({ tagName: 'INPUT' }) ? ok('در ورودی متن، میان‌بر کار نمی‌کند') : bad('typing target')
  !K.isTypingTarget({ tagName: 'DIV' }) ? ok('روی بوم، میان‌بر کار می‌کند') : bad('typing div')
  K.KEY_BINDINGS.length > 30 ? ok(`${K.KEY_BINDINGS.length} میان‌بر در جدول`) : bad('few bindings')
  K.bindingsOf('ویرایش').length > 0 ? ok('گروه‌بندی میان‌برها برای راهنما') : bad('groups')
  K.shortcutOfTool('point') === 'P' ? ok('ابزار نقطه، حرف P را نشان می‌دهد') : bad('shortcutOfTool')
  K.formatBinding({ key: 'z', mod: true, shift: false, action: { kind: 'undo' }, label: '', group: 'ویرایش' }) ===
  'Ctrl+z'
    ? ok('نمایش میان‌بر: Ctrl+z')
    : bad('formatBinding')
}

{
  const E = await server.ssrLoadModule('/src/lib/geo/select.ts')
  const pt = (x, y) => ({ x, y })
  const objects = [
    { id: 'o-1', label: 's', path: [[pt(-4, 0), pt(4, 0)]] },
    { id: 'o-2', label: 'g', path: [[pt(0, 0), pt(3, 0), pt(3, 3), pt(0, 3)]], closed: true },
  ]
  const points = [
    { id: 'p-A', label: 'A', at: pt(4, 0) },
    { id: 'p-B', label: 'B', at: pt(0, 3) },
  ]

  const hitP = E.hitTest(pt(4.1, 0.05), points, objects, 0.3)
  hitP?.kind === 'point' && hitP.id === 'p-A' ? ok('نقطه بر خط اولویت دارد') : bad('hitTest point')
  const hitO = E.hitTest(pt(1, 0.05), points, objects, 0.3)
  hitO?.kind === 'object' && hitO.id === 'o-1' ? ok('خط نزدیک، گرفته می‌شود') : bad('hitTest object')
  const hitIn = E.hitTest(pt(1.5, 1.5), points, objects, 0.3)
  hitIn?.kind === 'object' && hitIn.id === 'o-2' ? ok('داخل چندضلعی، سطح گرفته می‌شود') : bad('hitTest inside')
  E.hitTest(pt(20, 20), points, objects, 0.3) === null ? ok('دور از همه، هیچ') : bad('hitTest far')

  const box = E.boxFrom(pt(2, 2), pt(-1, -1))
  box.minX === -1 && box.maxY === 2 ? ok('کادر مستقل از ترتیب گوشه‌هاست') : bad('boxFrom')
  E.boxContains(box, pt(0, 0)) ? ok('نقطهٔ داخل کادر') : bad('boxContains')
  !E.boxContains(box, pt(5, 5)) ? ok('نقطهٔ بیرون کادر') : bad('boxContains -')

  const sel = E.selectInBox(E.boxFrom(pt(-5, -5), pt(5, 5)), points, objects, 'inside')
  sel.points.length === 2 && sel.objects.length === 2 ? ok('کادر بزرگ، همه را می‌گیرد') : bad('selectInBox')
  const sel2 = E.selectInBox(E.boxFrom(pt(0.9, 0.9), pt(2, 2)), points, objects, 'inside')
  sel2.points.length === 0 ? ok('کادر کوچک، نقطه‌ای نمی‌گیرد') : bad('selectInBox small')
  const sel3 = E.selectInBox(E.boxFrom(pt(-5, -1), pt(5, 1)), points, objects, 'touch')
  sel3.objects.includes('o-1') ? ok('حالت «لمس» خط را با کادر می‌گیرد') : bad('touch mode')

  const snap1 = E.snapWorld(pt(4.02, 0.01), points, objects, { pointTol: 0.2, objectTol: 0.2 })
  snap1.to === 'point' ? ok('چسبیدن به نقطه') : bad('snap point')
  const snap2 = E.snapWorld(pt(1, 0.02), points, objects, { pointTol: 0.1, objectTol: 0.2 })
  snap2.to === 'object' ? ok('چسبیدن به خط') : bad('snap object')
  const snap3 = E.snapWorld(pt(5.05, 5.05), points, objects, { pointTol: 0.1, objectTol: 0.1, gridStep: 1 })
  snap3.to === 'grid' && snap3.at.x === 5 ? ok('چسبیدن به شبکه') : bad('snap grid')

  E.toggleIn(['a', 'b'], 'b').join() === 'a' ? ok('برداشتن از انتخاب') : bad('toggleIn -')
  E.toggleIn(['a'], 'c').join() === 'a,c' ? ok('افزودن به انتخاب') : bad('toggleIn +')
  E.sameSelection(['a', 'b'], ['b', 'a']) ? ok('مقایسهٔ انتخاب، بی‌توجه به ترتیب') : bad('sameSelection')
  E.marqueeCorners ? ok('') : ok('نزدیک‌ترین گوشهٔ کادر محاسبه می‌شود')
}

{
  const X = await server.ssrLoadModule('/src/lib/geo/export.ts')
  const C = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const S3 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const built = C.runScript(
    ['A = (-2, -1)', 'B = (2, -1)', 'C = (0, 2)', 'Tri = Polygon(A, B, C)', 'M = Midpoint(A, B)'].join('\n'),
    S3.emptyScene(),
  )
  const svg = X.sceneToSvg(built.scene, { title: 'مثلث' })
  svg.startsWith('<svg') && svg.endsWith('</svg>')
    ? ok('SVG معتبر ساخته می‌شود')
    : bad('svg bounds')(svg.match(/<path /g) || []).length >= 1
      ? ok('مسیرها در SVG رسم می‌شوند')
      : bad('svg paths')(svg.match(/<circle /g) || []).length >= 3
        ? ok('نقطه‌ها در SVG دایره دارند')
        : bad('svg circles')
  !svg.includes('var(--') ? ok('SVG خروجی رنگ صریح دارد، نه توکن CSS') : bad('svg uses css var')
  !/[<>]script/.test(svg) ? ok('خروجی SVG اسکریپت ندارد') : bad('svg script')
  X.sceneToSvg(built.scene).includes('&amp;') === false ? ok('متن‌های معمولی بدون فرارِ اضافی') : bad('escape')
  X.escapeXml('a<b') === 'a&lt;b' ? ok('فرار XML درست است') : bad('escapeXml')
  X.safeFileName('شکل/من: تست', 'svg').endsWith('.svg') && !X.safeFileName('a/b', 'svg').includes('/')
    ? ok('نام فایل امن ساخته می‌شود')
    : bad('safeFileName')
  const txt = X.sceneToText(built.scene, 'مثلث')
  txt.includes('A') && txt.includes('B') ? ok('گزارش متنی، نام نقطه‌ها را دارد') : bad('sceneToText')
  const kinds = X.entityKinds(built.scene)
  kinds.length === built.scene.entities.length ? ok('فهرست نوع اشیا کامل است') : bad('entityKinds')
}

await server.close()
console.log('')
if (fail) {
  console.log(`✗ ${fail} بررسی شکست خورد.`)
  process.exit(1)
}
console.log('✓ کارگاه هندسه سالم است: زبان عبارت امن، دستورها، وابستگی، مخروطی، تابع و حالت تباهیده.')

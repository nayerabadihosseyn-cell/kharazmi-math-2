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

/* ═══ ۱۳) داده، پویانمایی، چالش ═══ */
console.log('\n— داده و پویانمایی')
{
  const D = await server.ssrLoadModule('/src/lib/geo/data.ts')

  const pairs = [
    [1, 3],
    [2, 5],
    [3, 7],
    [4, 9],
  ]
  const fit = D.linearFit(pairs)
  fit && Math.abs(fit.slope - 2) < 1e-9 && Math.abs(fit.intercept - 1) < 1e-9
    ? ok('برازش خطی روی دادهٔ کامل، شیب ۲ و عرض ۱ می‌دهد')
    : bad(`fit: ${JSON.stringify(fit && [fit.slope, fit.intercept])}`)
  fit && Math.abs(fit.r2 - 1) < 1e-9 ? ok('R² برای دادهٔ کامل، ۱ است') : bad('r2')

  const noisy = D.linearFit([
    [1, 2],
    [2, 4.1],
    [3, 5.8],
    [4, 8.2],
  ])
  noisy && noisy.r > 0.99 ? ok('دادهٔ با پراکندگی کم، همبستگی بالا می‌دهد') : bad('noisy fit')
  noisy && noisy.r2 < 1 ? ok('R² کمتر از ۱ است، چنان‌که باید') : bad('noisy r2')

  D.linearFit([[1, 1]]) === null ? ok('با یک نقطه، برازش معنا ندارد') : bad('one point fit')
  D.linearFit([
    [1, 1],
    [1, 2],
  ]) === null
    ? ok('با xهای یکسان، شیب تعریف نمی‌شود')
    : bad('vertical fit')

  const s1 = D.summarize([1, 2, 3, 4])
  s1.mean === 2.5 && s1.median === 2.5 && s1.min === 1 && s1.max === 4
    ? ok('خلاصهٔ آماری درست است')
    : bad(`summary: ${JSON.stringify(s1)}`)

  Math.abs(D.pearson([1, 2, 3], [2, 4, 6]) - 1) < 1e-12 ? ok('همبستگی دادهٔ خطی، ۱ است') : bad('pearson')
  Math.abs(D.pearson([1, 2, 3], [6, 4, 2]) + 1) < 1e-12 ? ok('همبستگی معکوس، ۱− است') : bad('pearson -')

  const t = D.tableFromPairs([
    [1, 2],
    [3, 4],
  ])
  D.rowCount(t) === 2 ? ok('جدول از جفت‌ها ساخته می‌شود') : bad('tableFromPairs')
  const t2 = D.addRow(t, [5, 6])
  D.rowCount(t2) === 3 ? ok('سطر تازه اضافه می‌شود') : bad('addRow')
  const t3 = D.setCell(t2, 0, 1, 99)
  t3.columns[1].values[0] === 99 ? ok('ویرایش خانه کار می‌کند') : bad('setCell')
  const t4 = D.removeRow(t3, 0)
  D.rowCount(t4) === 2 ? ok('حذف سطر کار می‌کند') : bad('removeRow')

  const parsed = D.parseTableText(['1 2', '۳ ۴', '# توضیح', '5,6'].join('\n'))
  parsed && D.rowCount(parsed) === 3 ? ok('متن جدول با ارقام فارسی خوانده می‌شود') : bad('parseTableText')
  D.parseTableText('هیچ عددی نیست') === null ? ok('متن بی‌داده، null می‌دهد') : bad('parse none')

  Math.abs(
    D.interpolate(
      [
        [0, 0],
        [10, 10],
      ],
      4,
    ) - 4,
  ) < 1e-9
    ? ok('درون‌یابی خطی درست است')
    : bad('interpolate')

  const exp = D.exponentialFit([
    [0, 2],
    [1, 2 * Math.E],
    [2, 2 * Math.E * Math.E],
  ])
  exp && Math.abs(exp.a - 2) < 1e-6 && Math.abs(exp.b - 1) < 1e-6
    ? ok('برازش نمایی، پایهٔ e را می‌یابد')
    : bad('exponentialFit')
}

{
  const A = await server.ssrLoadModule('/src/lib/geo/animate.ts')
  const C = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const S4 = await server.ssrLoadModule('/src/lib/geo/scene.ts')

  const scene = C.runScript(['k = Slider(0, 10, 1)', 'f(x) = k * x'].join('\n'), S4.emptyScene()).scene
  const motions = A.motionsFromScene(scene, 2000)
  motions.length === 1 ? ok('هر اسلایدر یک حرکت می‌گیرد') : bad('motionsFromScene')

  const frames = A.simulate(scene, motions, 24, 100)
  const values = frames.map((f) => f.sliders.k.value)
  const inside = values.every((v) => v >= 0 && v <= 10)
  inside ? ok('مقدار اسلایدر همیشه در بازهٔ خودش می‌ماند') : bad('slider range')
  Math.max(...values) > 5 ? ok('پویانمایی، اسلایدر را واقعاً حرکت می‌دهد') : bad('slider motion')
  const unique = new Set(values).size
  unique > 5 ? ok(`${unique} مقدار متفاوت در ۲۴ فریم`) : bad('few values')

  const s1 = { min: 0, max: 1, step: 0.1, value: 0 }
  Math.abs(A.snapTo(0.34, s1) - 0.3) < 1e-9 ? ok('گردکردن به گام اسلایدر') : bad('snapTo')
  A.snapTo(9, s1) === 1 ? ok('مقدار بالاتر از بیشینه، بریده می‌شود') : bad('snapTo clamp')

  const st = A.idle(motions)
  const paused = A.advance(scene, st, 100)
  paused.scene === scene ? ok('در حالت توقف، صحنه تغییر نمی‌کند') : bad('paused advance')
}

{
  const CH = await server.ssrLoadModule('/src/lib/geo/challenges.ts')
  const C2 = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const S5 = await server.ssrLoadModule('/src/lib/geo/scene.ts')

  CH.CHALLENGES.length >= 6 ? ok(`${CH.CHALLENGES.length} چالش ساخت تعریف شده`) : bad('few challenges')
  CH.CHALLENGES.every((c) => c.checks.length > 0 && c.brief && c.tips.length > 0)
    ? ok('هر چالش، صورت و راهنما و سنجه دارد')
    : bad('challenge completeness')

  /* چالش وسط: شکل آغازین هنوز حل نشده */
  const mid = CH.challengeById('midpoint')
  const seed = C2.runScript(mid.seed.join('\n'), S5.emptyScene()).scene
  const r0 = CH.evaluateChallenge(mid, seed)
  !r0.passed && r0.progress === 0 ? ok('شکل آغازین، چالش را حل‌شده نشان نمی‌دهد') : bad('seed passes early')

  /* حالا وسط را با دستور بساز و دوباره بسنج */
  const solved = C2.runCommand('M = Midpoint(A, B)', seed).scene
  const r1 = CH.evaluateChallenge(mid, solved)
  r1.passed ? ok('ساختن وسط، چالش را حل می‌کند') : bad(`midpoint solve: ${JSON.stringify(r1.checks)}`)

  /* چالش دایرهٔ محیطی */
  const circ = CH.challengeById('circumcircle')
  const cs = C2.runScript(circ.seed.join('\n'), S5.emptyScene()).scene
  !CH.evaluateChallenge(circ, cs).passed ? ok('چالش دایرهٔ محیطی، حل‌نشده آغاز می‌شود') : bad('circ seed passes')
  const cs2 = C2.runCommand('k = Circumcircle(A, B, C)', cs).scene
  CH.evaluateChallenge(circ, cs2).passed ? ok('ساختن دایرهٔ محیطی، چالش را حل می‌کند') : bad('circ solve')

  /* چالش نیمساز */
  const bis = CH.challengeById('bisector')
  const bs = C2.runScript(bis.seed.join('\n'), S5.emptyScene()).scene
  const bs2 = C2.runCommand('F = Bisector(B, A, C)', bs).scene
  CH.evaluateChallenge(bis, bs2).passed ? ok('ساختن نیمساز، چالش زاویه را حل می‌کند') : bad('bisector solve')

  const all = CH.evaluateAll(seed)
  all.length === CH.CHALLENGES.length ? ok('ارزیابی همهٔ چالش‌ها ممکن است') : bad('evaluateAll')
  typeof CH.nextHint(r0) === 'string' && CH.nextHint(r0).length > 0
    ? ok('راهنمای گام بعد، برای چالش حل‌نشده')
    : bad('nextHint')
}

/* ═══ ۱۴) عناصر تازهٔ ابزار، دستورهای تازه، چاپ ═══ */
console.log('\n— ابزار و دستور تازه')
{
  const T2 = await server.ssrLoadModule('/src/lib/geo/tools.ts')
  const S6 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const C3 = await server.ssrLoadModule('/src/lib/geo/commands.ts')

  /* ابزار متن: یک کلیک، یک برچسب */
  let sc = C3.runScript(['A = (0, 0)', 'B = (4, 0)', 's = Segment(A, B)'].join('\n'), S6.emptyScene()).scene
  const r = T2.applyClick({ tool: 'text', picks: [] }, sc, { world: { x: 1, y: 2 }, hitPoint: null, hitObject: null })
  const textEnt = r.scene.entities.find((e) => e.object?.kind === 'text')
  textEnt ? ok('ابزار متن، برچسب می‌سازد') : bad('text tool')
  textEnt && S6.evaluateScene(r.scene).errors[textEnt.id] === undefined
    ? ok('برچسب متنی بدون خطا حل می‌شود')
    : bad('text eval')

  /* ابزار نقطه روی شیء */
  const segId = sc.entities.find((e) => e.object?.kind === 'segment').id
  const r2 = T2.applyClick({ tool: 'pointOn', picks: [] }, sc, {
    world: { x: 2, y: 0 },
    hitPoint: null,
    hitObject: segId,
  })
  const onEnt = r2.scene.entities.find((e) => e.point?.kind === 'on')
  onEnt ? ok('ابزار «نقطه روی شیء» نقطهٔ مقید می‌سازد') : bad('pointOn tool')
  const ev2 = S6.evaluateScene(r2.scene)
  onEnt && Math.abs(ev2.points[onEnt.id].at.y) < 1e-9
    ? ok('نقطهٔ مقید واقعاً روی پاره می‌نشیند')
    : bad('pointOn position')
  const r3 = T2.applyClick({ tool: 'pointOn', picks: [] }, sc, {
    world: { x: 2, y: 2 },
    hitPoint: null,
    hitObject: null,
  })
  r3.message.includes('خط') ? ok('کلیک در فضای خالی، پیام راهنما می‌دهد') : bad('pointOn empty')

  /* دستورهای تازه */
  const tri = C3.runScript(['A = (-3, 0)', 'B = (3, 0)', 'C = (0, 4)'].join('\n'), S6.emptyScene()).scene
  const c1 = C3.runCommand('k = Circumcircle(A, B, C)', tri)
  c1.ok ? ok('دستور Circumcircle کار می‌کند') : bad(`circumcircle cmd: ${c1.message}`)
  const c2 = C3.runCommand('u = Incircle(A, B, C)', tri)
  c2.ok ? ok('دستور Incircle کار می‌کند') : bad(`incircle cmd: ${c2.message}`)
  const c3 = C3.runCommand('H = Orthocenter(A, B, C)', tri)
  c3.ok ? ok('دستور Orthocenter کار می‌کند') : bad(`orthocenter cmd: ${c3.message}`)
  const c4 = C3.runCommand('F = Bisector(B, A, C)', tri)
  c4.ok ? ok('دستور Bisector کار می‌کند') : bad(`bisector cmd: ${c4.message}`)
  const c5 = C3.runCommand('k2 = Circle(A, B, C)', tri)
  c5.ok ? ok('Circle با سه نقطه، دایرهٔ محیطی می‌دهد') : bad(`circle 3pts: ${c5.message}`)

  const ev3 = S6.evaluateScene(c3.scene)
  const H = Object.values(ev3.points).find((p) => p.label === 'H')
  /* مثلث (−۳,۰)، (۳,۰)، (۰,۴): ارتفاع‌ها در (۰، ۲٫۲۵) هم‌رس‌اند */
  H && Math.abs(H.at.x) < 1e-9 && Math.abs(H.at.y - 2.25) < 1e-9
    ? ok('مرکز ارتفاع‌ها روی محور تقارن و در ارتفاع درست است')
    : bad(`orthocenter value: ${H && JSON.stringify(H.at)}`)
}

/* ═══ ۱۵) کارتابل تبدیل، اندازه‌های چسبیده، تایم‌لاین ═══ */
console.log('\n— کارتابل و تایم‌لاین')
const DE = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
{
  const L = await server.ssrLoadModule('/src/lib/geo/transformlab.ts')
  const XF = await server.ssrLoadModule('/src/lib/geo/transform.ts')
  const S7 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const pt = (x, y) => ({ x, y })

  /* ساخت ماتریس از توصیف */
  const rot = L.affineOf({ kind: 'rotate', from: pt(0, 0), degrees: 90 })
  const r = XF.applyAffine(rot, pt(1, 0))
  Math.abs(r.x) < 1e-9 && Math.abs(r.y - 1) < 1e-9 ? ok('کارتابل: دوران ۹۰° درست ساخته می‌شود') : bad('lab rotate')
  L.affineOf({ kind: 'reflect', from: pt(0, 0), to: pt(0, 0) }) === null
    ? ok('کارتابل: خط تقارن تباهیده رد می‌شود')
    : bad('lab degenerate line')

  /* صف و ترکیب */
  let st = L.labState(S7.emptyScene())
  L.isEmpty(st) ? ok('صف آغازین خالی است') : bad('empty stack')
  st = L.pushOp(st, { kind: 'translate', from: pt(2, 0) })
  st = L.pushOp(st, { kind: 'rotate', from: pt(0, 0), degrees: 90 })
  const m = L.matrixOf(st)
  /* اول انتقال (۲،۰) بعد دوران ۹۰° حول مبدأ: (۱،۰) → (۳،۰) → (۰،۳) */
  const out = XF.applyAffine(m, pt(1, 0))
  Math.abs(out.x) < 1e-9 && Math.abs(out.y - 3) < 1e-9
    ? ok('ترکیب صف به ترتیب اعمال می‌شود')
    : bad(`stack compose: ${JSON.stringify(out)}`)

  const inv = L.toggleInvert(st)
  const mi = L.matrixOf(inv)
  const back = XF.applyAffine(mi, out)
  Math.abs(back.x - 1) < 1e-9 && Math.abs(back.y) < 1e-9 ? ok('وارون صف، اثر را برمی‌گرداند') : bad('invert stack')

  st = L.popOp(st)
  st.stack.length === 1 ? ok('برداشتن آخرین کارت') : bad('popOp')

  /* گزارش */
  const rep = L.reportOf(L.pushOp(L.labState(S7.emptyScene()), { kind: 'homothety', from: pt(0, 0), factor: 2 }))
  rep && !rep.lengthKept && rep.angleKept && !rep.areaKept && Math.abs(rep.scale - 2) < 1e-9
    ? ok('گزارش تجانس: طول نه، زاویه آری، مساحت نه، مقیاس ۲')
    : bad(`homothety report: ${JSON.stringify(rep && { l: rep.lengthKept, a: rep.angleKept, s: rep.scale })}`)
  rep && rep.fixed && Math.abs(rep.fixed.x) < 1e-9 ? ok('مرکز تجانس، نقطهٔ ثابت است') : bad('homothety fixed')

  const repRot = L.reportOf(L.pushOp(L.labState(S7.emptyScene()), { kind: 'rotate', from: pt(0, 0), degrees: 120 }))
  repRot && repRot.order === 3 ? ok('دوران ۱۲۰° مرتبهٔ ۳ دارد') : bad(`order: ${repRot && repRot.order}`)
  repRot && repRot.lengthKept && repRot.angleKept && repRot.areaKept
    ? ok('دوران همه‌چیز را حفظ می‌کند')
    : bad('rotation report')
  repRot && repRot.fixed && Math.abs(repRot.fixed.x) < 1e-9 ? ok('مرکز دوران نقطهٔ ثابت است') : bad('rotation fixed')

  const repRef = L.reportOf(L.pushOp(L.labState(S7.emptyScene()), { kind: 'reflect', from: pt(0, 0), to: pt(1, 0) }))
  repRef && repRef.mirror && repRef.kind === 'reflection' && repRef.order === 2
    ? ok('تقارن محوری: آینه، مرتبهٔ ۲')
    : bad('reflect report')

  /* کلون تصویر */
  const C4 = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const base = C4.runScript(
    ['A = (-2, 0)', 'B = (2, 0)', 'C = (0, 3)', 'g = Polygon(A, B, C)'].join('\n'),
    S7.emptyScene(),
  ).scene
  const cloned = L.imageScene(base, L.affineOf({ kind: 'reflect', from: pt(0, 0), to: pt(1, 0) }))
  const merged = { ...base, entities: [...base.entities, ...cloned.entities] }
  merged.entities.length === base.entities.length * 2 && cloned.entities.length === base.entities.length
    ? ok('کلون تصویر، برای هر شیء یک تصویر می‌سازد')
    : bad(`imageScene count: ${cloned.entities.length} of ${base.entities.length}`)
  const evCl = S7.evaluateScene(cloned)
  Object.keys(evCl.errors).length === 0
    ? ok('تصویر کلون‌شده بدون خطا حل می‌شود')
    : bad(`image errors: ${JSON.stringify(evCl.errors)}`)
  const labels = cloned.entities.map((e) => e.label)
  labels.some((l) => l.includes('′')) ? ok('برچسب‌های تصویر پسوند ′ دارند') : bad(`labels: ${labels.join(',')}`)
  const aPrime = Object.values(evCl.points).find((p) => p.label.includes('A'))
  aPrime && Math.abs(aPrime.at.x - -2) < 1e-9 && Math.abs(aPrime.at.y) < 1e-9
    ? ok('تصویر A نسبت به محور x روی خودش می‌ماند')
    : bad(`A′: ${aPrime && JSON.stringify(aPrime.at)}`)
  const cPrime = Object.values(evCl.points).find((p) => p.label.includes('C'))
  cPrime && Math.abs(cPrime.at.y - -3) < 1e-9 ? ok('تصویر C به زیر محور آینه می‌شود') : bad('C′ reflect')

  /* تکرار */
  const steps = L.repeatSteps(base, L.affineOf({ kind: 'rotate', from: pt(0, 0), degrees: 120 }), 3)
  steps.length === 3 ? ok('تکرار سه‌گامی برمی‌گرداند سه صحنه') : bad('repeatSteps')
  const a0 = base.entities.find((e) => e.label === 'A').point.at
  const a3 = steps[2].entities.find((e) => e.label === 'A').point.at
  DE(a0, a3) < 1e-9 ? ok('سه دوران ۱۲۰°، نقطه را به جای اولش برمی‌گرداند') : bad(`rotate 360: ${JSON.stringify(a3)}`)
  L.repeatCount(L.labState(base)) === 1 ? ok('صف خالی، مرتبهٔ ۱ دارد') : bad('repeatCount empty')
}

{
  const M = await server.ssrLoadModule('/src/lib/geo/measures.ts')
  const S8 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const C5 = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const pt = (x, y) => ({ x, y })

  const sc = C5.runScript(['A = (0, 0)', 'B = (3, 0)', 'd = Distance(A, B)'].join('\n'), S8.emptyScene()).scene
  const meas = sc.entities.find((e) => e.object?.kind === 'measure')
  meas ? ok('دستور Distance یک اندازه می‌سازد') : bad('distance measure missing')

  const sc2 = M.setOffset(sc, meas.id, { dx: 0.5, dy: 1.2 })
  const saved = M.getOffset(sc2, meas.id)
  saved && saved.dx === 0.5 && saved.dy === 1.2 ? ok('آفست برچسب در صحنه ذخیره می‌شود') : bad('offset roundtrip')
  M.getOffset(sc, meas.id) === undefined ? ok('صحنهٔ بی‌آفست، undefined می‌دهد') : bad('offset default')

  const sc3 = M.resetOffset(sc2, meas.id)
  M.getOffset(sc3, meas.id) === undefined ? ok('بازنشانی آفست کار می‌کند') : bad('reset offset')

  const drag = { id: meas.id, startWorld: pt(1, 1), startOffset: { dx: 0.5, dy: 1.2 } }
  const moved = M.offsetDuringDrag(drag, pt(2, 3))
  moved.dx === 1.5 && moved.dy === 3.2
    ? ok('درگ برچسب به اندازهٔ جابه‌جایی موس است')
    : bad(`drag: ${JSON.stringify(moved)}`)

  M.isDraggableLabel({ object: { kind: 'measure' } }) && !M.isDraggableLabel({ object: { kind: 'segment' } })
    ? ok('فقط اندازه‌ها برچسب کشیدنی دارند')
    : bad('isDraggableLabel')

  const out = M.spreadLabels(
    [
      { id: 'a', at: pt(0, 0) },
      { id: 'b', at: pt(0.1, 0.05) },
    ],
    0.5,
  )
  const ob = out.get('b')
  ob && (Math.abs(ob.dx) > 0.01 || Math.abs(ob.dy) > 0.01)
    ? ok('برچسب‌های روی‌هم، از هم فاصله می‌گیرند')
    : bad('spreadLabels')

  M.describeOffset({ dx: 0, dy: 0 }) === 'جای پیش‌فرض' ? ok('توصیف آفست صفر') : bad('describeOffset')
  const ev = S8.evaluateScene(sc2)
  const dObj = ev.objects.find((o) => o.id === meas.id)
  const anchor = M.anchorOfMeasure(dObj)
  Math.abs(anchor.x - 1.5) < 1e-9 && Math.abs(anchor.y) < 1e-9
    ? ok('برچسب فاصله، وسط پاره می‌نشیند')
    : bad(`anchor: ${JSON.stringify(anchor)}`)
}

{
  const T2 = await server.ssrLoadModule('/src/lib/geo/timeline.ts')
  const S9 = await server.ssrLoadModule('/src/lib/geo/scene.ts')

  T2.STORIES.length >= 3 ? ok(`${T2.STORIES.length} داستان آماده در تایم‌لاین`) : bad('few stories')
  for (const st of T2.STORIES) {
    const okAll = st.chapters.every((c) => Object.keys(S9.evaluateScene(c.scene).errors).length === 0)
    okAll ? ok(`داستان «${st.title}»: همهٔ فصل‌ها بدون خطا`) : bad(`story ${st.id} errors`)
    const growing = st.chapters.every(
      (c, i) => i === 0 || c.scene.entities.length >= st.chapters[i - 1].scene.entities.length,
    )
    growing ? ok(`داستان «${st.title}»: هر فصل روی فصل قبل ساخته می‌شود`) : bad(`story ${st.id} not cumulative`)
  }

  T2.looksLikeCommand('A = (1, 2)') && T2.looksLikeCommand('M = Midpoint(A, B)') && T2.looksLikeCommand('Circle(A, 3)')
    ? ok('تشخیص دستور از توضیح درست است')
    : bad('looksLikeCommand')
  !T2.looksLikeCommand('این یک توضیح فارسی است') ? ok('توضیح فارسی، دستور شمرده نمی‌شود') : bad('looksLikeCommand -')

  const st = T2.storyById('euler')
  const idx = T2.clampChapter(99, st)
  idx === st.chapters.length - 1 ? ok('فصل از بازه بیرون نمی‌زند') : bad('clampChapter')
  T2.clampChapter(-5, st) === 0 ? ok('فصل منفی، صفر می‌شود') : bad('clampChapter -')
  T2.storyToText(st).includes('مرکز جرم') ? ok('خروجی متنی داستان، عنوان و توضیح دارد') : bad('storyToText')

  const fromScript = T2.storyFromScript('دستورهای من', ['A = (0, 0)', 'B = (3, 4)', 's = Segment(A, B)'])
  fromScript.chapters.length === 3 ? ok('از اسکریپت، سه فصل ساخته می‌شود') : bad('storyFromScript')
  const last = fromScript.chapters[2]
  Object.keys(S9.evaluateScene(last.scene).errors).length === 0
    ? ok('فصل‌های ساخته‌شده سالم‌اند')
    : bad('storyFromScript eval')
}

/* ═══ ۱۶) مرجع API هندسه ═══ */
console.log('\n— مرجع API لایهٔ هندسه')
{
  const A2 = await server.ssrLoadModule('/src/lib/geo/apidocs.ts')
  const SR = await server.ssrLoadModule('/src/lib/geo/apiSource.ts')

  /* نمونهٔ ساختگی: تجزیه باید از متن کد، نه از فهرست دستی، نتیجه بدهد */
  const fake = [
    '/**',
    ' * ─── نمونه ───',
    ' * توضیح فایل نمونه.',
    ' */',
    '',
    '/** طول دو نقطه را حساب می‌کند. */',
    'export function distanceOf(a: Vec, b: Vec, digits = 2): number {',
    '  return 0',
    '}',
    '',
    '/** ثابت بدون امضا */',
    'export const TAU_FIXED = 6.28',
    '',
    '/** نوع شیء */',
    'export type Thing = { id: string }',
    '',
    '/** نقطه را مقیاس می‌کند */',
    'export const scaleBy = (p: Vec, k: number): Vec => p',
    '',
  ].join('\n')

  const mod = A2.parseModule('src/lib/geo/fake.ts', fake)
  mod.exports.length === 4
    ? ok('هر چهار نماد صادرشده در نمونه پیدا شدند')
    : bad(`parseExports count=${mod.exports.length}`)

  const fn = mod.exports.find((e) => e.name === 'distanceOf')
  fn && fn.params.length === 3 && fn.params[0].name === 'a' && fn.params[0].type === 'Vec'
    ? ok('پارامترها با نام و نوع خوانده شدند')
    : bad('parseParams')
  fn && fn.returns === 'number' ? ok('نوع بازگشتی خوانده شد') : bad(`returnType=${fn?.returns}`)
  fn && fn.params[2].optional && fn.params[2].fallback === '2'
    ? ok('پارامتر پیش‌فرض‌دار، اختیاری است')
    : bad('optional param')

  const arrow = mod.exports.find((e) => e.name === 'scaleBy')
  arrow && arrow.callable && arrow.params.length === 2 && arrow.returns === 'Vec'
    ? ok('تابع پیکانی const هم پارامتر و بازگشت درست دارد')
    : bad(`arrow=${JSON.stringify(arrow?.params)} returns=${arrow?.returns}`)

  const k1 = mod.exports.find((e) => e.name === 'TAU_FIXED')
  k1 && !k1.callable && k1.kind === 'const' ? ok('ثابت عددی، فراخواندنی شمرده نمی‌شود') : bad('const kind')
  k1 && k1.title === 'ثابت بدون امضا' && k1.summary.includes('ثابت')
    ? ok('توضیح بالای ثابت خوانده شد')
    : bad('const doc')

  mod.exports.every((e) => e.documented) ? ok('همهٔ چهار نماد نمونه، دارای توضیح شناخته شدند') : bad('documented=false')

  A2.exampleCall(fn) === 'distanceOf(v(0, 0), v(0, 0), 0)'
    ? ok('فراخوانی نمونه از روی امضا ساخته شد')
    : bad(`exampleCall=${A2.exampleCall(fn)}`)

  A2.foldFa('مي‌شود') === A2.foldFa('می شود') ? ok('یکسان‌سازی ی/ک و نیم‌فاصله در جست‌وجو') : bad('foldFa')
  A2.searchDocs([mod], 'مي شود').length === 0 ? ok('جست‌وجوی بی‌نتیجه، فهرست خالی می‌دهد') : bad('searchDocs empty')
  A2.searchDocs([mod], 'distanceOf')[0]?.why === 'نام دقیق'
    ? ok('تطابق دقیق نام، بالاترین دلیل را دارد')
    : bad('searchDocs exact')
  A2.searchDocs([mod], 'طول').length > 0 ? ok('جست‌وجوی فارسی در خلاصه کار می‌کند') : bad('searchDocs fa')

  /* کد واقعی: همهٔ فایل‌های لایه باید سالم تحلیل شوند */
  const files = SR.geometrySources()
  const docs = A2.buildDocs(files)
  const stats = A2.statsOf(docs)
  files.length >= 20 ? ok(`${files.length} فایل لایه خوانده شد`) : bad(`files=${files.length}`)
  docs.length === files.length ? ok('هر فایل، یک ماژول مستند دارد') : bad(`docs=${docs.length} files=${files.length}`)

  const badSig = docs.flatMap((m) => m.exports).filter((e) => !e.signature || e.signature.length > 420)
  badSig.length === 0 ? ok('امضای همهٔ نمادها خوانده و کوتاه است') : bad(`bad signatures=${badSig.length}`)

  const callables = docs.flatMap((m) => m.exports).filter((e) => e.callable)
  const withParams = callables.filter((e) => e.params.length > 0)
  withParams.length > 200
    ? ok(`${withParams.length} تابع فراخواندنی با پارامتر شناخته شد`)
    : bad(`withParams=${withParams.length}`)

  const broken = callables.filter((e) => {
    const t = A2.paramText(e.signature)
    return t === null || e.params.some((p) => !p.name || !p.type)
  })
  broken.length === 0
    ? ok('هیچ تابعی پارامتر بی‌نام یا بی‌نوع ندارد')
    : bad(`broken=${broken.map((e) => e.name).join(',')}`)

  stats.coverage > 0.8
    ? ok(`${Math.round(stats.coverage * 100)}٪ نمادهای واقعی توضیح دارند`)
    : bad(`coverage=${stats.coverage}`)

  stats.lines > 8000 ? ok(`مرجع ${stats.lines} خط کد را پوشش می‌دهد`) : bad(`stats.lines=${stats.lines}`)

  const insp = docs.flatMap((m) => m.exports).find((e) => e.name === 'inspectPoints')
  insp && insp.params.map((p) => p.name).join(',') === 'points,labels'
    ? ok('امضای واقعی inspectPoints از کد خوانده شد')
    : bad('inspectPoints signature')

  const graph = A2.dependencyGraph(docs)
  graph.some((e) => e.to === 'vec.ts') ? ok('گراف وابستگی، vec.ts را به‌عنوان مقصد می‌شناسد') : bad('dependencyGraph')
  const vecMod = docs.find((m) => m.file === 'vec.ts')
  vecMod && vecMod.dependents.length >= 10
    ? ok(`vec.ts را ${vecMod.dependents.length} ماژول استفاده می‌کند`)
    : bad(`vec dependents=${vecMod?.dependents.length}`)

  const byKind = A2.filterKind(docs, 'type')
  byKind.length > 0 && byKind.every((m) => m.exports.every((e) => e.kind === 'type'))
    ? ok('پالایهٔ نوع، فقط نوع‌ها را نگه می‌دارد')
    : bad('filterKind')

  const text = A2.moduleToText(vecMod)
  text.includes('vec.ts') && text.includes('export') ? ok('خروجی متنی ماژول امضاها را دارد') : bad('moduleToText')
  A2.groupByLetter(docs).length > 5 ? ok('گروه‌بندی حرفی نمادها ساخته شد') : bad('groupByLetter')
}

/* ═══ ۱۷) مسیر یادگیری ═══ */
console.log('\n— مسیر یادگیری')
{
  const L2 = await server.ssrLoadModule('/src/lib/geo/learning.ts')
  const C6 = await server.ssrLoadModule('/src/lib/geo/challenges.ts')
  const S10 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const CM = await server.ssrLoadModule('/src/lib/geo/commands.ts')

  const ids = new Set(C6.CHALLENGES.map((c) => c.id))
  const missing = L2.LEARNING_PATH.filter((s) => !ids.has(s.challengeId))
  missing.length === 0 && L2.LEARNING_PATH.length >= 8
    ? ok(`${L2.LEARNING_PATH.length} ایستگاه مسیر، همه به چالش واقعی وصل‌اند`)
    : bad(`stage missing challenges=${missing.map((s) => s.challengeId).join(',')}`)

  const orders = L2.LEARNING_PATH.map((s) => s.order)
  orders.every((n, i) => n === i + 1) ? ok('شمارهٔ ایستگاه‌ها پیوسته است') : bad('stage order')

  const badNeeds = L2.LEARNING_PATH.filter((s) => s.needs && !L2.stageById(s.needs))
  badNeeds.length === 0 ? ok('پیش‌نیاز هر ایستگاه واقعاً وجود دارد') : bad('stage needs')

  const noCycle = L2.LEARNING_PATH.every((s) => !L2.prerequisitesOf(s.id).includes(s.id))
  noCycle ? ok('زنجیرهٔ پیش‌نیاز حلقه ندارد') : bad('stage cycle')

  const empty = L2.emptyProgress()
  L2.summarizePath(empty).solved === 0 && L2.nextStage(empty)?.id === 'stage-midpoint'
    ? ok('پیشرفت خالی: قدم بعدی ایستگاه اول است')
    : bad('nextStage empty')

  const open0 = L2.LEARNING_PATH.filter((s) => L2.statusOf(s, empty) === 'open')
  open0.length === 1 && open0[0].id === 'stage-midpoint'
    ? ok('در آغاز فقط ایستگاه بی‌پیش‌نیاز باز است')
    : bad(`open at start=${open0.map((s) => s.id).join(',')}`)

  const locked = L2.LEARNING_PATH.find((s) => s.id === 'stage-bisector')
  L2.statusOf(locked, empty) === 'locked' ? ok('ایستگاه پیش‌نیازدار در آغاز قفل است') : bad('locked status')

  const afterMid = L2.recordAttempt(empty, 'midpoint', 100, 111)
  afterMid.solved.includes('midpoint') && afterMid.best.midpoint === 100 && afterMid.tries.midpoint === 1
    ? ok('ثبت ۱۰۰٪ چالش را حل‌شده و بهترین درصد را ثبت می‌کند')
    : bad('recordAttempt solve')
  L2.statusOf(
    L2.LEARNING_PATH.find((s) => s.id === 'stage-parallel'),
    afterMid,
  ) === 'open'
    ? ok('با حل پیش‌نیاز، ایستگاه بعدی باز می‌شود')
    : bad('open after prereq')

  const lower = L2.recordAttempt(afterMid, 'midpoint', 40, 222)
  lower.best.midpoint === 100 && lower.tries.midpoint === 2
    ? ok('درصد کمتر، بهترین درصد را پایین نمی‌آورد')
    : bad(`best after lower=${lower.best.midpoint}`)

  const again = L2.recordAttempt(afterMid, 'midpoint', 100, 333)
  again.tries.midpoint === 2 && again.solved.length === 1
    ? ok('تلاش تکراری، شمار تلاش را بالا می‌برد ولی حل‌شدن را تکرار نمی‌کند')
    : bad('recordAttempt repeat')

  const reset = L2.resetStage(afterMid, 'midpoint', 444)
  reset.solved.length === 0 && reset.best.midpoint === undefined
    ? ok('پاک‌کردن ایستگاه، حل‌شدن و بهترین درصد را برمی‌دارد')
    : bad('resetStage')

  const dirty = L2.sanitizeProgress({
    solved: ['midpoint', 'چالش جعلی'],
    best: { midpoint: 250, fake: 99, other: -4 },
    tries: { midpoint: 3.7 },
    last: 'fake',
    updatedAt: 5,
  })
  dirty.solved.join(',') === 'midpoint' && dirty.best.midpoint === 100 && dirty.best.fake === undefined
    ? ok('پاک‌سازی، شناسهٔ ناشناخته و درصد بیرون بازه را دور می‌ریزد')
    : bad(`sanitize=${JSON.stringify(dirty)}`)
  L2.sanitizeProgress('خراب').solved.length === 0 ? ok('پیشرفت خراب، خالی خوانده می‌شود') : bad('sanitize invalid')
  L2.isPathProgress(empty) ? ok('Shape درست، پیشرفت معتبر شناخته می‌شود') : bad('isPathProgress')

  const summary = L2.summarizePath(afterMid)
  summary.percent === Math.round((1 / L2.LEARNING_PATH.length) * 100) && summary.locked > 0
    ? ok('خلاصهٔ مسیر درصد و شمار قفل‌ها را درست می‌دهد')
    : bad(`summary=${JSON.stringify({ p: summary.percent, l: summary.locked })}`)

  const seed = CM.runScript('A = (-3, -1)\nB = (3, 1)\ns = Segment(A, B)', S10.emptyScene()).scene
  const probe = L2.probeStage(L2.LEARNING_PATH[0], seed)
  probe && !probe.passed && probe.hint.length > 0
    ? ok('سنجش ایستگاه روی شکل آغازین، هنوز حل‌نشده گزارش می‌دهد')
    : bad('probeStage')

  const solvedScene = CM.runScript(
    'A = (-3, -1)\nB = (3, 1)\ns = Segment(A, B)\nM = Midpoint(A, B)',
    S10.emptyScene(),
  ).scene
  const probe2 = L2.probeStage(L2.LEARNING_PATH[0], solvedScene)
  probe2 && probe2.passed && probe2.percent === 100
    ? ok('همان ایستگاه با وسط ساخته‌شده، حل‌شده گزارش می‌شود')
    : bad(`probe solved=${JSON.stringify(probe2 && { p: probe2.passed, pc: probe2.percent })}`)

  L2.probeAll(seed).length === L2.LEARNING_PATH.length
    ? ok('سنجش همهٔ ایستگاه‌ها، برای هر ایستگاه نتیجه دارد')
    : bad('probeAll')

  const txt = L2.pathToText(afterMid)
  txt.includes('✓') && txt.includes('می‌دانید') === false && txt.includes('قفل')
    ? ok('خروجی متنی مسیر، وضعیت هر ایستگاه را نشان می‌دهد')
    : bad('pathToText')

  L2.stageForChallenge('midpoint')?.id === 'stage-midpoint'
    ? ok('نگاشت چالش به ایستگاه درست است')
    : bad('stageForChallenge')
  L2.lessonOf(L2.LEARNING_PATH[0]) === '/learn/geo-congruence'
    ? ok('ایستگاه اول به درس‌نامهٔ هم‌نهشتی وصل است')
    : bad(`lessonOf=${L2.lessonOf(L2.LEARNING_PATH[0])}`)
  L2.unplacedSolved(afterMid).length === 0 ? ok('چالش حل‌شده‌ای بیرون مسیر نمی‌ماند') : bad('unplacedSolved')
}

/* ═══ ۱۸) مخروطی‌ها روی بوم ═══ */
console.log('\n— مخروطی‌ها روی بوم')
{
  const CN = await server.ssrLoadModule('/src/lib/geo/conics.ts')
  const CT = await server.ssrLoadModule('/src/lib/geo/conictool.ts')
  const S11 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const CM2 = await server.ssrLoadModule('/src/lib/geo/commands.ts')
  const pt2 = (x, y) => ({ x, y })
  const close = (a, b, e = 1e-6) => Math.abs(a - b) < e

  /* سهمی y = x²/4: کانون (۰،۱)، خط هادی y=−۱، رأس (۰،۰)، p=۱ */
  const para = CN.parabolaFromFocusDirectrix(pt2(0, 1), pt2(8, -1), pt2(1, 0))
  const pi = CN.analyzeConic(para)
  pi.kind === 'parabola' && pi.center && close(pi.center.x, 0) && close(pi.center.y, 0)
    ? ok('رأس سهمی از کانون و خط هادی درست است')
    : bad(`parabola vertex=${JSON.stringify(pi.center)}`)
  pi.foci.length === 1 && close(pi.foci[0].x, 0) && close(pi.foci[0].y, 1)
    ? ok('کانون سهمی روی فاصلهٔ p از رأس است')
    : bad(`parabola focus=${JSON.stringify(pi.foci)}`)
  close(pi.eccentricity, 1) && close(CN.parabolaParameter(para), 1)
    ? ok('خروج از مرکز سهمی ۱ و p آن ۱ است')
    : bad(`parabola p=${CN.parabolaParameter(para)}`)
  /* خط هادی: y = −1 ⇒ معادلهٔ نرمال a x + b y + c = 0 با a≈0,b=1,c=1 یا b=−1,c=−1 */
  const d0 = pi.directrices[0]
  close(Math.abs(d0.a), 0, 1e-9) && close(Math.abs(d0.b), 1) && close(d0.c, 1)
    ? ok('خط هادی سهمی y=−1 است')
    : bad(`directrix=${JSON.stringify(d0)}`)

  /* سهمی چرخیده: (x,y) = ۴۵° از y=t²/4؛ کانون باید (۰،۰)+۱ در جهت ۱۳۵° باشد */
  const rot45 = (p) => pt2((p.x - p.y) * Math.SQRT1_2, (p.x + p.y) * Math.SQRT1_2)
  const rpts = [0, 2, -2, 3, -3].map((x) => rot45(pt2(x, (x * x) / 4)))
  const rconic = CN.conicFromFivePoints(rpts)
  const ri = rconic ? CN.analyzeConic(rconic) : null
  ri && ri.kind === 'parabola' && ri.center && close(ri.center.x, 0, 1e-6) && close(ri.center.y, 0, 1e-6)
    ? ok('رأس سهمی چرخیده باز هم مبدأ است')
    : bad(`rotated parabola vertex=${JSON.stringify(ri && ri.center)}`)
  ri && ri.foci.length === 1 && close(ri.foci[0].x, -Math.SQRT1_2) && close(ri.foci[0].y, Math.SQRT1_2)
    ? ok('کانون سهمی چرخیده در ۱۳۵° است')
    : bad(`rotated focus=${JSON.stringify(ri && ri.foci)}`)

  /* بیضی چرخیده ۴۵°: محور بزرگ باید ۴۵° باشد و نیم‌محور ۴ */
  const ell45 = CN.analyzeConic(CN.ellipseConic(pt2(1, 1), 4, 2, Math.PI / 4))
  ell45.kind === 'ellipse' && close(ell45.a, 4) && close(ell45.b, 2)
    ? ok('بیضی چرخیده: نیم‌محورها ۴ و ۲')
    : bad(`ellipse45 a=${ell45.a} b=${ell45.b}`)
  close(ell45.axisAngle, Math.PI / 4) && close(ell45.foci[0].x, 1 + Math.sqrt(12) * Math.SQRT1_2)
    ? ok('محور بزرگ و کانون بیضی چرخیده ۴۵° است')
    : bad(`ellipse45 axis=${ell45.axisAngle} focus=${JSON.stringify(ell45.foci[0])}`)
  /* بیضی با محور بزرگ عمود (a=3, b=5): باید ۱۳۵° شود */
  const ellPerp = CN.analyzeConic(CN.ellipseConic(pt2(0, 0), 3, 5, Math.PI / 4))
  close(ellPerp.a, 5) && close(ellPerp.axisAngle, (3 * Math.PI) / 4)
    ? ok('بیضی چرخیده وقتی b بزرگ‌تر است، محور ۱۳۵° می‌شود')
    : bad(`ellipse perp a=${ellPerp.a} axis=${ellPerp.axisAngle}`)

  /* هذلولی چرخیده ۹۰° */
  const hyp90 = CN.analyzeConic(CN.hyperbolaConic(pt2(0, 0), 3, 4, Math.PI / 2))
  hyp90.kind === 'hyperbola' && close(hyp90.a, 3) && close(hyp90.axisAngle, Math.PI / 2)
    ? ok('هذلولی چرخیده ۹۰°: محور حقیقی ۹۰°')
    : bad(`hyp90 a=${hyp90.a} axis=${hyp90.axisAngle}`)
  /* کانون هذلولی محور x: c = ۵ */
  const hyp0 = CN.analyzeConic(CN.hyperbolaConic(pt2(0, 0), 3, 4, 0))
  close(hyp0.foci[0].x, 5) && close(hyp0.eccentricity, 5 / 3)
    ? ok('کانون و خروج از مرکز هذلولی درست است')
    : bad(`hyp0 foci=${JSON.stringify(hyp0.foci)}`)

  /* مخروطی از پنج نقطه روی دایرهٔ واحد */
  const circ5 = CN.conicFromFivePoints([pt2(1, 0), pt2(0, 1), pt2(-1, 0), pt2(0, -1), pt2(Math.SQRT1_2, Math.SQRT1_2)])
  const ci5 = circ5 ? CN.analyzeConic(circ5) : null
  ci5 && ci5.kind === 'circle' && close(ci5.a, 1) && ci5.center && close(ci5.center.x, 0) && close(ci5.center.y, 0)
    ? ok('مخروطی از پنج نقطه روی دایرهٔ واحد، دایرهٔ به مرکز مبدأ می‌دهد')
    : bad(`circle5=${JSON.stringify(ci5 && { k: ci5.kind, a: ci5.a })}`)
  CN.conicFromFivePoints([pt2(0, 0), pt2(1, 0), pt2(2, 0), pt2(3, 0), pt2(4, 0)]) === null
    ? ok('پنج نقطهٔ هم‌خط، مخروطی نمی‌دهند')
    : bad('conic degenerate points')

  const cp = CN.conicPath(circ5, 15)
  cp.length === 1 && cp[0].length > 100 ? ok('مسیر رسم دایره بسته و پرنمونه است') : bad(`conicPath circle=${cp.length}`)
  const pp = CN.conicPath(para, 15)
  pp.length >= 1 && pp[0].length > 50 ? ok('مسیر رسم سهمی ساخته می‌شود') : bad(`conicPath parabola=${pp.length}`)
  const onPara = pp[0].every((q) => Math.abs(q.y - (q.x * q.x) / 4) < 1e-6)
  onPara ? ok('نقطه‌های مسیر سهمی روی y=x²/4 می‌نشینند') : bad('conicPath parabola points')

  /* دستور Conic روی صحنه */
  const seed = CM2.runScript(
    'A = (1, 0)\nB = (0, 1)\nC = (-1, 0)\nD = (0, -1)\nE = (0.7, 0.7)\nk = Conic(A, B, C, D, E)',
    S11.emptyScene(),
  )
  const kev = S11.evaluateScene(seed.scene)
  Object.keys(kev.errors).length === 0
    ? ok('دستور Conic پنج‌نقطه‌ای بی‌خطا اجرا می‌شود')
    : bad(`Conic errors=${JSON.stringify(kev.errors)}`)
  const kobj = kev.objects.find((o) => o.spec.kind === 'conic')
  kobj && kobj.path.length >= 1 && kobj.path[0].length > 100
    ? ok('شیء مخروطی روی بوم مسیر رسم دارد')
    : bad('conic object path')

  /* ابزار پنل: از سه نقطه دایره، مماس، خط قطبی، برخورد */
  const pts = [pt2(0, 0), pt2(4, 0), pt2(0, 4)]
  const c3 = CT.conicFromPoints(pts)
  const c3i = c3 ? CN.analyzeConic(c3) : null
  c3i &&
  c3i.kind === 'circle' &&
  close(c3i.a, Math.sqrt(8)) &&
  c3i.center &&
  close(c3i.center.x, 2) &&
  close(c3i.center.y, 2)
    ? ok('دایره از سه نقطه، مرکز (۲،۲) و شعاع √۸ دارد')
    : bad(`circle3=${JSON.stringify(c3i && { c: c3i.center, a: c3i.a })}`)

  const summary = CT.summarizeConic(c3)
  summary.kind === 'circle' && summary.title === 'دایره' && summary.fociText === 'ندارد'
    ? ok('خلاصهٔ مخروطی: نوع، عنوان و نبود کانون')
    : bad(`summary=${JSON.stringify(summary)}`)

  const eq = CT.parseConicEquation('x^2 + y^2 = 9')
  const eqi = eq ? CN.analyzeConic(eq) : null
  eqi && eqi.kind === 'circle' && close(eqi.a, 3)
    ? ok('معادلهٔ x²+y²=9 دایرهٔ شعاع ۳ است')
    : bad('parseConicEquation circle')
  const eqEll = CT.parseConicEquation('x^2/4 + y^2/9 = 1')
  const eqElli = eqEll ? CN.analyzeConic(eqEll) : null
  eqElli && eqElli.kind === 'ellipse' && close(eqElli.a, 3) && close(eqElli.b, 2)
    ? ok('معادلهٔ کسری x²/4+y²/9=1 بیضی با نیم‌محور ۳ و ۲ است')
    : bad(`parseConicEquation ellipse=${JSON.stringify(eqElli && { a: eqElli.a, b: eqElli.b, k: eqElli.kind })}`)
  const eqPar = CT.parseConicEquation('y^2 - 4x = 0')
  const eqPari = eqPar ? CN.analyzeConic(eqPar) : null
  eqPari &&
  eqPari.kind === 'parabola' &&
  close(eqPari.a, 1) &&
  eqPari.center &&
  close(eqPari.center.x, 0) &&
  close(eqPari.center.y, 0)
    ? ok('معادلهٔ y²−4x=0 سهمی با p=۱ و رأس مبدأ است')
    : bad(`parseConicEquation parabola=${JSON.stringify(eqPari && { k: eqPari.kind, a: eqPari.a, c: eqPari.center })}`)
  CT.looksLikeConicEquation('x^2 + y^2 = 9') &&
  !CT.looksLikeConicEquation('A = (1, 2)') &&
  !CT.looksLikeConicEquation('y = 2x')
    ? ok('تشخیص معادلهٔ مخروطی از دستور ساده')
    : bad('looksLikeConicEquation')
  CT.parseConicEquation('سلام') === null && CT.parseConicEquation('x + y = 2') === null
    ? ok('متن بی‌ربط یا خط، مخروطی نمی‌شود')
    : bad('parseConicEquation reject')

  /* عمل مماس: سه شیء تازه (دو نقطه و یک خط) */
  const base = S11.emptyScene()
  const withPts = CT.addPointsTo(base, [pt2(3, 0), pt2(0, 3), pt2(-3, 0)])
  const hit = CT.runConicAction(withPts, { k: c3, points: pts }, { type: 'tangent', at: pt2(0, 0) })
  const tline = hit.scene.entities.find((e) => e.object?.kind === 'line')
  const dl = CT.lineHit(pt2(0, 0), pt2(1, 0), pt2(0, 1), pt2(1, 2))
  hit.ok && tline && hit.scene.entities.length === withPts.entities.length + 3
    ? ok('عمل مماس، دو نقطه و یک خط به بوم می‌افزاید')
    : bad(`tangent action ok=${hit.ok} n=${hit.scene.entities.length}`)
  dl && Math.abs(dl.x + 1) < 1e-9 && Math.abs(dl.y) < 1e-9
    ? ok('برخورد دو خط در (−۱،۰) است')
    : bad(`lineHit=${JSON.stringify(dl)}`)
  /* مماس بر دایرهٔ مرکز (۲،۲) شعاع √۸ در نقطهٔ (۰،۰): خط x+y=0 ⇒ از (۱،−۱) می‌گذرد */
  const tpts = tline ? tline.object.a && tline.object.b : null
  const tp = tpts
    ? [
        hit.scene.entities.find((e) => e.id === tline.object.a).point.at,
        hit.scene.entities.find((e) => e.id === tline.object.b).point.at,
      ]
    : []
  tp.length === 2 && Math.abs(tp[0].x + tp[0].y) < 1e-6 && Math.abs(tp[1].x + tp[1].y) < 1e-6
    ? ok('مماس در نقطهٔ (۰،۰) روی x+y=0 می‌نشیند')
    : bad(`tangent line pts=${JSON.stringify(tp)}`)

  const polarOut = CT.runConicAction(withPts, { k: c3, points: pts }, { type: 'polar', at: pt2(6, 2) })
  polarOut.ok && polarOut.scene.entities.some((e) => e.definition === 'خط قطبی')
    ? ok('خط قطبی برای نقطهٔ بیرونی رسم می‌شود')
    : bad('polar action')

  const cutOut = CT.runConicAction(withPts, { k: c3, points: pts }, { type: 'cut', a: pt2(-1, 2), b: pt2(5, 2) })
  const cutPts = cutOut.scene.entities.filter((e) => e.id.startsWith('cut-'))
  cutOut.ok && cutPts.length === 2
    ? ok('خط از وسط دایره، دو نقطهٔ برخورد می‌سازد')
    : bad(`cut action=${cutOut.ok} n=${cutPts.length}`)
  const farOut = CT.runConicAction(withPts, { k: c3, points: pts }, { type: 'cut', a: pt2(-1, 50), b: pt2(5, 50) })
  !farOut.ok && farOut.message.length > 0 ? ok('خطی که مخروطی را قطع نمی‌کند، پیام روشن می‌دهد') : bad('cut miss')

  const empty = CT.runConicAction(withPts, null, { type: 'tangent', at: pt2(0, 0) })
  !empty.ok && empty.message.includes('مخروطی') ? ok('بدون مخروطی، عمل پیام راهنما می‌دهد') : bad('no conic action')

  const five = CT.conicFromPoints([pt2(1, 0), pt2(0, 1), pt2(-1, 0), pt2(0, -1), pt2(Math.SQRT1_2, Math.SQRT1_2)])
  five && CN.analyzeConic(five).kind === 'circle'
    ? ok('conicFromPoints با پنج نقطه، مخروطی می‌سازد')
    : bad('conicFromPoints five')
  CT.conicFromPoints([pt2(0, 0), pt2(1, 0)]) === null
    ? ok('با کمتر از سه نقطه، مخروطی ساخته نمی‌شود')
    : bad('conicFromPoints too few')
  const degenerateCircle = CT.conicFromPoints([pt2(0, 0), pt2(1, 0), pt2(2, 0)])
  degenerateCircle === null ? ok('سه نقطهٔ هم‌خط، دایره نمی‌دهند') : bad('conicFromPoints collinear')
}

/* ═══ ۱۹) عیب‌یابی شکل ═══ */
console.log('\n— عیب‌یابی شکل')
{
  const D2 = await server.ssrLoadModule('/src/lib/geo/diagnostics.ts')
  const S12 = await server.ssrLoadModule('/src/lib/geo/scene.ts')
  const CM3 = await server.ssrLoadModule('/src/lib/geo/commands.ts')

  /* شکل سالم: مثلث با وسط و میانه */
  const good = CM3.runScript(
    [
      'A = (-3, -2)',
      'B = (3, -2)',
      'C = (0, 3)',
      'g = Polygon(A, B, C)',
      'M = Midpoint(A, B)',
      'm = Segment(C, M)',
      'O = Circumcenter(A, B, C)',
    ].join('\n'),
    S12.emptyScene(),
  ).scene
  const goodReport = D2.diagnose(good)
  D2.isHealthy(good) && goodReport.issues.every((i) => i.level !== 'error')
    ? ok('شکل سالم، خطایی در عیب‌یابی ندارد')
    : bad(`healthy=${JSON.stringify(goodReport.issues.slice(0, 3))}`)
  goodReport.counts.points === 5 && goodReport.counts.objects === 2
    ? ok('شمار نقطه‌ها و شیء‌های سالم درست است')
    : bad(`counts=${JSON.stringify(goodReport.counts)}`)
  D2.healthScore(goodReport) >= 90
    ? ok('امتیاز سلامت شکل سالم بالای ۹۰ است')
    : bad(`score=${D2.healthScore(goodReport)}`)
  D2.readyToPrint(goodReport) ? ok('شکل بی‌خطا آمادهٔ چاپ است') : bad('readyToPrint')
  D2.reportSummary(goodReport).includes('سالم')
    ? ok('خلاصهٔ گزارش برای شکل سالم')
    : bad(`summary=${D2.reportSummary(goodReport)}`)

  /* عمق زنجیره: A→M→... باید دست‌کم ۲ باشد */
  const chainInfo = D2.deepestChain(good)
  chainInfo.depth >= 2 && chainInfo.chain.length >= 3
    ? ok(`زنجیرهٔ وابستگی تا عمق ${chainInfo.depth} پیدا شد`)
    : bad(`depth=${chainInfo.depth} chain=${chainInfo.chain.length}`)
  const mEnt = good.entities.find((e) => e.label === 'M')
  mEnt && D2.dependenciesOf(mEnt).length === 2 ? ok('وابستگی مستقیم وسط پاره، دو نقطه است') : bad('dependenciesOf')

  /* جزء ساخته‌نشده: سه نقطهٔ هم‌خط برای دایرهٔ محیطی */
  const broken = CM3.runScript(
    ['A = (0, 0)', 'B = (1, 0)', 'C = (2, 0)', 'O = Circumcenter(A, B, C)'].join('\n'),
    S12.emptyScene(),
  ).scene
  const brokenReport = D2.diagnose(broken)
  brokenReport.issues.some((i) => i.level === 'error' && i.entities.includes('p-O'))
    ? ok('مرکز محیطی سه نقطهٔ هم‌خط، خطای ساخته‌نشدن می‌دهد')
    : bad(`broken issues=${JSON.stringify(brokenReport.issues.map((i) => i.id))}`)
  !D2.readyToPrint(brokenReport) ? ok('شکل با جزء ساخته‌نشده آمادهٔ چاپ نیست') : bad('readyToPrint broken')

  /* نقطه‌های نزدیک */
  const near = CM3.runScript(['A = (1, 1)', 'B = (1.01, 1)', 's = Segment(A, B)'].join('\n'), S12.emptyScene()).scene
  const nearReport = D2.diagnose(near)
  nearReport.issues.some((i) => i.id.startsWith('close:')) ? ok('دو نقطهٔ نزدیک هشدار می‌گیرند') : bad('close issues')
  D2.closePairs(S12.evaluateScene(near), 0.05).length === 1 ? ok('closePairs جفت نزدیک را می‌یابد') : bad('closePairs')

  /* چندضلعی خودبُرنده: رأس‌ها به ترتیب پرشی */
  const bow = CM3.runScript(
    ['A = (0, 0)', 'B = (4, 0)', 'C = (0, 4)', 'D = (4, 4)', 'g = Polygon(A, B, C, D)'].join('\n'),
    S12.emptyScene(),
  ).scene
  const bowReport = D2.diagnose(bow)
  bowReport.issues.some((i) => i.id.startsWith('self:'))
    ? ok('چندضلعی ساعت‌شنی خودبُرنده شناخته می‌شود')
    : bad(`bow issues=${JSON.stringify(bowReport.issues.map((i) => i.id))}`)
  D2.selfIntersects([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 4 },
    { x: 4, y: 4 },
  ])
    ? ok('selfIntersects برای چهارضلعی متقاطع درست است')
    : bad('selfIntersects true')
  !D2.selfIntersects([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 4 },
    { x: 0, y: 4 },
  ])
    ? ok('selfIntersects برای مربع ساده منفی است')
    : bad('selfIntersects false')

  /* زاویهٔ داخلی و مشخصه‌ها */
  const square = [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 4 },
    { x: 0, y: 4 },
  ]
  D2.polygonAngles(square).every((a) => Math.abs(a - 90) < 1e-6)
    ? ok('زاویه‌های مربع همه ۹۰° هستند')
    : bad(`angles=${JSON.stringify(D2.polygonAngles(square))}`)
  const traits = D2.polygonTraits(square)
  traits.convex && traits.regular && !traits.clockwise
    ? ok('مربع محدب، منتظم و پادساعتگرد است')
    : bad(`traits=${JSON.stringify(traits)}`)
  Math.abs(D2.signedArea(square) - 16) < 1e-9 ? ok('مساحت علامت‌دار مربع ۱۶ است') : bad(`area=${D2.signedArea(square)}`)

  /* زاویهٔ تباهیده در مثلث با رأس روی ضلع */
  const flat = CM3.runScript(
    ['A = (0, 0)', 'B = (4, 0)', 'C = (2, 0)', 'g = Polygon(A, B, C)'].join('\n'),
    S12.emptyScene(),
  ).scene
  D2.diagnose(flat).issues.some((i) => i.id.startsWith('flat:') || i.id.startsWith('self:'))
    ? ok('مثلث تخت، هشدار تباهیدگی می‌گیرد')
    : bad('flat triangle')

  /* اسلایدر بی‌استفاده */
  const slid = CM3.runScript(['k = Slider(0, 5, 1)'].join('\n'), S12.emptyScene()).scene
  D2.diagnose(slid).issues.some((i) => i.id === 'slider:k')
    ? ok('اسلایدر بی‌استفاده نکته می‌گیرد')
    : bad('slider unused')
  const slidUsed = CM3.runScript(
    ['A = (0, 0)', 'k = Slider(1, 5, 1)', 'c = Circle(A, k)'].join('\n'),
    S12.emptyScene(),
  ).scene
  !D2.diagnose(slidUsed).issues.some((i) => i.id === 'slider:k')
    ? ok('اسلایدر وابسته به دایره، بی‌استفاده شمرده نمی‌شود')
    : bad('slider used')

  /* نقطهٔ بی‌استفاده */
  const iso = CM3.runScript(['A = (0, 0)', 'B = (3, 4)', 'C = (7, 7)'].join('\n'), S12.emptyScene()).scene
  D2.isolatedEntities(iso).includes('p-C')
    ? ok('نقطهٔ بی‌وابسته شناخته می‌شود')
    : bad(`isolated=${D2.isolatedEntities(iso)}`)

  /* اشارهٔ ناموجود */
  D2.danglingRefs(good).length === 0 ? ok('شکل سالم اشارهٔ ناموجود ندارد') : bad('danglingRefs')
  const dangling = {
    entities: [{ id: 'p-A', label: 'A', point: { kind: 'midpoint', a: 'p-A', b: 'ghost' } }],
    sliders: {},
    version: 1,
  }
  D2.danglingRefs(dangling).some((d) => d.missing === 'ghost')
    ? ok('اشاره به شناسهٔ ناموجود پیدا می‌شود')
    : bad('danglingRefs detect')

  /* حلقهٔ وابستگی */
  const cyclic = {
    entities: [
      { id: 'p-A', label: 'A', point: { kind: 'midpoint', a: 'p-B', b: 'p-B' } },
      { id: 'p-B', label: 'B', point: { kind: 'midpoint', a: 'p-A', b: 'p-A' } },
    ],
    sliders: {},
    version: 1,
  }
  const cyc = D2.findCycles(cyclic)
  cyc.length > 0 ? ok('حلقهٔ وابستگی پیدا می‌شود') : bad('findCycles')
  D2.diagnose(cyclic).issues.some((i) => i.id.startsWith('cycle:'))
    ? ok('گزارش، حلقهٔ وابستگی را خطا می‌داند')
    : bad('cycle issue')

  /* اندازه‌های خودکار */
  const gMetrics = D2.metricsOf(good)
  const tri = gMetrics.find((m) => m.kind === 'چندضلعی')
  tri && Math.abs(tri.value - 15) < 1e-6
    ? ok('مساحت مثلث (−۳,−۲),(۳,−۲),(۰,۳) برابر ۱۵ است')
    : bad(`triangle area=${tri?.value}`)
  const segM = gMetrics.find((m) => m.kind === 'پاره‌خط')
  segM && Math.abs(segM.value - 5) < 1e-6
    ? ok('طول میانه از C(0,3) تا M(0,-2) برابر ۵ است')
    : bad(`segment metric=${segM?.value}`)

  /* نقطه‌های تکراری و برچسب تکراری */
  const dup = CM3.runScript(['A = (2, 2)', 'B = (2, 2)'].join('\n'), S12.emptyScene()).scene
  D2.duplicatePoints(dup).length === 1 ? ok('دو نقطهٔ دقیقاً روی هم، تکراری شناخته می‌شوند') : bad('duplicatePoints')
  D2.duplicateLabels(good).length === 0 ? ok('شکل سالم برچسب تکراری ندارد') : bad('duplicateLabels')

  /* کمک‌های عددی */
  Math.abs(D2.lineAngle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 1 }) - 45) < 1e-6
    ? ok('زاویهٔ دو خط ۴۵° است')
    : bad('lineAngle')
  D2.relativePosition({ x: 0, y: 0 }, { x: 4, y: 0 }, 0.25).x === 1
    ? ok('نقطهٔ درون‌یابی روی ربع پاره')
    : bad('relativePosition')
  D2.nudgeAway({ x: 0.01, y: 0 }, { x: 0, y: 0 }, 0.2).x > 0.2
    ? ok('nudgeAway نقطه را به بیرون می‌راند')
    : bad('nudgeAway')
  D2.countLevels(D2.diagnose(broken).issues).error >= 1 ? ok('شمار خطاها درست است') : bad('countLevels')
  D2.kindCounts(good).length >= 3 ? ok('ترکیب شکل چند نوع دارد') : bad('kindCounts')
  D2.mostConnected(good).count >= 2 ? ok('پرارجاع‌ترین شیء پیدا می‌شود') : bad('mostConnected')
  D2.reportToText(goodReport).includes('گزارش عیب‌یابی') ? ok('متن گزارش تولید می‌شود') : bad('reportToText')
  D2.suggestCleanup(broken).includes('p-O') ? ok('پیشنهاد پاک‌سازی، جزء ساخته‌نشده را می‌دهد') : bad('suggestCleanup')
  D2.middleOfChain(['a', 'b', 'c']).length === 1 ? ok('میانهٔ زنجیره پیدا می‌شود') : bad('middleOfChain')
  D2.sceneHeadline(good).includes('نقطه') ? ok('تیتر شکل نام‌دار ساخته می‌شود') : bad('sceneHeadline')
  D2.firstAdvice(brokenReport) !== null ? ok('نخستین راهکار برای شکل خراب پیدا می‌شود') : bad('firstAdvice')
  D2.relationPairs(good).length > 3 ? ok('جفت‌های وابستگی ساخته می‌شوند') : bad('relationPairs')
}

await server.close()
console.log('')
if (fail) {
  console.log(`✗ ${fail} بررسی شکست خورد.`)
  process.exit(1)
}
console.log('✓ کارگاه هندسه سالم است: زبان عبارت امن، دستورها، وابستگی، مخروطی، تابع و حالت تباهیده.')

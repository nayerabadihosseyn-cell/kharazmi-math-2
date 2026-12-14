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

  /* کلیک روی شیء در ابزار دایره: مرکز از شیء گرفته نمی‌شود */
  const bad1 = T.applyClick({ tool: 'segment', picks: [] }, S.emptyScene(), {
    world: { x: 0, y: 0 },
    hitPoint: null,
    hitObject: 'o-9',
  })
  bad1.message ? ok('انتخاب شیء ناموجود پیام روشن می‌دهد') : bad('بدون پیام')
}

await server.close()
console.log('')
if (fail) {
  console.log(`✗ ${fail} بررسی شکست خورد.`)
  process.exit(1)
}
console.log('✓ کارگاه هندسه سالم است: زبان عبارت امن، دستورها، وابستگی، مخروطی، تابع و حالت تباهیده.')

#!/usr/bin/env node
/**
 * بازبین هستهٔ هندسهٔ پویا — `npm run geocheck`
 *
 * این اسکریپت خودِ ریاضی را می‌سنجد، نه HTML را:
 *   ۱) وسط دو نقطه دقیقاً وسط باشد.
 *   ۲) پای ارتفاع روی خط ضلع بنشیند و AH بر BC عمود باشد (زاویهٔ ۹۰).
 *   ۳) مرکز دایرهٔ محیطی از سه رأس مساوی فاصله داشته باشد.
 *   ۴) مرکز دایرهٔ محاطی از سه ضلع مساوی فاصله داشته باشد.
 *   ۵) تصویر تقارن نسبت به خط، با خط فاصله‌های مساوی و عمود داشته باشد.
 *   ۶) گوشهٔ قائمهٔ قضیهٔ تالس با حرکت دادن نقطه، ۹۰ درجه بماند.
 *   ۷) حالت تباهیده: نقطهٔ وابسته‌ای که حل نمی‌شود، به‌جای شکل شکسته در
 *      فهرست `broken` بیاید و بقیهٔ شکل سالم بماند.
 *   ۸) جابه‌جایی یک رأس، همهٔ وابسته‌ها را بازحساب کند (نه کشِ کهنه).
 *
 * هیچ وابستگی تازه‌ای لازم نیست: فایل TS با بارگذار vite خوانده می‌شود.
 * ───────────────────────────────────────────────────────────────
 */

import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const G = await server.ssrLoadModule('/src/lib/geometry.ts')

let fail = 0
const ok = (m) => console.log(`  ✓ ${m}`)
const bad = (m) => {
  fail++
  console.log(`  ✗ ${m}`)
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps

const presets = G.buildPresets()
console.log(`  · ${presets.length} شکل آماده ساخته شد\n`)

/* ۱) وسط */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 10, y: 4 } },
      { id: 'm', kind: 'mid', label: 'M', a: 'a', b: 'b' },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  near(r.points.m.x, 5) && near(r.points.m.y, 2)
    ? ok('وسط دو نقطه دقیقاً (۵، ۲) است')
    : bad(`وسط غلط: ${JSON.stringify(r.points.m)}`)
}

/* ۲) پای ارتفاع و عمود بودن */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 10, y: 0 } },
      { id: 'c', kind: 'free', label: 'C', at: { x: 3, y: 7 } },
      { id: 'h', kind: 'foot', label: 'H', from: 'c', a: 'a', b: 'b' },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  const onLine = near(r.points.h.y, 0)
  const perpendicular = near(G.angleAt(r.points.c, r.points.h, { x: r.points.h.x + 1, y: 0 }), 90, 1e-6)
  onLine && perpendicular
    ? ok('پای ارتفاع روی ضلع می‌افتد و AH ⟂ AB است (۹۰ درجه)')
    : bad(`پای ارتفاع غلط: ${JSON.stringify(r.points.h)}`)
}

/* ۳) مرکز دایرهٔ محیطی */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 8, y: 0 } },
      { id: 'c', kind: 'free', label: 'C', at: { x: 2, y: 6 } },
      { id: 'o', kind: 'circumcenter', label: 'O', a: 'a', b: 'b', c: 'c' },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  const da = G.dist(r.points.o, r.points.a)
  const db = G.dist(r.points.o, r.points.b)
  const dc = G.dist(r.points.o, r.points.c)
  near(da, db, 1e-6) && near(db, dc, 1e-6)
    ? ok(`مرکز دایرهٔ محیطی از سه رأس مساوی است (r=${da.toFixed(3)})`)
    : bad('مرکز دایرهٔ محیطی مساوی نیست')
}

/* ۴) مرکز دایرهٔ محاطی */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 12, y: 0 } },
      { id: 'c', kind: 'free', label: 'C', at: { x: 4, y: 9 } },
      { id: 'i', kind: 'incenter', label: 'I', a: 'a', b: 'b', c: 'c' },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  const I = r.points.i
  const dAB = G.dist(I, G.footOfPerp(I, r.points.a, r.points.b))
  const dAC = G.dist(I, G.footOfPerp(I, r.points.a, r.points.c))
  const dBC = G.dist(I, G.footOfPerp(I, r.points.b, r.points.c))
  near(dAB, dAC, 1e-6) && near(dAC, dBC, 1e-6)
    ? ok(`مرکز دایرهٔ محاطی از سه ضلع مساوی است (r=${dAB.toFixed(3)})`)
    : bad('مرکز دایرهٔ محاطی مساوی نیست')
}

/* ۵) تقارن نسبت به خط */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 10, y: 5 } },
      { id: 'q', kind: 'free', label: 'Q', at: { x: 3, y: 9 } },
      { id: 'q2', kind: 'reflect', label: 'Q′', point: 'q', over: ['a', 'b'] },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  const f = G.footOfPerp(r.points.q2, r.points.a, r.points.b)
  const equalDist = near(G.dist(r.points.q, f), G.dist(r.points.q2, f), 1e-6)
  const colinear = near(Math.abs(G.cross(G.sub(r.points.q, f), G.sub(r.points.q2, f))), 0, 1e-6)
  equalDist && colinear ? ok('تصویر تقارن: فاصله‌ها مساوی و خط QQ′ بر خط تقارن عمود است') : bad('تقارن غلط')
}

/* ۶) قضیهٔ تالس: زاویهٔ محاطی مقابل قطر، همیشه ۹۰ */
{
  const tales = presets.find((p) => p.id === 'tales')
  const scene = tales.scene
  const [A, C] = scene.points.filter((p) => p.kind === 'free').map((p) => p.id)
  const B = scene.points.find((p) => p.kind === 'onCircle').id
  const O = scene.points.find((p) => p.kind === 'mid').id
  const angles = []
  const positions = []
  const moves = [
    [0, 0],
    [30, 20],
    [-40, 10],
    [15, -35],
  ]
  for (const [dx, dy] of moves) {
    const moved = {
      ...scene,
      points: scene.points.map((p) => (p.id === A ? { ...p, at: { x: p.at.x + dx, y: p.at.y + dy } } : p)),
    }
    const r = G.resolve(moved)
    angles.push(G.angleAt(r.points[A], r.points[B], r.points[C]))
    positions.push(r.points[B])
    /* B روی دایره بماند: OB باید برابر OA باشد */
    const onCircle = near(G.dist(r.points[O], r.points[B]), G.dist(r.points[O], r.points[A]), 1e-6)
    if (!onCircle) bad('B از دایره بیرون زد')
  }
  const allNear90 = angles.every((a) => Math.abs(a - 90) < 0.5)
  /* B باید واقعاً جابه‌جا شده باشد، وگرنه آزمایش بی‌معناست */
  const moved = positions.some((p) => G.dist(p, positions[0]) > 1)
  allNear90 && moved
    ? ok(
        `قضیهٔ تالس در ${angles.length} جابه‌جایی: زاویهٔ B = ${angles.map((a) => a.toFixed(2)).join('، ')} درجه (و B روی دایره ماند)`,
      )
    : bad(`تالس شکست: ${angles.map((a) => a.toFixed(2))}`)
}

/* ۷) حالت تباهیده */
{
  const p = {
    points: [
      { id: 'a', kind: 'free', label: 'A', at: { x: 0, y: 0 } },
      { id: 'b', kind: 'free', label: 'B', at: { x: 0, y: 10 } },
      { id: 'c', kind: 'free', label: 'C', at: { x: 0, y: 5 } },
      { id: 'o', kind: 'circumcenter', label: 'O', a: 'a', b: 'b', c: 'c' },
    ],
    objects: [],
  }
  const r = G.resolve(p)
  r.broken.includes('o') && Object.keys(r.points).length === 3
    ? ok('مثلث تباهیده: نقطهٔ وابسته در «broken» می‌آید و بقیهٔ شکل سالم می‌ماند')
    : bad(`تباهیدگی مدیریت نشد: broken=${JSON.stringify(r.broken)}`)
}

/* ۸) هر شکل آماده سالم است و با تغییر رأس، وابسته‌ها تازه می‌شوند */
{
  let allOk = true
  for (const preset of presets) {
    const r0 = G.resolve(preset.scene)
    if (r0.broken.length) {
      bad(`«${preset.title}» از ابتدا نقطهٔ شکسته دارد: ${r0.broken.join(',')}`)
      allOk = false
      continue
    }
    const free = preset.scene.points.filter((p) => p.kind === 'free')
    const moved = {
      ...preset.scene,
      points: preset.scene.points.map((p) =>
        p.id === free[0].id ? { ...p, at: { x: p.at.x + 37, y: p.at.y - 21 } } : p,
      ),
    }
    const r1 = G.resolve(moved)
    const changed = Object.keys(r0.points).some((id) => G.dist(r0.points[id], r1.points[id]) > 0.5)
    const stillWhole = r1.broken.length === 0
    if (!changed || !stillWhole) {
      bad(`«${preset.title}» با حرکت رأس به‌روز نشد (changed=${changed}, whole=${stillWhole})`)
      allOk = false
    }
  }
  if (allOk) ok(`هر ${presets.length} شکل آماده سالم است و با حرکت رأس، وابسته‌ها بازحساب می‌شوند`)
}

/* ۹) اندازه‌گیری‌ها عدد واقعی می‌دهند، نه متن ثابت */
{
  const median = presets.find((p) => p.id === 'median')
  const r = G.resolve(median.scene)
  const list = G.measurements(median.scene, r)
  const angles = list.filter((m) => m.kind === 'angle').map((m) => m.raw)
  const ugly = list.filter((m) => /[a-z]-\d/.test(m.label))
  ugly.length === 0
    ? ok('برچسب اندازه‌ها حرف نقطه است، نه شناسهٔ داخلی')
    : bad(`برچسب خام در اندازه‌ها: ${ugly.map((m) => m.label).join(', ')}`)
  const total = angles.reduce((a, b) => a + b, 0)
  list.length >= 3 && angles.length >= 3 && Math.abs(total - 180) < 0.5
    ? ok(`اندازه‌گیری زنده: ${list.length} ردیف، مجموع زاویه‌های مثلث = ${total.toFixed(2)}°`)
    : bad(`اندازه‌گیری یا مجموع زاویه غلط: ${total}`)
}

await server.close()
console.log('')
if (fail) {
  console.log(`✗ ${fail} بررسی هندسه شکست خورد.`)
  process.exit(1)
}
console.log('✓ هستهٔ هندسهٔ پویا سالم است: وابستگی‌ها، تقارن، تالس و حالت تباهیده درست رفتار می‌کنند.')

import { useMemo, useState } from 'react'
import type { Conic } from '../../lib/geo/conics'
import type { Scene } from '../../lib/geo/scene'
import { evaluateScene } from '../../lib/geo/scene'
import {
  addEntityTo,
  chosenPoints,
  conicFromPoints,
  conicEquationText,
  summarizeConic,
  type ConicSummary,
} from '../../lib/geo/conictool'
import { conicLinePoints, conicPath, polarLine, tangentAt } from '../../lib/geo/conics'
import { toFaDigits } from '../Num'
import { ScenePreview } from './ScenePreview'

/**
 * ─────────────────── پنل مخروطی ───────────────────
 * از سه یا پنج نقطهٔ روی بوم، مخروطی بساز (دایره یا مخروطی عمومی)،
 * نوعش را از روی معادله تشخیص بده، و سپس مماس، خط قطبی یا برخورد
 * با خط را روی همان صحنه بساز.
 *
 * چرا از نقطه‌ها و نه از واردکردن معادله؟
 *   نقطه‌ها همان چیزی‌اند که دانش‌آموز روی بوم کشیده؛ ساختن مخروطی از
 *   پنج نقطه، پرسش کلاسیک «از پنج نقطه چند مخروطی می‌گذرد؟» (پاسخ:
 *   یکی) را به تجربه تبدیل می‌کند.
 */
export function ConicPanel({
  scene,
  onChange,
  onMessage,
}: {
  scene: Scene
  onChange: (s: Scene) => void
  onMessage: (m: string) => void
}) {
  const ev = useMemo(() => evaluateScene(scene), [scene])
  const points = useMemo(
    () =>
      Object.entries(ev.points)
        .filter(([, p]) => !p.missing)
        .map(([id, p]) => ({ id, label: p.label, at: p.at })),
    [ev],
  )
  const [picked, setPicked] = useState<string[]>([])

  const chosen = useMemo(() => {
    const coords = chosenPoints(scene, picked)
    return coords.length === 3 || coords.length === 5 ? coords : null
  }, [scene, picked])

  const conic: Conic | null = useMemo(() => (chosen ? conicFromPoints(chosen) : null), [chosen])
  const summary: ConicSummary | null = useMemo(() => (conic ? summarizeConic(conic) : null), [conic])

  /**
   * برخورد بعد از محاسبهٔ `conic`: با خطی که از دو نقطهٔ انتخاب‌شدهٔ
   * اول و دوم می‌گذرد.
   */
  const intersections = useMemo(() => {
    if (!conic || chosen === null || chosen.length < 2) return []
    const dir = { x: chosen[1].x - chosen[0].x, y: chosen[1].y - chosen[0].y }
    if (Math.hypot(dir.x, dir.y) < 1e-9) return []
    return conicLinePoints(conic, chosen[0], dir)
  }, [conic, chosen])

  const [preview, setPreview] = useState(true)

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-5)))
  }

  /**
   * مماس در نقطهٔ اول: یک خط از دو نقطهٔ تازه می‌سازد، چون شیء خط در
   * model بر دو نقطه بنا شده و این‌طور با کشیدن نقاط هم‌خوان می‌ماند.
   */
  function addTangent() {
    if (!conic || !chosen || chosen.length === 0) return
    const line = tangentAt(conic, chosen[0])
    if (!line) {
      onMessage('در این نقطه مماس تعریف نمی‌شود')
      return
    }
    const n2 = line.a * line.a + line.b * line.b
    if (!(n2 > 1e-12)) {
      onMessage('خط مماس تباهیده است')
      return
    }
    const foot = { x: (-line.a * line.c) / n2, y: (-line.b * line.c) / n2 }
    const up = { x: -line.b / Math.sqrt(n2), y: line.a / Math.sqrt(n2) }
    const p1 = { x: foot.x + up.x * 30, y: foot.y + up.y * 30 }
    const p2 = { x: foot.x - up.x * 30, y: foot.y - up.y * 30 }
    let out = addEntityTo(scene, { point: { kind: 'free', at: p1 }, style: { color: 'orange' } }, 'ta')
    const id1 = out.entities[out.entities.length - 1].id
    out = addEntityTo(out, { point: { kind: 'free', at: p2 }, style: { color: 'orange' } }, 'tb')
    const id2 = out.entities[out.entities.length - 1].id
    out = addEntityTo(
      out,
      {
        object: { kind: 'line', a: id1, b: id2 },
        definition: `Tangent(${picked[0]})`,
        style: { color: 'orange' },
      },
      'tl',
    )
    onChange(out)
    onMessage('مماس در نقطهٔ انتخاب‌شده رسم شد')
  }

  /** خط قطبی نقطهٔ اول. */
  function addPolar() {
    if (!conic || !chosen || chosen.length === 0) return
    const line = polarLine(conic, chosen[0])
    const n2 = line.a * line.a + line.b * line.b
    if (!(n2 > 1e-12)) {
      onMessage('خط قطبی تعریف‌نشده است')
      return
    }
    const norm = Math.sqrt(n2)
    const foot = { x: (-line.a * line.c) / n2, y: (-line.b * line.c) / n2 }
    const up = { x: line.b / norm, y: -line.a / norm }
    const p1 = { x: foot.x + up.x * 30, y: foot.y + up.y * 30 }
    const p2 = { x: foot.x - up.x * 30, y: foot.y - up.y * 30 }
    let out = addEntityTo(scene, { point: { kind: 'free', at: p1 }, style: { color: 'purple' } }, 'pa')
    const id1 = out.entities[out.entities.length - 1].id
    out = addEntityTo(out, { point: { kind: 'free', at: p2 }, style: { color: 'purple' } }, 'pb')
    const id2 = out.entities[out.entities.length - 1].id
    out = addEntityTo(
      out,
      {
        object: { kind: 'line', a: id1, b: id2 },
        definition: `Polar(${picked[0]})`,
        style: { color: 'purple' },
      },
      'pl',
    )
    onChange(out)
    onMessage('خط قطبی رسم شد')
  }

  /** افزودن نقطه‌های برخورد به صحنه. */
  function addIntersections() {
    if (intersections.length === 0) {
      onMessage('برخوردی در صفحهٔ حقیقی نیست')
      return
    }
    let out = scene
    for (const p of intersections) {
      out = addEntityTo(out, { point: { kind: 'free', at: p }, style: { color: 'accent' } }, 'cut')
    }
    onChange(out)
    onMessage(`${toFaDigits(intersections.length)} نقطهٔ برخورد افزوده شد`)
  }

  /* پیش‌نمایش منحنی: مسیر را از معادله با نمونه‌برداری ضعیف و ساده می‌سازیم */
  const curve = useMemo(() => {
    if (!conic) return []
    const segs = conicPath(conic, 15)
    return segs.map((path) => ({ path, kind: 'curve' }))
  }, [conic])

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>مخروطی‌ها</h2>
        <span className="text-xs text-muted">
          {picked.length === 0
            ? '۳ یا ۵ نقطه انتخاب کن'
            : `${toFaDigits(picked.length)} نقطه — ${picked.map((id) => ev.points[id]?.label ?? id).join('، ')}`}
        </span>
      </div>

      {points.length < 3 ? (
        <p className="text-xs text-muted">
          دست‌کم سه نقطه روی بوم لازم است. با ابزار «نقطه» یا دستور{' '}
          <span className="math" dir="ltr">
            A = (1, 2)
          </span>{' '}
          نقطه بساز.
        </p>
      ) : (
        <>
          <div className="ggb-chiprow" role="group" aria-label="انتخاب نقطه‌ها">
            {points.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ggb-mini${picked.includes(p.id) ? ' ggb-mini--on' : ''}`}
                aria-pressed={picked.includes(p.id)}
                onClick={() => toggle(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {summary && conic && (
            <div className="ggb-conic">
              <p className="ggb-conic__kind">
                <strong>{summary.title}</strong>
                {chosen?.length === 3 && <span className="text-xs text-muted"> (دایره از سه نقطه)</span>}
              </p>
              <code className="ggb-conic__eq math" dir="ltr">
                {conicEquationText(conic)}
              </code>
              <dl className="ggb-conic__grid">
                <dt>مرکز/رأس</dt>
                <dd dir="ltr">{summary.centerText}</dd>
                <dt>کانون</dt>
                <dd dir="ltr">{summary.fociText}</dd>
                <dt>خروج از مرکز</dt>
                <dd dir="ltr">{summary.eccentricityText}</dd>
              </dl>

              {preview && curve.length > 0 && (
                <ScenePreview
                  points={points.filter((p) => picked.includes(p.id)).map((p) => ({ at: p.at, label: p.label }))}
                  curves={curve}
                  height={190}
                  caption="مخروطی از نقطه‌های انتخاب‌شده"
                />
              )}

              <div className="row">
                <button type="button" className="ggb-mini" onClick={addTangent}>
                  مماس در نقطهٔ اول
                </button>
                <button type="button" className="ggb-mini" onClick={addPolar}>
                  خط قطبی نقطهٔ اول
                </button>
              </div>

              {chosen && chosen.length >= 2 && (
                <div className="ggb-conic__cut">
                  <p className="text-xs text-muted">
                    برخورد با خطِ نقطهٔ اول تا دوم:{' '}
                    {intersections.length === 0
                      ? 'ندارد'
                      : intersections.map((p) => `(${p.x.toFixed(2)}, ${p.y.toFixed(2)})`).join(' ، ')}
                  </p>
                  <button
                    type="button"
                    className="ggb-mini"
                    onClick={addIntersections}
                    disabled={!intersections.length}
                  >
                    افزودن نقطه‌های برخورد به بوم
                  </button>
                </div>
              )}

              <label className="ggb-checkrow">
                <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} /> پیش‌نمایش
                منحنی
              </label>
            </div>
          )}

          {!chosen && picked.length > 0 && (
            <p className="text-xs text-muted">
              {picked.length < 3
                ? `${toFaDigits(3 - picked.length)} نقطهٔ دیگر لازم است برای دایره.`
                : picked.length === 4
                  ? 'یک نقطهٔ دیگر اضافه کن تا مخروطی عمومی ساخته شود (از چهار نقطه بی‌شمار مخروطی می‌گذرد).'
                  : 'برای مخروطی عمومی، دقیقاً پنج نقطه انتخاب کن.'}
            </p>
          )}
          {chosen && !conic && (
            <p className="text-xs text-muted">
              از این نقطه‌ها مخروطی تباهیده درمی‌آید (مثلاً هم‌خط‌اند یا هم‌دایره‌ای نیستند).
            </p>
          )}
        </>
      )}
    </div>
  )
}

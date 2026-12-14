import { useMemo, useState } from 'react'
import type { Scene } from '../../lib/geo/scene'
import {
  OP_HINTS,
  OP_TITLES,
  affineOf,
  applyMatrixToScene,
  clearOps,
  imageScene,
  isEmpty,
  labState,
  matrixOf,
  matrixRows,
  popOp,
  pushOp,
  repeatCount,
  reportOf,
  toggleInvert,
  type LabOp,
  type LabOpKind,
  type LabState,
} from '../../lib/geo/transformlab'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل تبدیل‌ها ───────────────────
 * کارتابل تبدیل: یک کارت انتخاب می‌کنی، پارامترها را تنظیم می‌کنی،
 * «اعمال» می‌زنی و شکل روی بوم جابه‌جا می‌شود. ماتریس تبدیل زنده
 * نشان داده می‌شود و خواص پایا (طول، زاویه، مساحت) روشن می‌شوند.
 *
 * دو حالت دارد:
 *   • «جابه‌جایی»: خود شکل حرکت می‌کند (نقطه‌های آزاد جابه‌جا می‌شوند)
 *   • «تصویر»: یک کلون با برچسب‌های ′ اضافه می‌شود — مثل کتاب درسی
 */
export function TransformPanel({
  scene,
  onChange,
  onMessage,
}: {
  scene: Scene
  onChange: (s: Scene) => void
  onMessage: (m: string) => void
}) {
  const [kind, setKind] = useState<LabOpKind>('rotate')
  const [degrees, setDegrees] = useState(90)
  const [factor, setFactor] = useState(2)
  const [factorY, setFactorY] = useState(0.5)
  const [glide, setGlide] = useState(1)
  const [center, setCenter] = useState({ x: 0, y: 0 })
  const [lineTo, setLineTo] = useState({ x: 1, y: 0 })
  const [clone, setClone] = useState(false)
  const [state, setState] = useState<LabState>(() => labState(scene))

  const op: LabOp = useMemo(
    () => ({
      kind,
      from: center,
      to: lineTo,
      degrees,
      factor,
      factorY,
      glide,
    }),
    [kind, center, lineTo, degrees, factor, factorY, glide],
  )

  const report = useMemo(() => reportOf(state), [state])
  const m = useMemo(() => matrixOf(state), [state])
  const ready = Boolean(affineOf(op))

  function apply() {
    if (!ready) {
      onMessage('پارامترهای این تبدیل کامل نیست (مثلاً دو سر خط یکی شده‌اند)')
      return
    }
    const next: LabState = pushOp(state, op)
    const mat = matrixOf(next)
    if (!mat) return
    setState(next)
    if (clone) {
      const img = imageScene(scene, mat)
      if (img.entities.length === 0) {
        onMessage('شکل پایه‌ای روی بوم نیست که تصویر داشته باشد')
        return
      }
      onChange({ ...scene, entities: [...scene.entities, ...img.entities] })
      onMessage(`تصویر ${OP_TITLES[kind]} اضافه شد`)
    } else {
      onChange(applyMatrixToScene(scene, mat))
      onMessage(`${OP_TITLES[kind]} اعمال شد`)
    }
  }

  function stepBack() {
    const next = popOp(state)
    setState(next)
    onMessage('آخرین تبدیل از صف برداشته شد (شکل را دستی واگرد کن)')
  }

  const ord = repeatCount(state)

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>کارتابل تبدیل‌ها</h2>
        <span className="text-xs text-muted">{toFaDigits(state.stack.length)} در صف</span>
      </div>

      <div className="ggb-chiprow" role="group" aria-label="نوع تبدیل">
        {(Object.keys(OP_TITLES) as LabOpKind[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`ggb-mini${kind === k ? ' ggb-mini--on' : ''}`}
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            title={OP_HINTS[k]}
          >
            {OP_TITLES[k]}
          </button>
        ))}
      </div>
      <p className="ggb-op__hint">{OP_HINTS[kind]}</p>

      {/* پارامترها بسته به نوع */}
      <div className="ggb-op__fields">
        {(kind === 'rotate' || kind === 'pointReflect' || kind === 'homothety' || kind === 'scale') && (
          <VecField label="مرکز" value={center} onChange={setCenter} />
        )}
        {(kind === 'reflect' || kind === 'glide') && (
          <>
            <VecField label="نقطهٔ اول خط" value={center} onChange={setCenter} />
            <VecField label="نقطهٔ دوم خط" value={lineTo} onChange={setLineTo} />
          </>
        )}
        {kind === 'translate' && (
          <>
            <VecField label="بردار انتقال" value={center} onChange={setCenter} />
          </>
        )}
        {kind === 'rotate' && (
          <label className="ggb-op__range">
            <span>
              زاویه: <strong className="math">{toFaDigits(degrees)}°</strong>
            </span>
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={degrees}
              onChange={(e) => setDegrees(Number(e.target.value))}
              aria-label="زاویهٔ دوران"
            />
          </label>
        )}
        {(kind === 'homothety' || kind === 'scale') && (
          <label className="ggb-op__range">
            <span>
              نسبت: <strong className="math">×{toFaDigits(factor)}</strong>
            </span>
            <input
              type="range"
              min={-3}
              max={3}
              step={0.25}
              value={factor}
              onChange={(e) => setFactor(Number(e.target.value))}
              aria-label="نسبت مقیاس"
            />
          </label>
        )}
        {kind === 'scale' && (
          <label className="ggb-op__range">
            <span>
              نسبت محور دوم: <strong className="math">×{toFaDigits(factorY)}</strong>
            </span>
            <input
              type="range"
              min={-3}
              max={3}
              step={0.25}
              value={factorY}
              onChange={(e) => setFactorY(Number(e.target.value))}
              aria-label="نسبت محور دوم"
            />
          </label>
        )}
        {kind === 'glide' && (
          <label className="ggb-op__range">
            <span>
              لغزش: <strong className="math">{toFaDigits(glide)}</strong>
            </span>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.25}
              value={glide}
              onChange={(e) => setGlide(Number(e.target.value))}
              aria-label="اندازهٔ لغزش"
            />
          </label>
        )}
      </div>

      <label className="ggb-check">
        <input type="checkbox" checked={clone} onChange={(e) => setClone(e.target.checked)} />
        تصویر بگیر (کلون با برچسب ′)
      </label>

      <div className="ggb-chiprow">
        <button type="button" className="ggb-run" onClick={apply} disabled={!ready}>
          اعمال
        </button>
        <button
          type="button"
          className="ggb-mini"
          onClick={() => {
            if (m) onChange(applyMatrixToScene(scene, m))
          }}
          disabled={isEmpty(state)}
          title="همهٔ تبدیل‌های صف، یک‌جا"
        >
          اعمال کل صف
        </button>
        <button type="button" className="ggb-mini" onClick={stepBack} disabled={isEmpty(state)}>
          برداشتن آخرین
        </button>
        <button
          type="button"
          className="ggb-mini"
          onClick={() => {
            setState(clearOps(state))
          }}
          disabled={isEmpty(state)}
        >
          پاک‌کردن صف
        </button>
      </div>

      {report && !isEmpty(state) && (
        <div className="ggb-op__report">
          <p className="ggb-op__title">
            {report.title}
            {report.mirror && <span className="ggb-op__tag">آینه</span>}
            {state.inverted && <span className="ggb-op__tag">وارون</span>}
          </p>

          {report.matrix && (
            <table className="ggb-matrix">
              <tbody>
                {matrixRows(report.matrix).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="math">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <ul className="ggb-op__props">
            <li className={report.lengthKept ? 'is-ok' : ''}>
              <span>{report.lengthKept ? '✓' : '✗'}</span> طول‌ها می‌مانند
            </li>
            <li className={report.angleKept ? 'is-ok' : ''}>
              <span>{report.angleKept ? '✓' : '✗'}</span> زاویه‌ها می‌مانند
            </li>
            <li className={report.areaKept ? 'is-ok' : ''}>
              <span>{report.areaKept ? '✓' : '✗'}</span> مساحت می‌ماند
            </li>
            <li>
              <span>◇</span> ضریب مقیاس:{' '}
              <span className="math">{toFaDigits(Math.round(report.scale * 100) / 100)}</span>
            </li>
            <li>
              <span>◇</span> دترمینان: <span className="math">{toFaDigits(Math.round(report.det * 100) / 100)}</span>
            </li>
            {report.fixed && (
              <li>
                <span>◇</span> نقطهٔ ثابت:{' '}
                <span className="math">
                  ({toFaDigits(Math.round(report.fixed.x * 100) / 100)}،{' '}
                  {toFaDigits(Math.round(report.fixed.y * 100) / 100)})
                </span>
              </li>
            )}
            {ord > 1 && (
              <li>
                <span>◇</span> اگر {toFaDigits(ord)} بار تکرار شود، شکل به جای اولش برمی‌گردد
              </li>
            )}
          </ul>

          <div className="ggb-chiprow">
            <button type="button" className="ggb-mini" onClick={() => setState(toggleInvert(state))}>
              {state.inverted ? 'نمایش تبدیل اصلی' : 'وارون کل صف'}
            </button>
          </div>
        </div>
      )}

      <details className="ggb-details">
        <summary>این کارتابل چه می‌کند؟</summary>
        <p className="text-xs text-muted">
          هر تبدیل را می‌توانی جدا اعمال کنی یا چند تا را در صف بگذاری و ترکیبشان را ببینی. ماتریس زیر هر بار به‌روز
          می‌شود؛ اگر «تصویر بگیر» را بزنی، شکل اصلی سر جایش می‌ماند و نسخهٔ تصویر با برچسب ′ اضافه می‌شود — همان کاری که
          در کتاب با A′، B′، C′ می‌کنند.
        </p>
      </details>
    </div>
  )
}

/** ورودی دو عددی برای یک نقطه یا بردار. */
function VecField({
  label,
  value,
  onChange,
}: {
  label: string
  value: { x: number; y: number }
  onChange: (v: { x: number; y: number }) => void
}) {
  return (
    <div className="ggb-vec">
      <span className="ggb-vec__label">{label}</span>
      <input
        className="ggb-cell"
        dir="ltr"
        type="number"
        step={0.5}
        value={value.x}
        aria-label={`${label} — مؤلفهٔ افقی`}
        onChange={(e) => onChange({ ...value, x: Number(e.target.value) })}
      />
      <input
        className="ggb-cell"
        dir="ltr"
        type="number"
        step={0.5}
        value={value.y}
        aria-label={`${label} — مؤلفهٔ عمودی`}
        onChange={(e) => onChange({ ...value, y: Number(e.target.value) })}
      />
    </div>
  )
}

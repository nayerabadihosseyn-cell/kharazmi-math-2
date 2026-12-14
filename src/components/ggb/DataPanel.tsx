import { useMemo, useState } from 'react'
import {
  addRow,
  clearTable,
  completePairs,
  emptyTable,
  fitEquation,
  fitReport,
  linearFit,
  parseTableText,
  removeRow,
  rowCount,
  setCell,
  strengthOf,
  summarize,
  tableToText,
  type Table,
} from '../../lib/geo/data'
import { fmtNum } from '../../lib/geo/measure'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل جدول داده ───────────────────
 * جدول دوستونی، نمودار پراکندگی، خط بهترین برازش و سنجه‌های آماری.
 *
 * برای کلاس نهم، «داده» یعنی همین: چند جفت عدد، یک نمودار، و پرسش
 * «رابطه چیست؟». پنل عمداً ساده است و همه‌چیز را همان‌جا نشان می‌دهد.
 */
export function DataPanel() {
  const [table, setTable] = useState<Table>(() =>
    // نمونهٔ آماده: رابطهٔ تقریباً خطی با کمی پراکندگی
    ({
      columns: [
        { name: 'x', values: [1, 2, 3, 4, 5, 6] },
        { name: 'y', values: [2.1, 3.9, 6.2, 8.1, 9.8, 12.2] },
      ],
    }),
  )
  const [paste, setPaste] = useState('')

  const pairs = useMemo(() => completePairs(table), [table])
  const fit = useMemo(() => linearFit(pairs), [pairs])
  const sx = useMemo(() => summarize(table.columns[0]?.values ?? []), [table])
  const sy = useMemo(() => summarize(table.columns[1]?.values ?? []), [table])

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>جدول داده</h2>
        <span className="text-xs text-muted">{toFaDigits(rowCount(table))} سطر</span>
      </div>

      <div className="ggb-table-wrap">
        <table className="ggb-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">x</th>
              <th scope="col">y</th>
              <th scope="col" aria-label="حذف" />
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount(table) }, (_, r) => (
              <tr key={r}>
                <td>{toFaDigits(r + 1)}</td>
                {[0, 1].map((c) => (
                  <td key={c}>
                    <input
                      className="ggb-cell"
                      dir="ltr"
                      inputMode="decimal"
                      value={Number.isFinite(table.columns[c]?.values[r]) ? table.columns[c].values[r] : ''}
                      aria-label={`ستون ${c === 0 ? 'x' : 'y'} سطر ${r + 1}`}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setTable((t) => setCell(t, r, c, e.target.value === '' ? NaN : val))
                      }}
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    className="ggb-mini"
                    aria-label={`حذف سطر ${r + 1}`}
                    onClick={() => setTable((t) => removeRow(t, r))}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ggb-chiprow">
        <button type="button" className="ggb-mini" onClick={() => setTable((t) => addRow(t, [rowCount(t) + 1, NaN]))}>
          + سطر
        </button>
        <button type="button" className="ggb-mini" onClick={() => setTable(clearTable(table))}>
          پاک‌کردن
        </button>
        <button type="button" className="ggb-mini" onClick={() => setTable(emptyTable())}>
          جدول تازه
        </button>
      </div>

      <ScatterChart pairs={pairs} fit={fit} />

      {fit ? (
        <>
          <p className="ggb-fit__eq math">{fitEquation(fit)}</p>
          <p className="ggb-fit__strength">
            {strengthOf(fit.r)} <span className="text-muted">(r = {fmtNum(fit.r, 3)})</span>
          </p>
          <dl className="ggb-rel__table">
            {fitReport(fit).map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd className="math">{r.value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-xs text-muted">برای برازش، دست‌کم دو سطر کامل لازم است.</p>
      )}

      <details className="ggb-details">
        <summary>خلاصهٔ آماری ستون‌ها</summary>
        <table className="ggb-table ggb-table--stats">
          <thead>
            <tr>
              <th scope="col">ستون</th>
              <th scope="col">میانگین</th>
              <th scope="col">میانه</th>
              <th scope="col">کمینه</th>
              <th scope="col">بیشینه</th>
              <th scope="col">انحراف</th>
            </tr>
          </thead>
          <tbody>
            {[
              { name: 'x', s: sx },
              { name: 'y', s: sy },
            ].map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="math">{fmtNum(row.s.mean, 2)}</td>
                <td className="math">{fmtNum(row.s.median, 2)}</td>
                <td className="math">{fmtNum(row.s.min, 2)}</td>
                <td className="math">{fmtNum(row.s.max, 2)}</td>
                <td className="math">{fmtNum(row.s.sd, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <details className="ggb-details">
        <summary>چسباندن داده</summary>
        <p className="text-xs text-muted">هر سطر دو عدد، جدا با فاصله یا ویرگول. اعداد فارسی هم پذیرفته می‌شود.</p>
        <textarea
          className="ggb-paste"
          dir="ltr"
          rows={4}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder={'1 2.1\n2 3.9'}
          aria-label="متن داده"
        />
        <div className="ggb-chiprow">
          <button
            type="button"
            className="ggb-mini"
            onClick={() => {
              const parsed = parseTableText(paste)
              if (parsed) setTable(parsed)
            }}
          >
            بخوان
          </button>
          <button
            type="button"
            className="ggb-mini"
            onClick={() => {
              void navigator.clipboard?.writeText(tableToText(table))
            }}
          >
            کپی جدول
          </button>
        </div>
      </details>
    </div>
  )
}

/* ───────────────────── نمودار ───────────────────── */

/**
 * نمودار پراکندگی با خط برازش.
 *
 * مقیاس به‌صورت خودکار از داده گرفته می‌شود و نقطه‌های صفر و منفی هم
 * درست جا می‌افتند. خط برازش با همان معادله‌ای کشیده می‌شود که در متن
 * نشان داده می‌شود، تا هیچ‌وقت با هم نخوانند.
 */
function ScatterChart({ pairs, fit }: { pairs: [number, number][]; fit: ReturnType<typeof linearFit> }) {
  const W = 420
  const H = 240
  const pad = 26
  if (pairs.length === 0) return null

  const xs = pairs.map((p) => p[0])
  const ys = pairs.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = Math.max(1e-6, maxX - minX)
  const spanY = Math.max(1e-6, maxY - minY)
  const sx = (x: number) => pad + ((x - minX) / spanX) * (W - 2 * pad)
  const sy = (y: number) => H - pad - ((y - minY) / spanY) * (H - 2 * pad)

  const lineStart = fit ? { x: sx(minX), y: sy(fit.predict(minX)) } : null
  const lineEnd = fit ? { x: sx(maxX), y: sy(fit.predict(maxX)) } : null

  return (
    <figure className="ggb-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="نمودار پراکندگی داده‌ها با خط برازش">
        <rect x={0} y={0} width={W} height={H} className="ggb-chart__bg" />
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={pad}
            y1={pad + t * (H - 2 * pad)}
            x2={W - pad}
            y2={pad + t * (H - 2 * pad)}
            className="ggb-chart__grid"
          />
        ))}
        {lineStart && lineEnd && (
          <line x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} className="ggb-chart__fit" />
        )}
        {pairs.map(([x, y], i) => (
          <circle key={i} cx={sx(x)} cy={sy(y)} r={3.6} className="ggb-chart__dot" />
        ))}
        <text x={W - pad} y={H - 8} className="ggb-chart__axis" textAnchor="end">
          x
        </text>
        <text x={8} y={pad} className="ggb-chart__axis">
          y
        </text>
      </svg>
      <figcaption className="ggb-preview__cap">
        {toFaDigits(pairs.length)} نقطه · بازهٔ x از {fmtNum(minX)} تا {fmtNum(maxX)}
      </figcaption>
    </figure>
  )
}

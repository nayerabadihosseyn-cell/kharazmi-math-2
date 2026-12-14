import type { Vec } from '../../lib/geo/vec'
import type { Scene } from '../../lib/geo/scene'
import { dist } from '../../lib/geo/vec'
import { findingSummary, inspectPoints, type Finding } from '../../lib/geo/inspect'
import { describeTriangle, fmtNum } from '../../lib/geo/measure'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل روابط ───────────────────
 * نقطه‌هایی که روی بوم انتخاب شده‌اند را می‌گیرد و همهٔ رابطه‌های
 * شناخته‌شده (تالس، فیثاغورس، هم‌خطی، هم‌دایره‌ای، خط اویلر…) را
 * روی آن‌ها می‌آزماید.
 *
 * چرا «همه» و نه فقط آن‌هایی که کاربر پرسیده؟
 *   دانش‌آموز نمی‌داند چه چیزی را باید بپرسد. اگر رابطه‌ها خودشان
 *   ظاهر شوند و با کشیدن شکل زنده به‌روز شوند، رابطه «کشف» می‌شود،
 *   نه حفظ.
 */
export function RelationsPanel({ points, labels, onClear }: { points: Vec[]; labels: string[]; onClear: () => void }) {
  if (points.length < 2) {
    return (
      <div className="ggb-panel">
        <div className="ggb-panel__head">
          <h2>روابط</h2>
        </div>
        <p className="text-xs text-muted">
          دو یا چند نقطه را انتخاب کن (با کلیک، در ابزار جابه‌جایی) تا رابطه‌هایشان سنجیده شود.
        </p>
      </div>
    )
  }

  const findings = inspectPoints(points, labels)
  const holding = findings.filter((f) => f.holds)
  const triangle = points.length >= 3 ? describeTriangle(points[0], points[1], points[2]) : null

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>روابط</h2>
        <button type="button" className="ggb-mini" onClick={onClear}>
          پاک‌کردن انتخاب
        </button>
      </div>

      <p className="ggb-rel__selected math">
        {labels.slice(0, points.length).join('، ')}
        {points.length > 1 && <span className="text-muted"> — {toFaDigits(points.length)} نقطه</span>}
      </p>

      {triangle && (
        <p className="ggb-rel__kind">
          مثلث {labels[0] ?? 'A'}
          {labels[1] ?? 'B'}
          {labels[2] ?? 'C'}: <strong>{triangle}</strong>
        </p>
      )}

      {holding.length === 0 ? (
        <p className="text-xs text-muted">
          با این نقطه‌ها رابطهٔ شناخته‌شده‌ای برقرار نیست. نقطه‌ها را جابه‌جا کن یا نقطهٔ تازه اضافه کن — گزارش زنده است.
        </p>
      ) : (
        <>
          <p className="ggb-rel__summary">{findingSummary(holding)}</p>
          <ul className="ggb-rel__list">
            {holding.map((f) => (
              <FindingRow key={f.id + f.title} f={f} />
            ))}
          </ul>
        </>
      )}

      {points.length >= 3 && (
        <dl className="ggb-rel__table">
          {pairwise(points, labels).map((row) => (
            <div key={row.label}>
              <dt className="math">{row.label}</dt>
              <dd className="math">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function FindingRow({ f }: { f: Finding }) {
  return (
    <li className="ggb-rel__item">
      <span className="ggb-rel__check" aria-hidden="true">
        ✓
      </span>
      <div>
        <p className="ggb-rel__title">{f.title}</p>
        <p className="ggb-rel__detail">{f.detail}</p>
        {f.numbers && (
          <p className="ggb-rel__nums math">{f.numbers.map((n) => `${n.label} = ${n.value}`).join(' · ')}</p>
        )}
      </div>
    </li>
  )
}

/** فاصلهٔ همهٔ جفت‌ها و زاویه‌های مثلث، برای جدول پایین پنل. */
function pairwise(points: Vec[], labels: string[]): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = []
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      rows.push({
        label: `${labels[i] ?? i}‏${labels[j] ?? j}`,
        value: fmtNum(dist(points[i], points[j])),
      })
    }
  }
  return rows
}

/** خلاصهٔ کوتاه برای نوار وضعیت: چند رابطه برقرار است. */
export function relationsBadge(scene: Scene, ids: string[], points: Record<string, { at: Vec }>): string {
  const pts = ids.map((id) => points[id]?.at).filter((p): p is Vec => Boolean(p))
  const labels = ids.map((id) => scene.entities.find((e) => e.id === id)?.label ?? '?')
  const n = inspectPoints(pts, labels).length
  return n === 0 ? '' : `${toFaDigits(n)} رابطه`
}

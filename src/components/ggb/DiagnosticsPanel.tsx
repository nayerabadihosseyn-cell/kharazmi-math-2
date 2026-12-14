import { useMemo, useState } from 'react'
import type { Scene } from '../../lib/geo/scene'
import { evaluateScene } from '../../lib/geo/scene'
import {
  countLevels,
  deepestChain,
  diagnose,
  healthScore,
  kindCounts,
  metricsOf,
  mostConnected,
  readyToPrint,
  reportSummary,
  reportToText,
  type IssueLevel,
} from '../../lib/geo/diagnostics'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل عیب‌یابی شکل ───────────────────
 * شکل روی بوم را می‌کاود و ایرادها را با عدد و راهکار می‌گوید:
 * نقطه‌های نزدیک، چندضلعی خودبُرنده، جزء ساخته‌نشده، حلقهٔ وابستگی،
 * و اسلایدر بی‌استفاده.
 *
 * چرا این پنل مهم است؟
 *   دانش‌آموز معمولاً نمی‌داند شکلش «کجا» خراب است؛ اینجا همان‌جای
 *   خرابی با نام شیء گفته می‌شود و پیشنهاد عملی دارد.
 */
export function DiagnosticsPanel({ scene, onSelect }: { scene: Scene; onSelect?: (id: string) => void }) {
  const ev = useMemo(() => evaluateScene(scene), [scene])
  const report = useMemo(() => diagnose(scene, ev), [scene, ev])
  const levels = useMemo(() => countLevels(report.issues), [report.issues])
  const [filter, setFilter] = useState<IssueLevel | 'all'>('all')
  const [copied, setCopied] = useState(false)

  const chain = useMemo(() => deepestChain(scene), [scene])
  const metrics = useMemo(() => metricsOf(scene, ev), [scene, ev])
  const hub = useMemo(() => mostConnected(scene), [scene])
  const kinds = useMemo(() => kindCounts(scene), [scene])

  const shown = filter === 'all' ? report.issues : report.issues.filter((i) => i.level === filter)
  const health = healthScore(report)

  async function copy() {
    try {
      await navigator.clipboard.writeText(reportToText(report))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>عیب‌یابی شکل</h2>
        <span
          className={`ggb-diag__score${health >= 90 ? ' ggb-diag__score--ok' : health >= 60 ? '' : ' ggb-diag__score--bad'}`}
        >
          سلامت {toFaDigits(health)}٪
        </span>
      </div>

      <p className="text-xs text-muted" aria-live="polite">
        {reportSummary(report)}
        {!readyToPrint(report) && ' — پیش از چاپ، خطاها را رفع کن.'}
      </p>

      <div className="ggb-chiprow" role="group" aria-label="پالایهٔ سطح">
        {(['all', 'error', 'warn', 'info'] as (IssueLevel | 'all')[]).map((lv) => (
          <button
            key={lv}
            type="button"
            className={`ggb-mini${filter === lv ? ' ggb-mini--on' : ''}`}
            aria-pressed={filter === lv}
            onClick={() => setFilter(lv)}
          >
            {lv === 'all'
              ? `همه (${toFaDigits(report.issues.length)})`
              : lv === 'error'
                ? `خطا (${toFaDigits(levels.error)})`
                : lv === 'warn'
                  ? `هشدار (${toFaDigits(levels.warn)})`
                  : `نکته (${toFaDigits(levels.info)})`}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="ggb-diag__ok">{filter === 'all' ? '✓ هیچ ایرادی پیدا نشد.' : 'در این سطح چیزی پیدا نشد.'}</p>
      ) : (
        <ul className="ggb-diag__list">
          {shown.map((it) => (
            <li key={it.id} className={`ggb-diag__item ggb-diag__item--${it.level}`}>
              <div className="ggb-diag__head">
                <span className="ggb-diag__mark" aria-hidden="true">
                  {it.level === 'error' ? '✗' : it.level === 'warn' ? '!' : '•'}
                </span>
                <span className="ggb-diag__title">{it.title}</span>
              </div>
              <p className="ggb-diag__detail">{it.detail}</p>
              {it.fix && <p className="ggb-diag__fix">راهکار: {it.fix}</p>}
              {onSelect && it.entities.length > 0 && (
                <div className="row">
                  {it.entities.slice(0, 3).map((id) => (
                    <button key={id} type="button" className="ggb-mini" onClick={() => onSelect(id)}>
                      انتخاب در بوم
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="ggb-diag__stats">
        <div>
          <span className="ggb-panel__sub">شماره‌ها</span>
          <ul>
            <li>
              <span>شیء‌ها</span>
              <span>{toFaDigits(report.counts.entities)}</span>
            </li>
            <li>
              <span>نقطه‌های وابسته</span>
              <span>
                {toFaDigits(report.counts.dependentPoints)} از {toFaDigits(report.counts.points)}
              </span>
            </li>
            <li>
              <span>عمق زنجیرهٔ وابستگی</span>
              <span>{toFaDigits(report.depth)}</span>
            </li>
            <li>
              <span>پرارجاع‌ترین شیء</span>
              <span>
                {hub.label} ({toFaDigits(hub.count)})
              </span>
            </li>
          </ul>
        </div>
      </div>

      {chain.chain.length > 2 && (
        <p className="ggb-diag__chain">
          زنجیرهٔ عمیق:{' '}
          <span className="math" dir="ltr">
            {chain.chain.map((id) => scene.entities.find((e) => e.id === id)?.label ?? id).join(' ← ')}
          </span>
        </p>
      )}

      {metrics.length > 0 && (
        <details className="ggb-details">
          <summary>اندازه‌های خودکار ({toFaDigits(metrics.length)})</summary>
          <ul className="ggb-diag__metrics">
            {metrics.map((m) => (
              <li key={m.id}>
                <strong>{m.label}</strong> — {m.kind}: <span className="math">{m.text}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {kinds.length > 0 && (
        <details className="ggb-details">
          <summary>ترکیب شکل</summary>
          <ul className="ggb-diag__kinds">
            {kinds.map((k) => (
              <li key={k.kind}>
                <span>{k.kind}</span>
                <span className="text-muted">{toFaDigits(k.count)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="row">
        <button type="button" className="ggb-mini" onClick={copy} disabled={report.issues.length === 0}>
          {copied ? 'رونوشت شد' : 'رونوشت گزارش'}
        </button>
      </div>
    </div>
  )
}

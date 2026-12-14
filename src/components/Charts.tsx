import { toFa } from '../lib/format'

/** نمودار میله‌ای افقی — بدون کتابخانهٔ بیرونی (SVG ساده) */
export function BarChart({ data, max }: { data: { label: string; value: number; color?: string }[]; max?: number }) {
  const m = max ?? Math.max(100, ...data.map((d) => d.value))
  return (
    <div className="bars" role="img" aria-label="نمودار میله‌ای">
      {data.map((d) => (
        <div key={d.label} className="bar-row">
          <span className="bar-label" title={d.label}>
            {d.label}
          </span>
          <span className="bar-track">
            <i style={{ width: `${(d.value / m) * 100}%`, background: d.color ?? 'var(--brand-500)' }} />
          </span>
          <span className="bar-value">{toFa(Math.round(d.value))}٪</span>
        </div>
      ))}
    </div>
  )
}

/** نمودار خطی ساده برای روند پیشرفت */
export function LineChart({ points, labels, height = 140 }: { points: number[]; labels?: string[]; height?: number }) {
  const w = 640
  const h = height
  const pad = 24
  const max = 100
  const step = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${pad + i * step} ${h - pad - (p / max) * (h - pad * 2)}`)
    .join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="linechart" role="img" aria-label="نمودار روند">
      {[0, 25, 50, 75, 100].map((g) => (
        <line key={g} x1={pad} x2={w - pad} y1={h - pad - (g / max) * (h - pad * 2)} y2={h - pad - (g / max) * (h - pad * 2)} stroke="var(--border)" strokeDasharray="3 4" />
      ))}
      <path d={path} fill="none" stroke="var(--brand-500)" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={pad + i * step} cy={h - pad - (p / max) * (h - pad * 2)} r="3" fill="var(--brand-600)" />
      ))}
      {labels?.map((l, i) =>
        i % 2 === 0 ? (
          <text key={l + i} x={pad + i * step} y={h - 6} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
            {l}
          </text>
        ) : null,
      )}
    </svg>
  )
}

/** حلقهٔ پیشرفت */
export function Ring({ value, size = 116, label }: { value: number; size?: number; label?: string }) {
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label ?? 'پیشرفت'}: ${Math.round(value)} درصد`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-soft)" strokeWidth="10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6366f1" />
            <stop offset="1" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
      <span className="ring-text">{toFa(Math.round(value))}٪</span>
    </div>
  )
}

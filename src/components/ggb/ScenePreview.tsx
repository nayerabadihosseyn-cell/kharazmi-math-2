import type { Vec } from '../../lib/geo/vec'
import { fitView, pathD, screenOf, type Viewport } from '../../lib/geo/draw'

/**
 * ─────────────────── پیش‌نمایش کوچک ───────────────────
 * یک SVG کمینه برای نشان دادن مسیر و نقطه، بدون بوم کامل.
 *
 * چرا جدا؟
 *   پنل ساخت باید یک شکل آماده را نشان دهد، ولی نباید ابزار، زوم و
 *   وضعیت بوم را با خود بکشد. این کامپوننت فقط یک تصویر است.
 */

export function ScenePreview({
  points = [],
  curves = [],
  height = 200,
  caption,
}: {
  points?: { at: Vec; label?: string }[]
  curves?: { path: Vec[]; kind: string }[]
  height?: number
  caption?: string
}) {
  const W = 420
  const h = height
  /* کادر از همهٔ نقطه‌ها و مسیرها */
  const all: Vec[] = [...points.map((p) => p.at), ...curves.flatMap((c) => c.path)]
  const vp: Viewport = all.length
    ? (() => {
        const fit = fitView(all, { w: W, h, scale: 1, ox: 0, oy: 0 }, 0.14)
        return { w: W, h, scale: fit.scale, ox: fit.ox, oy: fit.oy }
      })()
    : { w: W, h, scale: 30, ox: 0, oy: 0 }

  return (
    <figure className="ggb-preview">
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={caption ?? 'پیش‌نمایش ساخت'} className="ggb-preview__svg">
        {/* شبکهٔ سبک */}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={(W / 8) * i} y1={0} x2={(W / 8) * i} y2={h} className="ggb-preview__grid" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={(h / 6) * i} x2={W} y2={(h / 6) * i} className="ggb-preview__grid" />
        ))}

        {curves.map((c, i) => {
          const pts = c.path.map((p) => screenOf(vp, p))
          if (pts.length < 2) return null
          return (
            <path
              key={i}
              d={pathD(pts, c.kind === 'circle')}
              fill={c.kind === 'circle' ? 'none' : 'none'}
              className={c.kind === 'circle' ? 'ggb-preview__aux' : 'ggb-preview__line'}
            />
          )
        })}

        {points.map((p, i) => {
          const s = screenOf(vp, p.at)
          return (
            <g key={i}>
              <circle cx={s.x} cy={s.y} r={3.4} className="ggb-preview__dot" />
              {p.label && (
                <text x={s.x + 6} y={s.y - 5} className="ggb-preview__label">
                  {p.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {caption && <figcaption className="ggb-preview__cap">{caption}</figcaption>}
    </figure>
  )
}

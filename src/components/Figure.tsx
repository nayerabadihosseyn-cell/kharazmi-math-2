import type { Figure, FigureShape, Point } from '../data/types'

/**
 * ───────────────────────── رسم شکل هندسی ─────────────────────────
 * دادهٔ شکل از `src/data` می‌آید (تختهٔ ۳۲۰×۲۲۰) و این‌جا به SVG تبدیل
 * می‌شود. هیچ مختصاتی در JSX نوشته نمی‌شود و همهٔ رنگ‌ها از توکن می‌آیند.
 *
 * چرا SVG و نه عکس؟ چون با بزرگ‌نمایی و حالت تیره سالم می‌ماند، حجم
 * ندارد، آفلاین کار می‌کند و متن برچسب‌ها هم قابل جست‌وجو و ترجمه است.
 * ──────────────────────────────────────────────────────────────────
 */

export const BOARD = { width: 320, height: 220 }

const TONE: Record<string, string> = {
  brand: 'var(--brand-600)',
  muted: 'var(--text-muted)',
  accent: 'var(--accent-500)',
  danger: 'var(--danger-fg)',
}

const stroke = (tone?: string) => TONE[tone ?? 'brand'] ?? TONE.brand

/** یک بردار واحد از a به b. */
function unit(a: Point, b: Point): Point {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  return { x: dx / len, y: dy / len }
}

/** وسط پاره‌خط، برای گذاشتن تیک. */
function mid(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** بردار عمود. */
function perp(v: Point): Point {
  return { x: -v.y, y: v.x }
}

/**
 * نقطه‌ای داخل زاویهٔ (arm1، رأس، arm2) با فاصلهٔ r از رأس.
 * برای گذاشتن کمان و علامت قائمه لازم است.
 */
function insideAngle(at: Point, arm1: Point, arm2: Point, r: number): Point {
  const u = unit(at, arm1)
  const v = unit(at, arm2)
  const sum = { x: u.x + v.x, y: u.y + v.y }
  const len = Math.hypot(sum.x, sum.y)
  // اگر دو ضلع روی یک خط باشند، نیمساز تعریف نمی‌شود؛ از عمودِ ضلع اول استفاده کن.
  if (len < 0.001) {
    const p = perp(u)
    return { x: at.x + p.x * r, y: at.y + p.y * r }
  }
  return { x: at.x + (sum.x / len) * r, y: at.y + (sum.y / len) * r }
}

/** نقطهٔ شروع کمان زاویه: دور از رأس، در جهت arm1. */
function arcPoint(at: Point, arm: Point, r: number): Point {
  const u = unit(at, arm)
  return { x: at.x + u.x * r, y: at.y + u.y * r }
}

function Shape({ shape, i }: { shape: FigureShape; i: number }) {
  switch (shape.kind) {
    case 'segment':
    case 'line': {
      const { from, to } = shape
      return (
        <line
          key={i}
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke={stroke(shape.tone)}
          strokeWidth={shape.kind === 'line' ? 1.2 : 2}
          strokeDasharray={shape.dashed ? '5 4' : undefined}
          strokeLinecap="round"
        />
      )
    }
    case 'circle':
      return (
        <circle
          key={i}
          cx={shape.center.x}
          cy={shape.center.y}
          r={shape.radius}
          fill="none"
          stroke={stroke(shape.tone)}
          strokeWidth={1.8}
          strokeDasharray={shape.dashed ? '5 4' : undefined}
        />
      )
    case 'point':
      return (
        <circle
          key={i}
          cx={shape.at.x}
          cy={shape.at.y}
          r={3}
          fill={shape.hollow ? 'var(--surface)' : stroke(shape.tone)}
          stroke={stroke(shape.tone)}
          strokeWidth={1.5}
        />
      )
    case 'label': {
      const x = shape.at.x + (shape.dx ?? 0)
      const y = shape.at.y + (shape.dy ?? -8)
      return (
        <text
          key={i}
          x={x}
          y={y}
          fontSize={13}
          fontWeight={700}
          fill="var(--text)"
          textAnchor="middle"
          direction="ltr"
          className="figure__label"
        >
          {shape.text}
        </text>
      )
    }
    case 'right-angle': {
      const size = shape.size ?? 11
      const u = unit(shape.at, shape.arm1)
      const v = unit(shape.at, shape.arm2)
      const p1 = { x: shape.at.x + u.x * size, y: shape.at.y + u.y * size }
      const p2 = { x: shape.at.x + v.x * size, y: shape.at.y + v.y * size }
      const p3 = { x: p1.x + v.x * size, y: p1.y + v.y * size }
      return (
        <path
          key={i}
          d={`M ${p1.x} ${p1.y} L ${p3.x} ${p3.y} L ${p2.x} ${p2.y}`}
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth={1.3}
        />
      )
    }
    case 'angle-mark': {
      const r = shape.radius ?? 22
      const count = shape.count ?? 1
      return (
        <g key={i} fill="none" stroke="var(--accent-500)" strokeWidth={1.6}>
          {Array.from({ length: count }, (_, k) => {
            const rr = r + k * 5
            const a = arcPoint(shape.at, shape.from, rr)
            const b = arcPoint(shape.at, shape.to, rr)
            return (
              <path
                key={k}
                d={`M ${a.x} ${a.y} Q ${insideAngle(shape.at, shape.from, shape.to, rr * 1.35).x} ${insideAngle(shape.at, shape.from, shape.to, rr * 1.35).y} ${b.x} ${b.y}`}
              />
            )
          })}
        </g>
      )
    }
    case 'tick': {
      const count = shape.count ?? 1
      const m = mid(shape.from, shape.to)
      const u = unit(shape.from, shape.to)
      const p = perp(u)
      return (
        <g key={i} stroke="var(--accent-500)" strokeWidth={2} strokeLinecap="round">
          {Array.from({ length: count }, (_, k) => {
            const offset = (k - (count - 1) / 2) * 6
            const c = { x: m.x + u.x * offset, y: m.y + u.y * offset }
            return <line key={k} x1={c.x + p.x * 5} y1={c.y + p.y * 5} x2={c.x - p.x * 5} y2={c.y - p.y * 5} />
          })}
        </g>
      )
    }
    default:
      return null
  }
}

export function FigureView({ figure, className = '' }: { figure: Figure; className?: string }) {
  const decorative = !figure.alt
  return (
    <figure className={`figure ${className}`.trim()}>
      <svg
        viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
        className="figure__svg"
        role={decorative ? 'presentation' : 'img'}
        aria-hidden={decorative ? 'true' : undefined}
        aria-label={figure.alt}
      >
        {figure.shapes.map((s, i) => (
          <Shape key={i} shape={s} i={i} />
        ))}
      </svg>
      {figure.alt && <figcaption className="figure__caption">{figure.alt}</figcaption>}
    </figure>
  )
}

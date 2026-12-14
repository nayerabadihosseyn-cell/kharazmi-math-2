import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react'
import { evaluateScene, moveFreePoint, moveSlider } from '../lib/geo/scene'
import type { Color, Scene, Slider } from '../lib/geo/scene'
import { dist, sub, v } from '../lib/geo/vec'
import type { Vec } from '../lib/geo/vec'
import { COMMAND_LIBRARY, runCommand, validate } from '../lib/geo/commands'
import './geoworkspace.css'

/**
 * ─────────────────── کارگاه هندسه ───────────────────
 * چیدمان سه‌بخشی، مثل ابزارهای هندسهٔ تعاملی:
 *
 *   راست: فهرست اشیا (پنال جبر) + اسلایدرها
 *   چپ: بوم با شبکه، محور، زوم، پن، کشیدن
 *   پایین: ورودی دستور با راهنمای زنده و فهرست دستورها
 *
 * همهٔ محاسبه‌ها در `lib/geo/` است؛ این فایل فقط نمایش و تعامل است.
 * جای مختصات: y مثبت به بالا (مثل ریاضی)، پس در رندر معکوس می‌شود.
 * ────────────────────────────────────────────────────
 */

const COLORS: Record<Color, string> = {
  brand: 'var(--brand-600)',
  accent: 'var(--accent-500)',
  muted: 'var(--text-muted)',
  danger: 'var(--danger-fg)',
  ok: 'var(--ok-fg)',
  purple: 'var(--accent-600, #7c4dff)',
  orange: 'var(--warn-fg)',
}

type Props = {
  scene: Scene
  onChange: (s: Scene) => void
  /** ابعاد بوم در واحد مختصات */
  span?: number
}

export function GeoWorkspace({ scene, onChange, span = 14 }: Props) {
  const ev = useMemo(() => evaluateScene(scene), [scene])
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const [grid, setGrid] = useState(true)
  const [axes, setAxes] = useState(true)
  const [labels, setLabels] = useState(true)
  const [cmd, setCmd] = useState('')
  const [log, setLog] = useState<{ ok: boolean; text: string }[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [pan, setPan] = useState<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const [space, setSpace] = useState(false)
  const [showLib, setShowLib] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const cmdRef = useRef<HTMLInputElement | null>(null)

  const W = 720
  const H = 560
  const scale = Math.min(W, H) / span

  /* واحد معنادار برای شبکه */
  const unit = useMemo(() => {
    const raw = span / view.k / 12
    const pow = Math.pow(10, Math.floor(Math.log10(raw)))
    const mult = raw / pow
    return (mult < 2 ? 1 : mult < 5 ? 2 : 5) * pow
  }, [span, view.k])

  const toScreen = (p: Vec) => ({ x: W / 2 + view.x + p.x * scale * view.k, y: H / 2 + view.y - p.y * scale * view.k })

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        setSpace(true)
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpace(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  function submit(text?: string) {
    const line = (text ?? cmd).trim()
    if (!line) return
    const r = runCommand(line, scene)
    onChange(r.scene)
    setLog((prev) => [{ ok: r.ok, text: r.message || line }, ...prev].slice(0, 6))
    setCmd('')
  }

  function onWheel(e: ReactWheelEvent<SVGSVGElement>) {
    e.preventDefault()
    const svg = svgRef.current
    if (!svg) return
    const r = svg.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const py = ((e.clientY - r.top) / r.height) * H
    const nextK = Math.min(8, Math.max(0.15, view.k * (e.deltaY > 0 ? 0.9 : 1.11)))
    const wx = (px - W / 2 - view.x) / (scale * view.k)
    const wy = -(py - H / 2 - view.y) / (scale * view.k)
    setView({ k: nextK, x: px - W / 2 - wx * scale * nextK, y: py - H / 2 + wy * scale * nextK })
  }

  function onDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (space) {
      setPan({ x: e.clientX, y: e.clientY, vx: view.x, vy: view.y })
      return
    }
    setSelected(null)
  }

  function onMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (drag) {
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      const px = ((e.clientX - r.left) / r.width) * W
      const py = ((e.clientY - r.top) / r.height) * H
      const w = v((px - W / 2 - view.x) / (scale * view.k), -(py - H / 2 - view.y) / (scale * view.k))
      onChange(moveFreePoint(scene, drag, w))
      return
    }
    if (pan) {
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      setView({
        ...view,
        x: pan.vx + ((e.clientX - pan.x) / r.width) * W,
        y: pan.vy + ((e.clientY - pan.y) / r.height) * H,
      })
    }
  }

  function nudge(id: string, dx: number, dy: number) {
    const cur = ev.points[id]
    if (!cur) return
    onChange(moveFreePoint(scene, id, v(cur.at.x + dx, cur.at.y + dy)))
  }

  /* شبکه */
  const gridLines: React.ReactNode[] = []
  if (grid) {
    const limX = Math.ceil(span / 2 / unit) + 1
    for (let i = -limX; i <= limX; i++) {
      const s = toScreen(v(i * unit, 0))
      gridLines.push(<line key={`vx${i}`} x1={s.x} y1={0} x2={s.x} y2={H} className="gw-grid" />)
      const t = toScreen(v(0, i * unit))
      gridLines.push(<line key={`hy${i}`} x1={0} y1={t.y} x2={W} y2={t.y} className="gw-grid" />)
    }
  }

  const sel = selected ? scene.entities.find((e) => e.id === selected) : null
  const sliders = Object.entries(scene.sliders)

  return (
    <div className="gw">
      <div className="gw__canvas">
        <div className="gw__toolbar" role="toolbar" aria-label="ابزار بوم">
          <button
            type="button"
            className={`chip${grid ? ' chip--active' : ''}`}
            aria-pressed={grid}
            onClick={() => setGrid((v) => !v)}
          >
            شبکه
          </button>
          <button
            type="button"
            className={`chip${axes ? ' chip--active' : ''}`}
            aria-pressed={axes}
            onClick={() => setAxes((v) => !v)}
          >
            محور
          </button>
          <button
            type="button"
            className={`chip${labels ? ' chip--active' : ''}`}
            aria-pressed={labels}
            onClick={() => setLabels((v) => !v)}
          >
            برچسب
          </button>
          <button type="button" className="chip" onClick={() => setView({ x: 0, y: 0, k: 1 })}>
            بازنشانی نما
          </button>
          <span className="gw__zoominfo text-xs text-muted">
            {Math.round(view.k * 100)}٪ · یک خانه = {unit.toLocaleString('fa-IR')}
          </span>
        </div>

        <svg
          ref={svgRef}
          className={`gw__svg${space ? ' gw__svg--pan' : ''}`}
          viewBox={`0 0 ${W} ${H}`}
          role="application"
          aria-label="بوم هندسه؛ نقطه‌ها را با ماوس یا کلید جهت جابه‌جا کن"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => {
            setDrag(null)
            setPan(null)
          }}
          onPointerLeave={() => {
            setDrag(null)
            setPan(null)
          }}
          onWheel={onWheel}
          tabIndex={0}
        >
          <defs>
            <marker id="gw-arrow" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto">
              <path d="M0,0 L7,3 L0,6 Z" className="gw-arrowhead" />
            </marker>
            <marker id="gw-arrow-a" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto">
              <path d="M0,0 L7,3 L0,6 Z" className="gw-arrowhead gw-arrowhead--accent" />
            </marker>
          </defs>

          {gridLines}

          {axes && (
            <g className="gw-axes">
              <line x1={0} y1={toScreen(v(0, 0)).y} x2={W} y2={toScreen(v(0, 0)).y} />
              <line x1={toScreen(v(0, 0)).x} y1={0} x2={toScreen(v(0, 0)).x} y2={H} />
            </g>
          )}

          {/* اشیا */}
          {ev.objects.map((o) => (
            <g
              key={o.id}
              className={`gw-obj${selected === o.id ? ' gw-obj--sel' : ''}`}
              onClick={() => setSelected(o.id)}
            >
              {o.kind === 'measure' || o.spec.kind === 'measure' ? (
                <MeasureMark o={o} toScreen={toScreen} />
              ) : o.spec.kind === 'text' ? (
                <text
                  x={toScreen(o.path[0]?.[0] ?? v(0, 0)).x}
                  y={toScreen(o.path[0]?.[0] ?? v(0, 0)).y}
                  className="gw-text"
                >
                  {o.spec.text}
                </text>
              ) : (
                o.path.map((pts, i) => {
                  if (!pts.length) return null
                  const d = pts
                    .map((p, j) => `${j === 0 ? 'M' : 'L'} ${toScreen(p).x.toFixed(2)} ${toScreen(p).y.toFixed(2)}`)
                    .join(' ')
                  const stroke = COLORS[o.style?.color ?? 'brand']
                  const dashed = o.style?.dashed
                  const closed = o.spec.kind === 'polygon' || o.spec.kind === 'circle' || o.spec.kind === 'ellipse'
                  return (
                    <path
                      key={i}
                      d={d + (closed ? ' Z' : '')}
                      className={`gw-path gw-path--${o.kind}`}
                      stroke={stroke}
                      strokeDasharray={dashed ? '6 5' : undefined}
                      fill={o.spec.kind === 'polygon' ? stroke : 'none'}
                      fillOpacity={o.spec.kind === 'polygon' ? 0.08 : 0}
                      markerEnd={o.spec.kind === 'vector' ? 'url(#gw-arrow)' : undefined}
                    />
                  )
                })
              )}
              {labels &&
                o.style?.labelVisible !== false &&
                o.kind !== 'measure' &&
                o.spec.kind !== 'measure' &&
                o.path[0]?.[0] && (
                  <text
                    x={toScreen(o.path[0][0]).x + 6}
                    y={toScreen(o.path[0][0]).y - 8}
                    className="gw-objlabel"
                    style={{ fill: COLORS[o.style?.color ?? 'brand'] }}
                  >
                    {o.label}
                  </text>
                )}
            </g>
          ))}

          {/* نقطه‌ها */}
          {Object.entries(ev.points).map(([id, p]) => {
            const s = toScreen(p.at)
            const isSel = selected === id
            return (
              <g key={id} className="gw-point">
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={isSel ? 8 : 6}
                  className={`gw-dot${p.free ? ' gw-dot--free' : ''}${isSel ? ' gw-dot--sel' : ''}`}
                  onPointerDown={(e) => {
                    if (p.free && !space) {
                      e.stopPropagation()
                      setDrag(id)
                      setSelected(id)
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelected(id)
                  }}
                />
                {labels && (
                  <text x={s.x + 10} y={s.y - 9} className="gw-label">
                    {p.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        <div className="gw__status">
          <span className="text-xs text-muted">
            {Object.keys(ev.points).length} نقطه · {ev.objects.length} شیء ·{' '}
            {Object.keys(ev.errors).length > 0 ? `${Object.keys(ev.errors).length} خطا` : 'بدون خطا'}
          </span>
          <span className="text-xs text-muted">چرخ ماوس: زوم · کلید فاصله + کشیدن: جابه‌جایی بوم</span>
        </div>
      </div>

      <aside className="gw__side">
        <section className="gw__panel" aria-label="فهرست اشیا">
          <h3 className="gw__title">اشیا</h3>
          {scene.entities.length === 0 && (
            <p className="text-sm text-muted">هنوز چیزی نساخته‌ای. از ورودی دستور شروع کن.</p>
          )}
          <ul className="gw-list">
            {scene.entities.map((e) => {
              const err = ev.errors[e.id]
              const isPoint = !!e.point
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    className={`gw-item${selected === e.id ? ' gw-item--sel' : ''}${err ? ' gw-item--err' : ''}`}
                    onClick={() => setSelected(e.id)}
                    title={e.definition ?? e.label}
                  >
                    <span className="gw-item__dot" data-point={isPoint || undefined} aria-hidden="true">
                      {isPoint ? '●' : '◻'}
                    </span>
                    <span className="gw-item__label">{e.label}</span>
                    <span className="gw-item__def">{e.definition ?? (err ? 'خطا' : '')}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {sliders.length > 0 && (
          <section className="gw__panel" aria-label="اسلایدرها">
            <h3 className="gw__title">اسلایدرها</h3>
            {sliders.map(([name, s]) => (
              <SliderRow key={name} name={name} slider={s} onMove={(val) => onChange(moveSlider(scene, name, val))} />
            ))}
          </section>
        )}

        {sel && (
          <section className="gw__panel gw__panel--sel" aria-label="جزئیات انتخاب">
            <h3 className="gw__title">انتخاب: {sel.label}</h3>
            <p className="text-xs text-muted">{sel.definition ?? '—'}</p>
            {ev.points[sel.id] && (
              <p className="text-sm math">
                ({ev.points[sel.id].at.x.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}،{' '}
                {ev.points[sel.id].at.y.toLocaleString('fa-IR', { maximumFractionDigits: 2 })})
              </p>
            )}
            <div className="row">
              <button
                type="button"
                className="chip"
                onClick={() => {
                  submit(`Delete(${sel.label})`)
                  setSelected(null)
                }}
              >
                حذف
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  onChange({
                    ...scene,
                    entities: scene.entities.map((e) =>
                      e.id === sel.id ? { ...e, style: { ...e.style, dashed: !e.style?.dashed } } : e,
                    ),
                  })
                }}
              >
                خط‌چین
              </button>
              {(['brand', 'danger', 'ok', 'purple', 'orange'] as Color[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className="gw-swatch"
                  aria-label={`رنگ ${c}`}
                  style={{ background: COLORS[c] }}
                  onClick={() =>
                    onChange({
                      ...scene,
                      entities: scene.entities.map((e) =>
                        e.id === sel.id ? { ...e, style: { ...e.style, color: c } } : e,
                      ),
                    })
                  }
                />
              ))}
            </div>
          </section>
        )}

        <section className="gw__panel" aria-label="ورودی دستور">
          <h3 className="gw__title">دستور</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <input
              ref={cmdRef}
              className="input gw__input"
              dir="ltr"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="A = (1, 2)  یا  s = Segment(A, B)"
              aria-label="ورودی دستور"
              aria-describedby="gw-hint"
            />
            <p id="gw-hint" className={`text-xs ${validate(cmd) ? 'text-warn' : 'text-muted'}`}>
              {validate(cmd) ?? 'Enter برای اجرا · نام‌ها یکتا هستند و تکراری‌ها جایگزین می‌شوند'}
            </p>
            <div className="row">
              <button type="submit" className="btn btn--primary btn--sm">
                اجرا
              </button>
              <button type="button" className="chip" onClick={() => setShowLib((s) => !s)}>
                {showLib ? 'بستن فهرست' : 'فهرست دستورها'}
              </button>
            </div>
          </form>

          {log.length > 0 && (
            <ul className="gw-log" aria-live="polite">
              {log.map((l, i) => (
                <li key={i} className={l.ok ? 'gw-log__ok' : 'gw-log__err'}>
                  {l.ok ? '✓' : '✗'} {l.text}
                </li>
              ))}
            </ul>
          )}

          {showLib && (
            <div className="gw-lib">
              {COMMAND_LIBRARY.map((g) => (
                <div key={g.group}>
                  <p className="gw-lib__group">{g.group}</p>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it.syntax}>
                        <button
                          type="button"
                          className="gw-lib__item"
                          onClick={() => {
                            setCmd(it.syntax.split('=')[0] ? it.syntax : it.syntax)
                            cmdRef.current?.focus()
                          }}
                          title={it.note}
                        >
                          <code className="math" dir="ltr">
                            {it.syntax}
                          </code>
                          <span className="text-xs text-muted">{it.note}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="gw__panel" aria-label="جابه‌جایی با کیبورد">
          <h3 className="gw__title">با کیبورد</h3>
          <p className="text-xs text-muted">نقطه را انتخاب کن، بعد کلید جهت. Shift = گام بزرگ‌تر.</p>
          <div className="row">
            {Object.entries(ev.points)
              .filter(([, p]) => p.free)
              .map(([id, p]) => (
                <button
                  key={id}
                  type="button"
                  className="geo__nudge"
                  aria-label={`نقطهٔ ${p.label}`}
                  aria-valuetext={`x ${Math.round(p.at.x)}، y ${Math.round(p.at.y)}`}
                  role="slider"
                  aria-valuenow={Math.round(p.at.x)}
                  onKeyDown={(e) => {
                    const step = e.shiftKey ? 1 : 0.1
                    if (e.key === 'ArrowLeft') nudge(id, -step, 0)
                    else if (e.key === 'ArrowRight') nudge(id, step, 0)
                    else if (e.key === 'ArrowUp') nudge(id, 0, step)
                    else if (e.key === 'ArrowDown') nudge(id, 0, -step)
                    else return
                    e.preventDefault()
                  }}
                >
                  {p.label}
                </button>
              ))}
          </div>
        </section>
      </aside>
    </div>
  )
}

function SliderRow({ name, slider, onMove }: { name: string; slider: Slider; onMove: (v: number) => void }) {
  const [play, setPlay] = useState(false)
  const dir = useRef(1)
  useEffect(() => {
    if (!play) return
    const t = window.setInterval(() => {
      const next = slider.value + dir.current * slider.step
      if (next >= slider.max || next <= slider.min) dir.current *= -1
      onMove(next)
    }, 220)
    return () => window.clearInterval(t)
  }, [play, slider, onMove])

  return (
    <div className="gw-slider">
      <label htmlFor={`sl-${name}`}>
        <span className="math">{name}</span> ={' '}
        <strong>{slider.value.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}</strong>
      </label>
      <div className="row">
        <input
          id={`sl-${name}`}
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={slider.value}
          onChange={(e) => onMove(Number(e.target.value))}
        />
        <button
          type="button"
          className={`chip${play ? ' chip--active' : ''}`}
          aria-pressed={play}
          onClick={() => setPlay((p) => !p)}
        >
          {play ? 'توقف' : 'پخش'}
        </button>
      </div>
      <span className="text-xs text-muted">
        بازهٔ [{slider.min}، {slider.max}] با گام {slider.step}
      </span>
    </div>
  )
}

function MeasureMark({
  o,
  toScreen,
}: {
  o: { path: Vec[][]; kind: string; label: string; value?: string }
  toScreen: (p: Vec) => { x: number; y: number }
}) {
  const at = toScreen(o.path[0]?.[0] ?? v(0, 0))
  return (
    <g>
      <rect x={at.x - 26} y={at.y - 13} width={52} height={20} rx={4} className="gw-measure-bg" />
      <text x={at.x} y={at.y + 2} className="gw-measure" textAnchor="middle">
        {o.value ?? '—'}
      </text>
    </g>
  )
}

/** فاصلهٔ نقطه از خط برای ابزار آیندهٔ «چسبیدن»؛ عمداً نگه‌داشته شده. */
export function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / (ab.x * ab.x + ab.y * ab.y || 1)))
  return dist(p, { x: a.x + ab.x * t, y: a.y + ab.y * t })
}

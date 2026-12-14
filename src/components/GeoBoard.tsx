import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react'
import { angleAt, dist, measurements, resolve } from '../lib/geometry'
import type { ObjectDef, PointDef, Scene, Tone, Vec } from '../lib/geometry'
import { nextId, nextLabel } from '../lib/geometry'
import './geoboard.css'

/**
 * ─────────────────── بوم هندسهٔ پویا ───────────────────
 * رفتار بوم، نزدیک به ابزارهای هندسهٔ تعاملی:
 *
 *   • نقطه‌های آزاد را می‌کشی و همهٔ اجزای وابسته زنده به‌روز می‌شوند.
 *   • ابزار «نقطه»، «پاره‌خط»، «دایره»، «زاویه» با کلیک روی بوم کار می‌کنند.
 *   • چرخ ماوس = زوم روی مکان نما؛ کشیدن با کلید فاصله یا ابزار «جابه‌جایی» = پن.
 *   • شبکهٔ نقطه‌چین، محور، و اندازه‌های زنده روی شکل.
 *   • راهنمای گام‌به‌گام در نوار پایین، تا ابزار حدس‌زدنی نباشد.
 *
 * دسترس‌پذیری عمدی: هر نقطهٔ کشیدنی یک دکمهٔ واقعی با role="slider" و
 * پشتیبانی کلید جهت است، پس با کیبورد هم می‌شود شکل را تغییر داد؛ بوم
 * فقط تزئینی نیست.
 * ───────────────────────────────────────────────────────────────
 */

export type Tool = 'move' | 'point' | 'segment' | 'circle' | 'angle' | 'label' | 'delete'

const W = 620
const H = 440
const TONES: Record<Tone, string> = {
  brand: 'var(--brand-600)',
  accent: 'var(--accent-500)',
  muted: 'var(--text-muted)',
  danger: 'var(--danger-fg)',
  ok: 'var(--ok-fg)',
}

const TOOL_HINT: Record<Tool, string> = {
  move: 'نقطه را بکش تا شکل زنده تغییر کند. با «کلید فاصله + کشیدن» یا ابزار جابه‌جایی، بوم را پن کن.',
  point: 'روی بوم کلیک کن تا نقطهٔ تازه بسازی.',
  segment: 'دو نقطه را پشت سر هم انتخاب کن؛ اگر نقطه نبود، همان‌جا ساخته می‌شود.',
  circle: 'اول مرکز، بعد یک نقطه روی محیط را انتخاب کن.',
  angle: 'سه نقطه: بازوی اول، رأس، بازوی دوم.',
  label: 'روی یک نقطه کلیک کن تا برچسبش را ببینی و مقدارش را بخوانی.',
  delete: 'روی نقطه یا پاره‌خط کلیک کن تا حذف شود.',
}

type Props = {
  scene: Scene
  onChange: (scene: Scene) => void
  tool: Tool
  showGrid: boolean
  showMeasures: boolean
}

export function GeoBoard({ scene, onChange, tool, showGrid, showMeasures }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [hover, setHover] = useState<string | null>(null)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const [pan, setPan] = useState<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const [space, setSpace] = useState(false)

  const res = useMemo(() => resolve(scene), [scene])
  const P = res.points
  const measures = useMemo(() => (showMeasures ? measurements(scene, res) : []), [scene, res, showMeasures])

  /* ── مختصات: صفحه ← بوم ── */
  const toBoard = useCallback(
    (clientX: number, clientY: number): Vec => {
      const svg = svgRef.current
      if (!svg) return { x: 0, y: 0 }
      const r = svg.getBoundingClientRect()
      const px = ((clientX - r.left) / r.width) * W
      const py = ((clientY - r.top) / r.height) * H
      return { x: (px - view.x) / view.k, y: (py - view.y) / view.k }
    },
    [view],
  )

  /* ── کلید فاصله برای پن، Escape برای لغو انتخاب ── */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpace(true)
      if (e.key === 'Escape') setSelected([])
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

  /* ── زوم با چرخ ماوس، روی مکان نما ── */
  function onWheel(e: ReactWheelEvent<SVGSVGElement>) {
    e.preventDefault()
    const svg = svgRef.current
    if (!svg) return
    const r = svg.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const py = ((e.clientY - r.top) / r.height) * H
    const nextK = Math.min(4, Math.max(0.4, view.k * (e.deltaY > 0 ? 0.92 : 1.08)))
    /* نقطهٔ زیر نشانگر ثابت بماند */
    const bx = (px - view.x) / view.k
    const by = (py - view.y) / view.k
    setView({ k: nextK, x: px - bx * nextK, y: py - by * nextK })
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    const p = toBoard(e.clientX, e.clientY)
    if (space || tool === 'move') {
      setPan({ x: e.clientX, y: e.clientY, vx: view.x, vy: view.y })
      return
    }
    if (tool === 'point') {
      addPoint(p)
      return
    }
    if (tool === 'segment' || tool === 'circle' || tool === 'angle') {
      const hit = nearestPoint(p)
      const id = hit ?? addPoint(p, true)
      setSelected((prev) => {
        const next = [...prev, id]
        const need = tool === 'segment' ? 2 : tool === 'circle' ? 2 : 3
        if (next.length < need) return next
        onChange(applyTool(scene, tool, next))
        return []
      })
    }
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (drag) {
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      const px = ((e.clientX - r.left) / r.width) * W
      const py = ((e.clientY - r.top) / r.height) * H
      const at = { x: (px - view.x) / view.k - drag.dx, y: (py - view.y) / view.k - drag.dy }
      onChange({
        ...scene,
        points: scene.points.map((pt) => (pt.id === drag.id && pt.kind === 'free' ? { ...pt, at } : pt)),
      })
      return
    }
    if (pan) {
      const dx = e.clientX - pan.x
      const dy = e.clientY - pan.y
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      setView({ ...view, x: pan.vx + (dx / r.width) * W, y: pan.vy + (dy / r.height) * H })
    }
  }

  function onPointerUp() {
    setDrag(null)
    setPan(null)
  }

  function nearestPoint(p: Vec): string | null {
    let best: { id: string; d: number } | null = null
    for (const [id, q] of Object.entries(P)) {
      const d = dist(p, q)
      if (d < 18 && (!best || d < best.d)) best = { id, d }
    }
    return best?.id ?? null
  }

  function addPoint(at: Vec, silent = false): string {
    const id = nextId('p')
    const label = nextLabel(scene.points.map((x) => x.label))
    const points: PointDef[] = [...scene.points, { id, kind: 'free', label, at }]
    onChange({ ...scene, points })
    if (!silent) setSelected([])
    return id
  }

  function startDrag(e: ReactPointerEvent, id: string) {
    if (space || tool !== 'move') return
    e.stopPropagation()
    const p = toBoard(e.clientX, e.clientY)
    const q = P[id]
    if (!q) return
    setDrag({ id, dx: p.x - q.x, dy: p.y - q.y })
  }

  function nudge(id: string, dx: number, dy: number) {
    onChange({
      ...scene,
      points: scene.points.map((pt) =>
        pt.id === id && pt.kind === 'free' ? { ...pt, at: { x: pt.at.x + dx, y: pt.at.y + dy } } : pt,
      ),
    })
  }

  function removePoint(id: string) {
    onChange({
      points: scene.points.filter((p) => p.id !== id),
      objects: scene.objects.filter((o) => !objectUsesPoint(o, id)),
    })
  }

  /* ── رندر ── */
  const gridLines = []
  if (showGrid) {
    for (let x = 0; x <= W; x += 20)
      gridLines.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={H} className="geo-grid" />)
    for (let y = 0; y <= H; y += 20)
      gridLines.push(<line key={`gy${y}`} x1={0} y1={y} x2={W} y2={y} className="geo-grid" />)
  }

  return (
    <div className="geo">
      <div className="geo__hint" role="status">
        <span className="geo__hint-tool">{toolLabel(tool)}</span>
        {TOOL_HINT[tool]}
      </div>

      <svg
        ref={svgRef}
        className={`geo__svg geo__svg--${tool}${space ? ' geo__svg--pan' : ''}`}
        viewBox={`0 0 ${W} ${H}`}
        role="application"
        aria-label="بوم هندسهٔ پویا؛ نقطه‌های آزاد با کلید جهت هم جابه‌جا می‌شوند"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
        tabIndex={0}
      >
        <defs>
          <pattern id="geo-dots" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" className="geo-dot" />
          </pattern>
          <marker id="geo-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" className="geo-arrow" />
          </marker>
        </defs>

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <rect x={-2000} y={-2000} width={6000} height={6000} fill="url(#geo-dots)" aria-hidden="true" />
          {gridLines}

          {/* اشیا */}
          {scene.objects.map((o) => {
            const el = renderObject(o, P)
            if (!el) return null
            return (
              <g
                key={o.id}
                className="geo-obj"
                onClick={() => {
                  if (tool === 'delete') {
                    onChange({ ...scene, objects: scene.objects.filter((x) => x.id !== o.id) })
                  }
                }}
              >
                {el}
              </g>
            )
          })}

          {/* برچسب اندازه‌ها */}
          {measures.map((m, i) => {
            const anchor = measureAnchor(m.id, scene, P)
            if (!anchor) return null
            return (
              <text key={m.id} x={anchor.x} y={anchor.y + i * 0} className="geo-measure" textAnchor="middle">
                {m.value}
              </text>
            )
          })}

          {/* نقاط */}
          {scene.points.map((def) => {
            const p = P[def.id]
            if (!p) {
              return (
                <text key={def.id} x={20} y={20} className="geo-broken">
                  {def.label} ساخته نشد
                </text>
              )
            }
            const isFree = def.kind === 'free'
            const hot = selected.includes(def.id) || hover === def.id
            return (
              <g key={def.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={8}
                  className={`geo-point${isFree ? ' geo-point--free' : ''}${hot ? ' geo-point--hot' : ''}`}
                  onPointerDown={(e) => {
                    if (tool === 'delete') {
                      removePoint(def.id)
                      return
                    }
                    if (tool === 'label') {
                      setSelected([def.id])
                      return
                    }
                    startDrag(e, def.id)
                  }}
                  onPointerEnter={() => setHover(def.id)}
                  onPointerLeave={() => setHover(null)}
                />
                <text x={p.x + 11} y={p.y - 9} className="geo-label">
                  {def.label}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      <div className="geo__footer">
        <div className="geo__zoom" role="group" aria-label="بزرگ‌نمایی">
          <button
            type="button"
            className="chip"
            onClick={() => setView({ ...view, k: Math.min(4, view.k * 1.2) })}
            aria-label="بزرگ‌تر"
          >
            +
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => setView({ ...view, k: Math.max(0.4, view.k / 1.2) })}
            aria-label="کوچک‌تر"
          >
            −
          </button>
          <button type="button" className="chip" onClick={() => setView({ x: 0, y: 0, k: 1 })}>
            بازنشانی نما
          </button>
        </div>
        <p className="text-xs text-muted geo__scale">
          مقیاس: {Math.round(view.k * 100)}٪ — یک واحد = یک پیکسل در حالت عادی
        </p>
      </div>

      {/* جابه‌جایی با کیبورد: همیشه در دسترس */}
      <div className="geo__a11y">
        <p className="text-xs text-muted">جابه‌جایی با کیبورد (نقطه را انتخاب، بعد کلید جهت):</p>
        <div className="geo__a11y-list">
          {scene.points
            .filter((p) => p.kind === 'free')
            .map((p) => (
              <button
                key={p.id}
                type="button"
                role="slider"
                aria-label={`نقطهٔ ${p.label}`}
                aria-valuetext={`x ${Math.round(P[p.id]?.x ?? 0)}، y ${Math.round(P[p.id]?.y ?? 0)}`}
                aria-valuenow={Math.round(P[p.id]?.x ?? 0)}
                className="geo__nudge"
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 2
                  if (e.key === 'ArrowLeft') nudge(p.id, -step, 0)
                  else if (e.key === 'ArrowRight') nudge(p.id, step, 0)
                  else if (e.key === 'ArrowUp') nudge(p.id, 0, -step)
                  else if (e.key === 'ArrowDown') nudge(p.id, 0, step)
                  else return
                  e.preventDefault()
                }}
              >
                {p.label}
              </button>
            ))}
        </div>
      </div>

      {res.broken.length > 0 && (
        <p className="geo__broken" role="alert">
          این اجزا ساخته نشدند (مثلاً خط‌های موازی): {res.broken.join('، ')}
        </p>
      )}

      {selected.length > 0 && tool !== 'move' && (
        <p className="geo__pending">
          {selected.length} نقطه انتخاب شد؛ {selected.map((id) => fromLabel(scene, id)).join(' ← ')}
        </p>
      )}

      {hover && tool === 'label' && P[hover] && (
        <p className="geo__pending math">
          {fromLabel(scene, hover)} = ({Math.round(P[hover].x)}، {Math.round(P[hover].y)})
        </p>
      )}
    </div>
  )
}

/* ───────────────────── ابزارها ───────────────────── */

function toolLabel(tool: Tool): string {
  const map: Record<Tool, string> = {
    move: 'جابه‌جایی',
    point: 'نقطه',
    segment: 'پاره‌خط',
    circle: 'دایره',
    angle: 'زاویه',
    label: 'برچسب',
    delete: 'حذف',
  }
  return map[tool]
}

function fromLabel(scene: Scene, id: string): string {
  return scene.points.find((p) => p.id === id)?.label ?? id
}

function applyTool(scene: Scene, tool: Tool, ids: string[]): Scene {
  if (tool === 'segment') {
    return {
      ...scene,
      objects: [...scene.objects, { id: nextId('o'), kind: 'segment', points: [ids[0], ids[1]], ticks: 1 }],
    }
  }
  if (tool === 'circle') {
    return {
      ...scene,
      objects: [...scene.objects, { id: nextId('o'), kind: 'circle', center: ids[0], through: ids[1] }],
    }
  }
  return {
    ...scene,
    objects: [...scene.objects, { id: nextId('o'), kind: 'angle', at: ids[1], from: ids[0], to: ids[2] }],
  }
}

function objectUsesPoint(o: ObjectDef, id: string): boolean {
  switch (o.kind) {
    case 'segment':
    case 'line':
      return o.points.includes(id)
    case 'ray':
      return o.from === id || o.through === id
    case 'circle':
      return o.center === id || o.through === id
    case 'polygon':
      return o.points.includes(id)
    case 'angle':
      return o.at === id || o.from === id || o.to === id
    case 'label':
      return o.at === id
  }
}

/** محل نوشتن اندازه روی بوم. */
function measureAnchor(mid: string, scene: Scene, P: Record<string, Vec>): Vec | null {
  const m = /^(len|rad|peri|area|ang)-(.+)$/.exec(mid)
  if (!m) return null
  const [, kind, objId] = m
  const obj = scene.objects.find((o) => o.id === objId)
  if (!obj) return null
  if (obj.kind === 'segment') {
    const a = P[obj.points[0]]
    const b = P[obj.points[1]]
    if (!a || !b) return null
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 6 }
  }
  if (obj.kind === 'angle') {
    const a = P[obj.at]
    const f = P[obj.from]
    const t = P[obj.to]
    if (!a || !f || !t) return null
    const r = 34
    const a1 = Math.atan2(f.y - a.y, f.x - a.x)
    const a2 = Math.atan2(t.y - a.y, t.x - a.x)
    const bis = (a1 + a2) / 2 + (Math.abs(a1 - a2) > Math.PI ? Math.PI : 0)
    return { x: a.x + Math.cos(bis) * r, y: a.y + Math.sin(bis) * r }
  }
  if (obj.kind === 'circle') {
    const c = P[obj.center]
    if (!c) return null
    const r = obj.radius ?? (obj.through ? dist(c, P[obj.through] ?? c) : 0)
    return { x: c.x, y: c.y - r - 10 }
  }
  if (obj.kind === 'polygon' && obj.points.length === 3) {
    const [a, b, c] = obj.points.map((id) => P[id])
    if (!a || !b || !c) return null
    return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 + 18 }
  }
  if (kind === 'area' || kind === 'peri') {
    const c = P[(obj as { center?: string }).center ?? '']
    return c ? { x: c.x, y: c.y - 26 } : null
  }
  return null
}

/* ───────────────────── رندر اشیا ───────────────────── */

function renderObject(o: ObjectDef, P: Record<string, Vec>) {
  const stroke = (tone?: Tone) => TONES[tone ?? 'brand']
  switch (o.kind) {
    case 'segment': {
      const a = P[o.points[0]]
      const b = P[o.points[1]]
      if (!a || !b) return null
      return (
        <>
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            className="geo-line"
            stroke={stroke(o.tone)}
            strokeDasharray={o.dashed ? '7 5' : undefined}
          />
          {o.ticks ? <TickMarks a={a} b={b} count={o.ticks} stroke={stroke(o.tone)} /> : null}
        </>
      )
    }
    case 'line': {
      const a = P[o.points[0]]
      const b = P[o.points[1]]
      if (!a || !b) return null
      const dx = b.x - a.x
      const dy = b.y - a.y
      const L = Math.hypot(dx, dy) || 1
      const ux = (dx / L) * 1400
      const uy = (dy / L) * 1400
      return (
        <line
          x1={a.x - ux}
          y1={a.y - uy}
          x2={a.x + ux}
          y2={a.y + uy}
          className="geo-line geo-line--thin"
          stroke={stroke(o.tone)}
          strokeDasharray={o.dashed ? '7 5' : undefined}
        />
      )
    }
    case 'ray': {
      const a = P[o.from]
      const b = P[o.through]
      if (!a || !b) return null
      return (
        <line
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          className="geo-line"
          stroke={stroke(o.tone)}
          markerEnd="url(#geo-arrow)"
        />
      )
    }
    case 'circle': {
      const c = P[o.center]
      if (!c) return null
      const r = o.radius ?? (o.through ? dist(c, P[o.through] ?? c) : 0)
      if (r < 1) return null
      return (
        <circle
          cx={c.x}
          cy={c.y}
          r={r}
          className="geo-line geo-circle"
          stroke={stroke(o.tone)}
          strokeDasharray={o.dashed ? '7 5' : undefined}
        />
      )
    }
    case 'polygon': {
      const pts = o.points.map((id) => P[id])
      if (pts.some((p) => !p)) return null
      return <polygon points={pts.map((p) => `${p.x},${p.y}`).join(' ')} className="geo-poly" stroke={stroke(o.tone)} />
    }
    case 'angle': {
      const a = P[o.at]
      const f = P[o.from]
      const t = P[o.to]
      if (!a || !f || !t) return null
      const r = Math.min(46, Math.min(dist(a, f), dist(a, t)) * 0.32)
      const a1 = Math.atan2(f.y - a.y, f.x - a.x)
      const a2 = Math.atan2(t.y - a.y, t.x - a.x)
      let sweep = a2 - a1
      if (sweep > Math.PI) sweep -= 2 * Math.PI
      if (sweep < -Math.PI) sweep += 2 * Math.PI
      const p1 = { x: a.x + r * Math.cos(a1), y: a.y + r * Math.sin(a1) }
      const p2 = { x: a.x + r * Math.cos(a1 + sweep), y: a.y + r * Math.sin(a1 + sweep) }
      const deg = angleAt(f, a, t)
      const right = Math.abs(deg - 90) < 0.7
      return (
        <>
          {right ? (
            <polyline
              points={`${p1.x},${p1.y} ${p1.x + (p2.x - a.x) * 0.55},${p1.y + (p2.y - a.y) * 0.55} ${p2.x},${p2.y}`}
              className="geo-angle geo-angle--right"
            />
          ) : (
            <path d={`M ${p1.x} ${p1.y} A ${r} ${r} 0 0 ${sweep > 0 ? 1 : 0} ${p2.x} ${p2.y}`} className="geo-angle" />
          )}
        </>
      )
    }
    case 'label': {
      const p = P[o.at]
      if (!p) return null
      const text = o.text ?? ''
      return (
        <text x={p.x + (o.offset?.x ?? 14)} y={p.y + (o.offset?.y ?? 18)} className="geo-objlabel">
          {text}
        </text>
      )
    }
  }
}

/** تیک‌های برابری روی یک پاره‌خط. */
function TickMarks({ a, b, count, stroke }: { a: Vec; b: Vec; count: 1 | 2 | 3; stroke: string }) {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const ux = (b.x - a.x) / L
  const uy = (b.y - a.y) / L
  const nx = -uy
  const ny = ux
  const gap = 5
  const size = 6
  return (
    <g stroke={stroke} className="geo-tick">
      {Array.from({ length: count }, (_, i) => {
        const off = (i - (count - 1) / 2) * gap
        const cx = mx + ux * off
        const cy = my + uy * off
        return <line key={i} x1={cx - nx * size} y1={cy - ny * size} x2={cx + nx * size} y2={cy + ny * size} />
      })}
    </g>
  )
}

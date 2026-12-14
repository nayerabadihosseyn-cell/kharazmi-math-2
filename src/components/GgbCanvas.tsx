import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react'
import type { Evaluated, Id, MeasureSpec } from '../lib/geo/scene'
import type { Color } from '../lib/geo/scene'
import { dist, v } from '../lib/geo/vec'
import type { Vec } from '../lib/geo/vec'
import { applyClick, nearestObject, nearestPoint, snapToGrid, toolOf } from '../lib/geo/tools'
import type { ToolId, ToolState } from '../lib/geo/tools'
import type { Scene } from '../lib/geo/scene'
import { DASH, FILL_ALPHA, STROKE, labelAnchor, objectLabelAnchor } from '../lib/geo/draw'
import { boxFrom, selectInBox } from '../lib/geo/select'
import { anchorOfMeasure, getOffset, offsetDuringDrag, setOffset } from '../lib/geo/measures'
import type { MeasureOffset } from '../lib/geo/measures'
import type { Pickable } from '../lib/geo/select'
import './ggb.css'

/**
 * ─────────────────── بوم ───────────────────
 * ظاهر و رفتار برگرفته از ابزارهای هندسهٔ تعاملی:
 *   • محور با درجه‌بندی و شماره، شبکهٔ کم‌رنگ، نقطهٔ مبدأ
 *   • نقطه آبی، خط/دایرهٔ تیره، تابع رنگی، انتخاب با هالهٔ نارنجی
 *   • نشانگر ابزار روی صفحه، راهنمای پایین بوم
 *   • کلیک = انتخاب یا ساخت، کشیدن = جابه‌جایی، چرخ = زوم، فاصله+کشیدن = پن
 *
 * منطق ساخت در `lib/geo/tools.ts` است و این فایل فقط نمایش است.
 * ────────────────────────────────────────────────────────
 */

const W = 880
const H = 640

const COLOR_VAR: Record<Color, string> = {
  brand: 'var(--ggb-blue)',
  accent: 'var(--ggb-teal)',
  muted: 'var(--ggb-gray)',
  danger: 'var(--ggb-red)',
  ok: 'var(--ggb-green)',
  purple: 'var(--ggb-purple)',
  orange: 'var(--ggb-orange)',
}

type Props = {
  scene: Scene
  ev: Evaluated
  onChange: (s: Scene) => void
  tool: ToolId
  onTool: (t: ToolId) => void
  state: ToolState
  onState: (s: ToolState) => void
  selected: string | null
  onSelect: (id: string | null) => void
  grid: boolean
  axes: boolean
  labels: boolean
  onMessage: (m: string) => void
  /** کنش صفحه‌کلید، از صفحه به بوم (زوم، برازش، پن) */
  action?:
    | { type: 'zoom'; dir: 'in' | 'out' | 'reset' }
    | { type: 'fit'; points: Vec[] }
    | { type: 'pan'; dx: number; dy: number }
  /** گزارش مختصات ریاضی نشانگر موس روی بوم (برای نوار مختصات) */
  onCursor?: (p: Vec | null) => void
  /** کشش بوم: fill = بوم تمام فضای موجود را پر می‌کند و نسبت ابعاد را نگه می‌دارد */
  fit?: 'classic' | 'fill'
  /** کلاس افزوده روی ریشهٔ بوم (برای پوستهٔ استودیو) */
  className?: string
  /** گزارش زوم فعلی، برای دکمه‌های شناور بیرون بوم */
  onZoom?: (k: number) => void
  /** زوم بیرونی: شمارندهٔ دستور (بزرگ‌نمایی، کوچک‌نمایی، خانه) */
  zoomCmd?: { n: number; dir: 'in' | 'out' | 'reset' } | null
  span?: number
}

export function GgbCanvas({
  scene,
  ev,
  onChange,
  tool,
  onTool,
  state,
  onState,
  selected,
  onSelect,
  grid,
  axes,
  labels,
  onMessage,
  action,
  onCursor,
  onZoom,
  zoomCmd,
  fit = 'classic',
  className = '',
  span = 16,
}: Props) {
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  /* در حالت fill، اندازهٔ viewBox از خود عنصر SVG خوانده می‌شود تا بوم
     تمام فضای موجود را پر کند و «درشت‌نمایی» واقعاً بزرگ‌تر شود. */
  const [box, setBox] = useState({ w: W, h: H })
  const fill = fit === 'fill'
  const VW = fill ? box.w : W
  const VH = fill ? box.h : H
  useLayoutEffect(() => {
    if (!fill) return
    const svg = svgRef.current
    if (!svg) return
    const measure = () => {
      const r = svg.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        const w = Math.round(r.width)
        const h = Math.round(r.height)
        setBox((b) => (b.w === w && b.h === h ? b : { w, h }))
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(svg)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [fill])
  const minDim = Math.min(VW, VH)
  const [hover, setHover] = useState<{ point: string | null; object: string | null; at: Vec | null }>({
    point: null,
    object: null,
    at: null,
  })
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const [labelDrag, setLabelDrag] = useState<{ id: string; startWorld: Vec; startOffset: MeasureOffset } | null>(null)
  const [pan, setPan] = useState<{ x: number; y: number; vx: number; vy: number } | null>(null)
  /** کادر انتخاب: از نقطهٔ آغاز تا نقطهٔ فعلی، در دستگاه ریاضی */
  const [marquee, setMarquee] = useState<{ from: Vec; to: Vec } | null>(null)
  const [space, setSpace] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)

  /* اندازهٔ واقعی بوم در حالت fill: نسبت ابعاد ثابت می‌ماند و بزرگ‌ترین
     مستطیل ممکن از viewBox پر می‌شود (مثل preserveAspectRatio). */
  const scale = minDim / span / view.k

  /* واحد شبکه: با زوم، گام ۱-۲-۵ خودکار ریزتر/درشت‌تر می‌شود.
     قرار است هر خانهٔ اصلی بین ۳۴ تا ۸۵ پیکسل باشد تا برچسب محورها
     همیشه خوانا بماند و در هر زوم بین ۷ تا ۱۶ خط شبکه ببینیم. */
  const unit = useMemo(() => {
    const pxPerUnitRaw = minDim / span / view.k
    const targetPx = 56
    const raw = targetPx / pxPerUnitRaw
    const pow = Math.pow(10, Math.floor(Math.log10(raw)))
    const m = raw / pow
    const u = (m <= 1.5 ? 1 : m <= 3.5 ? 2 : m <= 7.5 ? 5 : 10) * pow
    return Number(u.toPrecision(3))
  }, [span, view.k, minDim])

  /* زیرگام شبکه: همیشه ۵ بخش در هر خانهٔ اصلی؛ اگر خانه بسیار بزرگ شد
     ۲ بخش تا خطوط شلوغ نشوند (شبکهٔ شطرنجی/دفترچه‌ای). */
  const subUnit = useMemo(() => {
    const px = unit * (minDim / span / view.k)
    if (px >= 120) return unit / 2
    return unit / 5
  }, [unit, span, view.k, minDim])

  const toScreen = (p: Vec): Vec => ({ x: VW / 2 + view.x - p.x * scale, y: VH / 2 + view.y - p.y * scale })

  function toWorld(cx: number, cy: number): Vec {
    const svg = svgRef.current
    if (!svg) return v(0, 0)
    const r = svg.getBoundingClientRect()
    const px = ((cx - r.left) / r.width) * VW
    const py = ((cy - r.top) / r.height) * VH
    return v(-(px - VW / 2 - view.x) / scale, -(py - VH / 2 - view.y) / scale)
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '')) {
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

  /* زوم بیرونی (دکمه‌های شناور) */
  useEffect(() => {
    if (!zoomCmd) return
    if (zoomCmd.dir === 'reset') setView({ x: 0, y: 0, k: 1 })
    else
      setView((v0) => ({
        ...v0,
        k: Math.min(12, Math.max(0.06, v0.k * (zoomCmd.dir === 'in' ? 1.25 : 0.8))),
      }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomCmd])

  useEffect(() => {
    onZoom?.(view.k)
  }, [view.k, onZoom])

  /* کنش‌های صفحه‌کلید که به نما مربوط‌اند */
  useEffect(() => {
    if (!action) return
    if (action.type === 'zoom') {
      if (action.dir === 'reset') setView({ x: 0, y: 0, k: 1 })
      else setView((v0) => ({ ...v0, k: Math.min(12, Math.max(0.06, v0.k * (action.dir === 'in' ? 1.25 : 0.8))) }))
    }
    if (action.type === 'pan') {
      setView((v0) => ({ ...v0, x: v0.x + action.dx * 40, y: v0.y + action.dy * 40 }))
    }
    if (action.type === 'fit' && action.points.length > 0) {
      const xs = action.points.map((p) => p.x)
      const ys = action.points.map((p) => p.y)
      const w = Math.max(1, Math.max(...xs) - Math.min(...xs))
      const h = Math.max(1, Math.max(...ys) - Math.min(...ys))
      const k = Math.min(VW / w, VH / h) / (minDim / span) / 1.25
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2
      const cy = (Math.max(...ys) + Math.min(...ys)) / 2
      setView({
        k: Math.max(0.1, Math.min(8, k)),
        x: cx * (minDim / span / Math.max(0.1, k)) * -1,
        y: cy * (minDim / span / Math.max(0.1, k)),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action])

  function onWheel(e: ReactWheelEvent<SVGSVGElement>) {
    e.preventDefault()
    const svg = svgRef.current
    if (!svg) return
    const r = svg.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * VW
    const py = ((e.clientY - r.top) / r.height) * VH
    const k2 = Math.min(12, Math.max(0.06, view.k * (e.deltaY > 0 ? 0.9 : 1.12)))
    const s0 = minDim / span / view.k
    const s1 = minDim / span / k2
    const wx = -(px - VW / 2 - view.x) / s0
    const wy = -(py - VH / 2 - view.y) / s0
    setView({ k: k2, x: px - VW / 2 + wx * s1, y: py - VH / 2 + wy * s1 })
  }

  function pick(world: Vec, pxTolerance = 12): { point: string | null; object: string | null } {
    const tol = pxTolerance / scale
    const point = nearestPoint(ev.points, world, tol)
    const object = point ? null : nearestObject(ev.objects, world, tol)
    return { point, object }
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    /* شیفت + درگ = کادر انتخاب، مثل همهٔ نرم‌افزارهای رسم */
    if (e.shiftKey && tool === 'move') {
      const raw = toWorld(e.clientX, e.clientY)
      setMarquee({ from: raw, to: raw })
      return
    }
    if (e.button === 1 || space) {
      setPan({ x: e.clientX, y: e.clientY, vx: view.x, vy: view.y })
      return
    }
    const raw = toWorld(e.clientX, e.clientY)
    const snapped = grid ? snapToGrid(raw, unit) : raw
    const hit = pick(snapped)
    const hitId = hit.point ?? hit.object

    if (tool === 'move') {
      if (hit.point) {
        const p = ev.points[hit.point]
        setDrag({ id: hit.point, dx: raw.x - p.at.x, dy: raw.y - p.at.y })
        onSelect(hit.point)
      } else if (hit.object) {
        onSelect(hit.object)
      } else {
        onSelect(null)
      }
      return
    }

    /* در ابزار حذف، نقطه یا شیء کافی است */
    const r = applyClick({ tool, picks: state.picks }, scene, {
      world: snapped,
      hitPoint: hit.point,
      hitObject: hit.object,
    })
    onChange(r.scene)
    onState(r.state)
    if (r.message) onMessage(r.message)
    if (r.state.picks.length === 0) onSelect(hitId)
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    onCursor?.(toWorld(e.clientX, e.clientY))
    if (marquee) {
      setMarquee({ ...marquee, to: toWorld(e.clientX, e.clientY) })
      return
    }
    if (labelDrag) {
      const raw = toWorld(e.clientX, e.clientY)
      onChange(setOffset(scene, labelDrag.id, offsetDuringDrag(labelDrag, raw)))
      return
    }
    if (drag) {
      const raw = toWorld(e.clientX, e.clientY)
      const p = v(raw.x - drag.dx, raw.y - drag.dy)
      const snapped = grid ? snapToGrid(p, unit) : p
      onChange({
        ...scene,
        entities: scene.entities.map((ent) =>
          ent.id === drag.id && ent.point?.kind === 'free' ? { ...ent, point: { kind: 'free', at: snapped } } : ent,
        ),
      })
      return
    }
    if (pan) {
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      setView({
        ...view,
        x: pan.vx + ((e.clientX - pan.x) / r.width) * VW,
        y: pan.vy + ((e.clientY - pan.y) / r.height) * VH,
      })
      return
    }
    const raw = toWorld(e.clientX, e.clientY)
    const snapped = grid && tool !== 'move' ? snapToGrid(raw, unit) : raw
    const hit = pick(snapped)
    setHover({ point: hit.point, object: hit.object, at: tool === 'move' ? null : snapped })
  }

  function endPointer() {
    if (marquee) {
      const box = boxFrom(marquee.from, marquee.to)
      const pickables: Pickable[] = ev.objects.map((o) => ({
        id: o.id,
        label: o.label,
        path: o.path,
        closed: o.spec.kind === 'polygon' || o.spec.kind === 'circle' || o.spec.kind === 'ellipse',
      }))
      const pts = Object.entries(ev.points).map(([id, p]) => ({ id, at: p.at }))
      const { points: inPts, objects: inObjs } = selectInBox(box, pts, pickables, 'touch')
      const ids = [...inPts, ...inObjs]
      if (ids.length > 0) {
        onSelect(ids[ids.length - 1])
        onMessage(`${ids.length} شیء در کادر انتخاب شد`)
      } else {
        onSelect(null)
      }
      setMarquee(null)
      return
    }
    setLabelDrag(null)
    setDrag(null)
    setPan(null)
  }

  /* ── گرید و محور ── */
  const halfW = VW / 2 / scale
  const halfH = VH / 2 / scale
  const minX = -halfW - view.x / scale
  const maxX = halfW - view.x / scale
  const minY = -halfH + view.y / scale
  const maxY = halfH + view.y / scale

  const gridEls: React.ReactNode[] = []
  if (grid) {
    /* زیرشبکه: هر واحد اصلی را به بخش‌های ریزتر می‌شکنیم، مثل دفترچهٔ حساب */
    const sub = subUnit
    const showSub = sub * scale >= 5
    if (showSub) {
      const sStartX = Math.ceil(minX / sub) * sub
      for (let x = sStartX; x <= maxX; x += sub) {
        if (Math.abs(x / unit - Math.round(x / unit)) < 1e-9) continue
        const s = toScreen(v(x, 0))
        gridEls.push(
          <line key={`gsx${x.toFixed(4)}`} x1={s.x} y1={0} x2={s.x} y2={VH} className="ggb-grid ggb-grid--sub" />,
        )
      }
      const sStartY = Math.ceil(minY / sub) * sub
      for (let y = sStartY; y <= maxY; y += sub) {
        if (Math.abs(y / unit - Math.round(y / unit)) < 1e-9) continue
        const s = toScreen(v(0, y))
        gridEls.push(
          <line key={`gsy${y.toFixed(4)}`} x1={0} y1={s.y} x2={VW} y2={s.y} className="ggb-grid ggb-grid--sub" />,
        )
      }
    }
    const startX = Math.ceil(minX / unit) * unit
    for (let x = startX; x <= maxX; x += unit) {
      const s = toScreen(v(x, 0))
      gridEls.push(<line key={`gx${x.toFixed(4)}`} x1={s.x} y1={0} x2={s.x} y2={VH} className="ggb-grid" />)
    }
    const startY = Math.ceil(minY / unit) * unit
    for (let y = startY; y <= maxY; y += unit) {
      const s = toScreen(v(0, y))
      gridEls.push(<line key={`gy${y.toFixed(4)}`} x1={0} y1={s.y} x2={VW} y2={s.y} className="ggb-grid" />)
    }
  }

  const tickEls: React.ReactNode[] = []
  if (axes) {
    const y0 = toScreen(v(0, 0)).y
    const x0 = toScreen(v(0, 0)).x
    /* تیک‌های ریز محور روی زیرگام‌ها، بدون برچسب */
    if (subUnit * scale >= 10) {
      const sx0 = Math.ceil(minX / subUnit) * subUnit
      for (let x = sx0; x <= maxX; x += subUnit) {
        if (Math.abs(x / unit - Math.round(x / unit)) < 1e-9) continue
        const s = toScreen(v(x, 0))
        tickEls.push(
          <line
            key={`tsx${x.toFixed(4)}`}
            x1={s.x}
            y1={y0 - 2.5}
            x2={s.x}
            y2={y0 + 2.5}
            className="ggb-tick ggb-tick--sub"
          />,
        )
      }
      const sy0 = Math.ceil(minY / subUnit) * subUnit
      for (let y = sy0; y <= maxY; y += subUnit) {
        if (Math.abs(y / unit - Math.round(y / unit)) < 1e-9) continue
        const s = toScreen(v(0, y))
        tickEls.push(
          <line
            key={`tsy${y.toFixed(4)}`}
            x1={x0 - 2.5}
            y1={s.y}
            x2={x0 + 2.5}
            y2={s.y}
            className="ggb-tick ggb-tick--sub"
          />,
        )
      }
    }
    const startX = Math.ceil(minX / unit) * unit
    for (let x = startX; x <= maxX; x += unit) {
      if (Math.abs(x) < unit / 2) continue
      const s = toScreen(v(x, 0))
      tickEls.push(
        <g key={`tx${x.toFixed(4)}`}>
          <line x1={s.x} y1={y0 - 4} x2={s.x} y2={y0 + 4} className="ggb-tick" />
          <text x={s.x} y={y0 + 17} className="ggb-ticklabel" textAnchor="middle">
            {faTick(x, unit, scale)}
          </text>
        </g>,
      )
    }
    const startY = Math.ceil(minY / unit) * unit
    for (let y = startY; y <= maxY; y += unit) {
      if (Math.abs(y) < unit / 2) continue
      const s = toScreen(v(0, y))
      tickEls.push(
        <g key={`ty${y.toFixed(4)}`}>
          <line x1={x0 - 4} y1={s.y} x2={x0 + 4} y2={s.y} className="ggb-tick" />
          <text x={x0 - 8} y={s.y + 4} className="ggb-ticklabel" textAnchor="end">
            {faTick(y, unit, scale)}
          </text>
        </g>,
      )
    }
  }

  /* برچسب نقطه‌ها: هر برچسب به سمتی می‌رود که روی نقطه‌های دیگر نیفتد */
  const pointEntries = Object.entries(ev.points)
  const labelOffsets = new Map<string, Vec>()
  {
    const obstacles = pointEntries.map(([id, p]) => ({ id, at: toScreen(p.at) }))
    for (const [id, p] of pointEntries) {
      const s = toScreen(p.at)
      const others = obstacles.filter((o) => o.id !== id).map((o) => ({ at: o.at, r: 9 }))
      const anchor = labelAnchor(s, others, 14)
      labelOffsets.set(id, { x: anchor.x - s.x, y: anchor.y - s.y })
    }
  }

  const t = toolOf(tool)
  const pending = state.picks.map((id) => ev.points[id]?.label ?? scene.entities.find((e) => e.id === id)?.label ?? '?')

  return (
    <div className={`ggb ${className}`.trim()}>
      <div className="ggb__tools" role="toolbar" aria-label="ابزارها" aria-orientation="vertical">
        {TOOL_ORDER.map((id) => {
          const info = toolOf(id)
          const active = tool === id
          return (
            <button
              key={id}
              type="button"
              className={`ggb__tool${active ? ' ggb__tool--on' : ''}`}
              aria-pressed={active}
              aria-label={info.label}
              title={`${info.label} — ${info.hint}`}
              onClick={() => {
                onTool(id)
                onState({ tool: id, picks: [] })
                onSelect(null)
              }}
            >
              <ToolIcon d={info.icon} />
            </button>
          )
        })}
      </div>

      <div className="ggb__stage">
        <svg
          ref={svgRef}
          className={`ggb__svg${space || pan ? ' ggb__svg--pan' : ''}${fit === 'fill' ? ' ggb__svg--fill' : ''}`}
          viewBox={`0 0 ${VW} ${VH}`}
          preserveAspectRatio={fit === 'fill' ? 'xMidYMid meet' : undefined}
          role="application"
          aria-label={`بوم هندسه، ابزار ${t.label}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerLeave={() => {
            endPointer()
            setHover({ point: null, object: null, at: null })
            onCursor?.(null)
          }}
          onWheel={onWheel}
          onContextMenu={(e) => e.preventDefault()}
          tabIndex={0}
        >
          <defs>
            <marker
              id="ggb-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="ggb-arrowfill" />
            </marker>
            <marker
              id="ggb-arrow-a"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="ggb-arrowfill ggb-arrowfill--teal" />
            </marker>
            <marker
              id="ggb-arrow-g"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="ggb-arrowfill ggb-arrowfill--gray" />
            </marker>
            <marker
              id="ggb-arrow-o"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="ggb-arrowfill ggb-arrowfill--orange" />
            </marker>
            <marker
              id="ggb-arrow-p"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="ggb-arrowfill ggb-arrowfill--purple" />
            </marker>
          </defs>

          {gridEls}

          {axes && (
            <g className="ggb-axes">
              <line x1={0} y1={toScreen(v(0, 0)).y} x2={VW} y2={toScreen(v(0, 0)).y} />
              <line x1={toScreen(v(0, 0)).x} y1={0} x2={toScreen(v(0, 0)).x} y2={VH} />
              <path d={`M${VW},${toScreen(v(0, 0)).y} l-9,-4.5 v9 z`} className="ggb-axishead" />
              <path d={`M${toScreen(v(0, 0)).x},0 l-4.5,9 h9 z`} className="ggb-axishead" />
              <text x={VW - 12} y={toScreen(v(0, 0)).y - 8} className="ggb-axisname" textAnchor="end">
                x
              </text>
              <text x={toScreen(v(0, 0)).x + 8} y={14} className="ggb-axisname">
                y
              </text>
              {tickEls}
            </g>
          )}

          {/* ── اشیا ── */}
          {ev.objects
            .filter((o) => !o.style?.hidden)
            .map((o) => {
              const color = COLOR_VAR[o.style?.color ?? defaultColor(o.spec.kind)]
              const sel = selected === o.id
              const arrowKind = o.spec.kind === 'ray' || o.spec.kind === 'vector'
              const mk = arrowKind ? markerFor(o.style?.color ?? defaultColor(o.spec.kind), o.style?.dashed) : undefined

              if (o.spec.kind === 'measure' || o.kind === 'measure') {
                /* برچسب اندازه با آفست جابه‌جا می‌شود و خودش قابل درگ است */
                const stored = getOffset(scene, o.id)
                const base = anchorOfMeasure(o)
                const at = toScreen(v(base.x + (stored?.dx ?? 0), base.y + (stored?.dy ?? 0)))
                const isAngle = o.spec.kind === 'measure' && o.spec.m.kind === 'angle'
                const startLabelDrag = (e: ReactPointerEvent<SVGElement>) => {
                  e.stopPropagation()
                  onSelect(o.id)
                  setLabelDrag({
                    id: o.id,
                    startWorld: toWorld(e.clientX, e.clientY),
                    startOffset: stored ?? { dx: 0, dy: 0 },
                  })
                }
                return (
                  <g key={o.id} className="ggb-measure" onClick={() => onSelect(o.id)}>
                    {isAngle && (
                      <AngleArc
                        m={(o.spec as { m: MeasureSpec }).m as { a: Id; b: Id; c: Id }}
                        pts={ev.points}
                        toScreen={toScreen}
                        color={color}
                      />
                    )}
                    {!isAngle && (
                      <line
                        x1={toScreen(base).x - 12}
                        y1={toScreen(base).y}
                        x2={toScreen(base).x + 12}
                        y2={toScreen(base).y}
                        className="ggb-measure-tick"
                        stroke={color}
                      />
                    )}
                    <g
                      className="ggb-measure-label"
                      onPointerDown={startLabelDrag}
                      style={{ cursor: 'grab', pointerEvents: 'all' }}
                    >
                      <text x={at.x} y={at.y - 8} textAnchor="middle" className="ggb-measure-text" fill={color}>
                        {o.value}
                      </text>
                    </g>
                  </g>
                )
              }

              if (o.spec.kind === 'text') {
                const at = toScreen(o.path[0]?.[0] ?? v(0, 0))
                return (
                  <text
                    key={o.id}
                    x={at.x + (o.spec.offset?.x ?? 8)}
                    y={at.y + (o.spec.offset?.y ?? -8)}
                    className="ggb-text"
                  >
                    {o.spec.text}
                  </text>
                )
              }

              return (
                <g key={o.id} className={sel ? 'ggb-obj ggb-obj--sel' : 'ggb-obj'} onClick={() => onSelect(o.id)}>
                  {o.path.map((pts, i) => {
                    if (pts.length < 2) return null
                    const d = pts
                      .map((p, j) => `${j === 0 ? 'M' : 'L'}${toScreen(p).x.toFixed(2)},${toScreen(p).y.toFixed(2)}`)
                      .join(' ')
                    const closed = o.spec.kind === 'polygon' || o.spec.kind === 'circle' || o.spec.kind === 'ellipse'
                    return (
                      <path
                        key={i}
                        d={closed ? `${d} Z` : d}
                        className="ggb-stroke"
                        stroke={color}
                        strokeWidth={o.style?.thickness ?? (sel ? STROKE.selected : STROKE.normal)}
                        strokeOpacity={o.style?.opacity ?? 1}
                        strokeDasharray={o.style?.dashed ? DASH.dashed : undefined}
                        fill={o.spec.kind === 'polygon' ? color : 'none'}
                        fillOpacity={o.spec.kind === 'polygon' ? (o.style?.fill ?? FILL_ALPHA) : 0}
                        markerEnd={mk}
                        style={{ pointerEvents: 'stroke' }}
                      />
                    )
                  })}
                  {labels && o.style?.labelVisible !== false && (
                    <text
                      x={objLabelAt(o.path).x}
                      y={objLabelAt(o.path).y}
                      className="ggb-objlabel"
                      fill={color}
                      textAnchor="middle"
                    >
                      {o.label}
                    </text>
                  )}
                </g>
              )
            })}

          {marquee && (
            <rect
              x={Math.min(toScreen(marquee.from).x, toScreen(marquee.to).x)}
              y={Math.min(toScreen(marquee.from).y, toScreen(marquee.to).y)}
              width={Math.abs(toScreen(marquee.from).x - toScreen(marquee.to).x)}
              height={Math.abs(toScreen(marquee.from).y - toScreen(marquee.to).y)}
              className="ggb-marquee"
            />
          )}

          {/* ── نقطه‌ها ── */}
          {Object.entries(ev.points).map(([id, p]) => {
            const s = toScreen(p.at)
            const sel = selected === id
            const hot = hover.point === id
            return (
              <g key={id} className="ggb-point">
                {(sel || hot) && <circle cx={s.x} cy={s.y} r={11} className="ggb-halo" />}
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={5}
                  className={`ggb-dot${p.free ? ' ggb-dot--free' : ''}${sel ? ' ggb-dot--sel' : ''}`}
                  stroke={COLOR_VAR[pointColor(scene, id)]}
                  onPointerDown={(e) => {
                    if (tool === 'move' && p.free && !space) {
                      e.stopPropagation()
                      const raw = toWorld(e.clientX, e.clientY)
                      setDrag({ id, dx: raw.x - p.at.x, dy: raw.y - p.at.y })
                      onSelect(id)
                    }
                  }}
                />
                {labels && (
                  <text
                    x={s.x + (labelOffsets.get(id)?.x ?? 9)}
                    y={s.y + (labelOffsets.get(id)?.y ?? -9) + 4}
                    className="ggb-label"
                    textAnchor={labelAnchor2(labelOffsets.get(id))}
                  >
                    {p.label}
                  </text>
                )}
              </g>
            )
          })}

          {/* نشانگر انتخاب ابزار */}
          {hover.at && tool !== 'move' && (
            <g className="ggb-snap">
              <circle cx={toScreen(hover.at).x} cy={toScreen(hover.at).y} r={6} />
              <text x={toScreen(hover.at).x + 10} y={toScreen(hover.at).y + 18} className="ggb-snap-label">
                ({fmtNum(Math.round(hover.at.x * 100) / 100)}, {fmtNum(Math.round(hover.at.y * 100) / 100)})
              </text>
            </g>
          )}
        </svg>

        <div className="ggb__hint" aria-live="polite">
          <span className="ggb__hint-tool">{t.label}</span>
          <span>{t.hint}</span>
          {pending.length > 0 && <span className="ggb__hint-picks">انتخاب‌شده: {pending.join('، ')}</span>}
        </div>

        <div className="ggb__zoom">
          <button
            type="button"
            onClick={() => setView({ ...view, k: Math.min(12, view.k * 1.25) })}
            aria-label="بزرگ‌نمایی"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setView({ ...view, k: Math.max(0.06, view.k / 1.25) })}
            aria-label="کوچک‌نمایی"
          >
            −
          </button>
          <button type="button" className="ggb__reset" onClick={() => setView({ x: 0, y: 0, k: 1 })}>
            ⌂
          </button>
        </div>
      </div>
    </div>
  )
}

/** ترتیب ابزارها، شبیه نوار کنار بوم. */
const TOOL_ORDER: ToolId[] = [
  'move',
  'point',
  'segment',
  'line',
  'ray',
  'vector',
  'circle',
  'circleRadius',
  'polygon',
  'midpoint',
  'intersect',
  'perpendicular',
  'parallel',
  'angle',
  'distance',
  'reflect',
  'rotate',
  'bisector',
  'circumcircle',
  'incircle',
  'eulerline',
  'text',
  'pointOn',
  'delete',
]

/** جهت متن بر اساس آفست برچسب، تا متن از نقطه «دور» شود. */
function labelAnchor2(off?: Vec): 'start' | 'middle' | 'end' {
  if (!off) return 'start'
  if (Math.abs(off.x) < 3) return 'middle'
  return off.x > 0 ? 'start' : 'end'
}

/** جای برچسب شیء، در دستگاه ریاضی؛ آفست عمود بر مسیر است. */
function objLabelAt(path: Vec[][]): Vec {
  const off = objectLabelAnchor(path)
  const pts = path[0] ?? []
  const base = pts[Math.floor(pts.length / 2)] ?? v(0, 0)
  return { x: base.x + off.x, y: base.y + off.y }
}

/**
 * برچسب درجه‌بندی محور.
 *
 * دو تصمیم: رقم فارسی (هماهنگ با بقیهٔ سایت) و حذف برچسب‌هایی که با
 * زوم روی هم می‌افتند — همان کاری که نرم‌افزار هندسه خودکار می‌کند.
 */
function faTick(x: number, unit: number, scale: number): string {
  const width = unit * scale
  const idx = Math.round(x / unit)
  if (width < 26 && Math.abs(idx) % 2 === 1) return ''
  const r = Math.round(x * 1e6) / 1e6
  const digits = unit < 0.1 ? 2 : unit < 1 ? 1 : 0
  return r.toLocaleString('fa-IR', { maximumFractionDigits: digits, useGrouping: false })
}

function ToolIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" width="18" height="18">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function defaultColor(kind: string): Color {
  if (kind === 'function') return 'purple'
  if (kind === 'perpendicular') return 'orange'
  if (kind === 'parallel') return 'purple'
  if (
    kind === 'circle' ||
    kind === 'ellipse' ||
    kind === 'parabola' ||
    kind === 'hyperbola' ||
    kind === 'function' ||
    kind === 'conic'
  )
    return 'muted'
  if (kind === 'text' || kind === 'measure') return 'accent'
  return 'brand'
}

function pointColor(scene: Scene, id: string): Color {
  const e = scene.entities.find((x) => x.id === id)
  const c = e?.style?.color
  if (c) return c
  if (e?.point && e.point.kind !== 'free') return 'orange'
  return 'brand'
}

function markerFor(color: Color, dashed?: boolean): string | undefined {
  if (dashed) return undefined
  if (color === 'accent') return 'url(#ggb-arrow-a)'
  if (color === 'muted') return 'url(#ggb-arrow-g)'
  if (color === 'orange') return 'url(#ggb-arrow-o)'
  if (color === 'purple') return 'url(#ggb-arrow-p)'
  return 'url(#ggb-arrow)'
}

/**
 * کمان زاویه، مثل نرم‌افزارهای هندسه: کمان بین دو بازو با شعاع ثابت روی
 * صفحه، و برای زاویهٔ راست یک مربع کوچک. زاویه‌های برابر هم‌اندازه یک
 * نشانهٔ تیک می‌گیرند (مثل همان رسم کتاب).
 */
function AngleArc({
  m,
  pts,
  toScreen,
  color,
}: {
  m: { a: Id; b: Id; c: Id }
  pts: Record<Id, { at: Vec }>
  toScreen: (p: Vec) => Vec
  color: string
}) {
  const A = pts[m.a]?.at
  const B = pts[m.b]?.at
  const C = pts[m.c]?.at
  if (!A || !B || !C) return null
  const v1 = { x: A.x - B.x, y: A.y - B.y }
  const v2 = { x: C.x - B.x, y: C.y - B.y }
  const l1 = Math.hypot(v1.x, v1.y) || 1
  const l2 = Math.hypot(v2.x, v2.y) || 1
  const a1 = Math.atan2(-v1.y, v1.x)
  const a2 = Math.atan2(-v2.y, v2.x)
  let delta = a2 - a1
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  const c = toScreen(B)
  const r = 26
  const s1 = toScreen({ x: B.x + (v1.x / l1) * 0.35, y: B.y + (v1.y / l1) * 0.35 })
  const s2 = toScreen({ x: B.x + (v2.x / l2) * 0.35, y: B.y + (v2.y / l2) * 0.35 })
  const along = (s: Vec, d: number) => {
    const dx = s.x - c.x
    const dy = s.y - c.y
    const l = Math.hypot(dx, dy) || 1
    return { x: c.x + (dx / l) * d, y: c.y + (dy / l) * d }
  }
  const p1 = along(s1, r)
  const p2 = along(s2, r)
  const isRight = Math.abs(Math.abs(delta) - Math.PI / 2) < 0.02

  if (isRight) {
    const q1 = along(s1, 13)
    const q2 = along(s2, 13)
    const corner = { x: q1.x + q2.x - c.x, y: q1.y + q2.y - c.y }
    return (
      <path
        d={`M${q1.x.toFixed(1)},${q1.y.toFixed(1)} L${corner.x.toFixed(1)},${corner.y.toFixed(1)} L${q2.x.toFixed(1)},${q2.y.toFixed(1)}`}
        className="ggb-angle"
        stroke={color}
      />
    )
  }

  const sweep = delta < 0 ? 1 : 0
  const large = Math.abs(delta) > Math.PI ? 1 : 0
  const d = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} A${r},${r} 0 ${large} ${sweep} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  const mid = a1 - delta / 2
  const tick = {
    x: c.x + Math.cos(mid) * (r - 4),
    y: c.y + Math.sin(mid) * (r - 4),
  }
  return (
    <g>
      <path d={d} className="ggb-angle" stroke={color} />
      <line
        x1={tick.x - Math.cos(mid + Math.PI / 2) * 4}
        y1={tick.y - Math.sin(mid + Math.PI / 2) * 4}
        x2={tick.x + Math.cos(mid + Math.PI / 2) * 4}
        y2={tick.y + Math.sin(mid + Math.PI / 2) * 4}
        stroke={color}
        strokeWidth={1.4}
      />
    </g>
  )
}

function fmtNum(n: number): string {
  const rounded = Math.abs(n) < 1e-9 ? 0 : Math.round(n * 100) / 100
  return rounded.toLocaleString('fa-IR', { maximumFractionDigits: 2 })
}

/** فاصله تا یک نقطه، برای نمایش در پنل. */
export function distanceTo(p: Vec, q: Vec): number {
  return dist(p, q)
}

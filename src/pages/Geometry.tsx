import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Banner, Card, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'

/**
 * محیط هندسی تعاملی — دستور متنی → شکل.
 * مسئلهٔ امنیت: هیچ دستور JavaScript اجرا نمی‌شود. فقط چند «فرمان مجاز» با
 * گرامر ساده تفسیر می‌شوند. این همان اصلی است که در بند ۶ خواسته شده.
 */

type Pt = { x: number; y: number }

type Obj =
  | { kind: 'point'; id: string; p: Pt; label: string }
  | { kind: 'segment'; id: string; a: string; b: string }
  | { kind: 'circle'; id: string; c: string; r: number }
  | { kind: 'polygon'; id: string; pts: string[] }
  | { kind: 'midpoint'; id: string; a: string; b: string; p: Pt }
  | { kind: 'perpendicular'; id: string; a: string; b: string; lineId: string }

const GRAMMAR_HELP = [
  { cmd: 'A = point(2, 3)', desc: 'نقطه با مختصات' },
  { cmd: 'AB = segment(A, B)', desc: 'پاره‌خط بین دو نقطه' },
  { cmd: 'C = midpoint(A, B)', desc: 'وسط دو نقطه' },
  { cmd: 'd = circle(A, 3)', desc: 'دایره با مرکز A و شعاع ۳' },
  { cmd: 'ABC = polygon(A, B, C)', desc: 'چندضلعی با رأس‌ها' },
  { cmd: 'clear', desc: 'پاک کردن صفحه' },
]

function parseNumber(s: string): number | null {
  const n = Number(s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))
  return Number.isFinite(n) ? n : null
}

function evaluate(src: string, objs: Obj[]): { ok: boolean; objs: Obj[]; errors: string[] } {
  const state = [...objs]
  const errors: string[] = []
  const lines = src
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean)

  const find = (id: string) => state.find((o) => o.id === id)
  const ptOf = (id: string): Pt | null => {
    const o = find(id)
    if (!o) return null
    if (o.kind === 'point') return o.p
    if (o.kind === 'midpoint') return o.p
    return null
  }

  for (const line of lines) {
    if (/^clear$/i.test(line)) {
      state.length = 0
      continue
    }
    const m = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*([a-zA-Z]+)\s*\(([^)]*)\)\s*$/)
    if (!m) {
      errors.push(`«${line}» با گرامر مجاز هم‌خوان نیست. نمونه: A = point(2, 3)`)
      continue
    }
    const [, id, fn, argsRaw] = m
    const args = argsRaw.split(',').map((a) => a.trim()).filter((a) => a.length > 0)
    const lower = fn.toLowerCase()

    if (lower === 'point') {
      if (args.length !== 2) {
        errors.push(`point به دو مختصات نیاز دارد: ${line}`)
        continue
      }
      const x = parseNumber(args[0])
      const y = parseNumber(args[1])
      if (x === null || y === null) {
        errors.push(`مختصات نامعتبر در: ${line}`)
        continue
      }
      state.push({ kind: 'point', id, p: { x, y }, label: id })
    } else if (lower === 'segment') {
      if (args.length !== 2 || !ptOf(args[0]) || !ptOf(args[1])) {
        errors.push(`segment به دو نقطهٔ تعریف‌شده نیاز دارد: ${line}`)
        continue
      }
      state.push({ kind: 'segment', id, a: args[0], b: args[1] })
    } else if (lower === 'midpoint') {
      const p1 = ptOf(args[0])
      const p2 = ptOf(args[1])
      if (!p1 || !p2) {
        errors.push(`midpoint به دو نقطهٔ تعریف‌شده نیاز دارد: ${line}`)
        continue
      }
      state.push({ kind: 'midpoint', id, a: args[0], b: args[1], p: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } })
    } else if (lower === 'circle') {
      const c = ptOf(args[0])
      const r = parseNumber(args[1] ?? '')
      if (!c || r === null || r <= 0) {
        errors.push(`circle به یک نقطهٔ مرکز و شعاع مثبت نیاز دارد: ${line}`)
        continue
      }
      state.push({ kind: 'circle', id, c: args[0], r })
    } else if (lower === 'polygon') {
      if (args.length < 3 || args.some((a) => !ptOf(a))) {
        errors.push(`polygon به دست‌کم سه نقطهٔ تعریف‌شده نیاز دارد: ${line}`)
        continue
      }
      state.push({ kind: 'polygon', id, pts: args })
    } else {
      errors.push(`فرمان «${fn}» مجاز نیست. فقط point، segment، midpoint، circle و polygon پشتیبانی می‌شوند.`)
    }
  }
  return { ok: errors.length === 0, objs: state, errors }
}

export default function Geometry() {
  const [text, setText] = useState('A = point(-3, -2)\nB = point(3, -2)\nC = point(3, 3)\nAB = segment(A, B)\nBC = segment(B, C)\nCA = segment(C, A)\nM = midpoint(A, C)\nd = circle(M, 3)')
  const [objs, setObjs] = useState<Obj[]>(() => evaluate('A = point(-3, -2)\nB = point(3, -2)\nC = point(3, 3)\nAB = segment(A, B)\nBC = segment(B, C)\nCA = segment(C, A)\nM = midpoint(A, C)\nd = circle(M, 3)', []).objs)
  const [errors, setErrors] = useState<string[]>([])
  const [view, setView] = useState({ cx: 0, cy: 0, scale: 34 })
  const svgRef = useRef<SVGSVGElement>(null)

  const W = 620
  const H = 420
  const toScreen = (p: Pt) => ({ x: W / 2 + (p.x - view.cx) * view.scale, y: H / 2 - (p.y - view.cy) * view.scale })

  const measurements = useMemo(() => {
    const pts = new Map(objs.filter((o) => o.kind === 'point' || o.kind === 'midpoint').map((o) => [o.id, (o as Extract<Obj, { p: Pt }>).p]))
    return objs
      .filter((o) => o.kind === 'segment')
      .map((o) => {
        const s = o as Extract<Obj, { kind: 'segment' }>
        const p1 = pts.get(s.a)
        const p2 = pts.get(s.b)
        if (!p1 || !p2) return null
        return { id: s.id, len: Math.hypot(p2.x - p1.x, p2.y - p1.y), mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } }
      })
      .filter((x): x is { id: string; len: number; mid: Pt } => x !== null)
  }, [objs])

  const apply = () => {
    const r = evaluate(text, [])
    setObjs(r.objs)
    setErrors(r.errors)
  }

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    setView((v) => ({ ...v, scale: Math.max(8, Math.min(140, v.scale * (e.deltaY > 0 ? 0.92 : 1.08))) }))
  }

  const downloadSvg = () => {
    const svg = svgRef.current
    if (!svg) return
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'geometry.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  const describe = (cmd: string) => setText((t) => (t.endsWith('\n') || t === '' ? t + cmd : t + '\n' + cmd))

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="محیط هندسی تعاملی"
        desc="شکل را با متن بساز یا ویرایش کن. دستورها با یک گرامر بسته و امن تفسیر می‌شوند — هیچ کد اجرایی از متن ورودی اجرا نمی‌شود."
        badge={<Status value="آزمایشی" title="فرمان‌های پایه فعال‌اند. هم‌ارزی کامل با GeoGebra هدف بلندمدت است، نه ادعای فعلی." />}
        actions={
          <button className="btn btn-outline btn-sm" onClick={downloadSvg}>
            دانلود SVG
          </button>
        }
      />

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(300px,380px)', alignItems: 'start' }}>
        <Card>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            style={{ width: '100%', display: 'block', touchAction: 'none', background: 'var(--bg-elev)', borderRadius: 12 }}
            onWheel={onWheel}
            role="img"
            aria-label="صفحهٔ هندسی"
          >
            {/* شبکه */}
            {Array.from({ length: 21 }).map((_, i) => {
              const x = W / 2 + (i - 10) * view.scale
              const y = H / 2 + (i - 10) * view.scale
              return (
                <g key={i}>
                  <line x1={x} y1="0" x2={x} y2={H} stroke="var(--border)" strokeWidth="0.7" />
                  <line x1="0" y1={y} x2={W} y2={y} stroke="var(--border)" strokeWidth="0.7" />
                </g>
              )
            })}
            <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="var(--text-muted)" strokeWidth="1.4" />
            <line x1={W / 2} y1="0" x2={W / 2} y2={H} stroke="var(--text-muted)" strokeWidth="1.4" />

            {objs.map((o) => {
              if (o.kind === 'polygon') {
                const pts = o.pts.map((p) => {
                  const po = objs.find((x) => x.id === p) as Extract<Obj, { p: Pt }> | undefined
                  return po ? toScreen(po.p) : null
                })
                if (pts.some((p) => !p)) return null
                return (
                  <polygon
                    key={o.id}
                    points={pts.map((p) => `${p!.x},${p!.y}`).join(' ')}
                    fill="rgba(99,102,241,0.12)"
                    stroke="#4f46e5"
                    strokeWidth="2"
                  />
                )
              }
              return null
            })}
            {objs.map((o) => {
              if (o.kind === 'circle') {
                const c = objs.find((x) => x.id === o.c) as Extract<Obj, { p: Pt }> | undefined
                if (!c) return null
                const s = toScreen(c.p)
                return <circle key={o.id} cx={s.x} cy={s.y} r={o.r * view.scale} fill="none" stroke="#14b8a6" strokeWidth="2" strokeDasharray="6 4" />
              }
              return null
            })}
            {objs.map((o) => {
              if (o.kind === 'segment') {
                const a = objs.find((x) => x.id === o.a) as Extract<Obj, { p: Pt }> | undefined
                const b = objs.find((x) => x.id === o.b) as Extract<Obj, { p: Pt }> | undefined
                if (!a || !b) return null
                const s1 = toScreen(a.p)
                const s2 = toScreen(b.p)
                return <line key={o.id} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y} stroke="#4f46e5" strokeWidth="2.4" />
              }
              return null
            })}
            {objs.map((o) => {
              if (o.kind !== 'point' && o.kind !== 'midpoint') return null
              const s = toScreen(o.p)
              return (
                <g key={o.id}>
                  <circle cx={s.x} cy={s.y} r="5" fill={o.kind === 'midpoint' ? '#f59e0b' : '#e11d48'} />
                  <text x={s.x + 9} y={s.y - 8} fontSize="13" fill="var(--text)" fontWeight="700">
                    {o.id}
                  </text>
                </g>
              )
            })}
            {measurements.map((m) => {
              const s = toScreen(m.mid)
              return (
                <text key={m.id} x={s.x} y={s.y - 6} fontSize="11" fill="#0d9488" textAnchor="middle">
                  {toFa(Number(m.len.toFixed(2)))}
                </text>
              )
            })}
          </svg>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            با چرخ ماوس بزرگ‌نمایی می‌شود. طول پاره‌خط‌ها روی شکل نمایش داده می‌شود.
          </p>
        </Card>

        <div className="stack">
          <Card title="دستورها">
            <div className="field">
              <label htmlFor="geo-input">هر خط یک فرمان</label>
              <textarea id="geo-input" className="input" dir="ltr" style={{ minHeight: 200, fontFamily: 'var(--mono)', fontSize: '0.85rem' }} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
            </div>
            <div className="row">
              <button className="btn btn-primary btn-sm" onClick={apply}>
                رسم / به‌روزرسانی
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setText('')
                  setObjs([])
                  setErrors([])
                }}
              >
                پاک کردن
              </button>
            </div>
            {errors.length > 0 && (
              <div className="feedback no" style={{ marginTop: 10 }} role="alert">
                <strong>فرمان‌های ردشده:</strong>
                <ul style={{ margin: '4px 0 0', paddingInlineStart: 18 }}>
                  {errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card title="فرمان‌های مجاز">
            <ul className="cmd-list">
              {GRAMMAR_HELP.map((g) => (
                <li key={g.cmd}>
                  <button className="cmd-chip" onClick={() => describe(g.cmd)} title="افزودن به متن">
                    <code>{g.cmd}</code>
                  </button>
                  <span className="muted small">{g.desc}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Banner kind="warn" title="دربارهٔ هوش مصنوعی این بخش">
            راهنمای هوش مصنوعی برای ساخت شکل، به اتصال سرویس AI نیاز دارد و فعلاً <strong>فعال نیست</strong>. آنچه کار
            می‌کند، همان گرامر بستهٔ بالا است. برای فعال‌سازی، تابع امن سمت سرور را تنظیم کن (راهنما در README).
            <div style={{ marginTop: 6 }}>
              <Link to="/chat">چت‌یار قاعده‌محور ←</Link>
            </div>
          </Banner>
        </div>
      </div>

      <Card title="اندازه‌گیری‌ها">
        {measurements.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>پاره‌خطی رسم نشده است.</p>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>پاره‌خط</th>
                  <th>طول</th>
                  <th>نقطهٔ میانی</th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((m) => (
                  <tr key={m.id}>
                    <td>{m.id}</td>
                    <td className="math">{toFa(Number(m.len.toFixed(3)))}</td>
                    <td className="math">
                      ({toFa(Number(m.mid.x.toFixed(2)))} ، {toFa(Number(m.mid.y.toFixed(2)))})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

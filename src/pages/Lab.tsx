import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { compileFunction, sample, calculators } from '../lib/mathkit'
import { Card, PageHead, Status, Banner, Tabs } from '../components/ui'
import { toFa } from '../lib/format'

type ActivityId = 'function' | 'circle' | 'triangle' | 'volume' | 'fraction' | 'statistics'

const activities: { id: ActivityId; label: string; icon: string; topic: string; desc: string }[] = [
  { id: 'function', label: 'نمودار تابع', icon: '📈', topic: 'ch6-t1', desc: 'معادله را تغییر بده و شکل خط را ببین' },
  { id: 'circle', label: 'دایره و π', icon: '⭕', topic: 'ch8-t1', desc: 'شعاع را تغییر بده؛ محیط و مساحت را ببین' },
  { id: 'triangle', label: 'مثلث و قضیهٔ فیثاغورس', icon: '📐', topic: 'ch3-t2', desc: 'دو ضلع را بکش و وتر را ببین' },
  { id: 'volume', label: 'حجم استوانه و مخروط', icon: '🥫', topic: 'ch8-t1', desc: 'نسبت یک‌سوم را خودت ببین' },
  { id: 'fraction', label: 'کسرها و درصد', icon: '🍕', topic: 'ch2-t1', desc: 'کسر را تغییر بده و معادل اعشاری و درصدی را ببین' },
  { id: 'statistics', label: 'میانگین و میانه', icon: '📊', topic: 'ch1-t3', desc: 'داده‌ها را عوض کن و اثر داده‌های پرت را ببین' },
]

export default function Lab() {
  const [params, setParams] = useSearchParams()
  const active = (params.get('activity') as ActivityId) || 'function'

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="آزمایشگاه مجازی ریاضی"
        desc="هر تغییر را بلافاصله روی شکل، جدول و نمودار می‌بینی. فعالیت‌ها کاملاً محلی اجرا می‌شوند و به اینترنت نیاز ندارند."
        badge={<Status value="فعال" />}
      />
      <Tabs
        tabs={activities.map((a) => ({ id: a.id, label: `${a.icon} ${a.label}` }))}
        value={active}
        onChange={(v) => setParams({ activity: v })}
      />
      <p className="muted small" style={{ margin: '-6px 0 0' }}>
        {activities.find((a) => a.id === active)?.desc}
      </p>

      {active === 'function' && <FunctionLab />}
      {active === 'circle' && <CircleLab />}
      {active === 'triangle' && <TriangleLab />}
      {active === 'volume' && <VolumeLab />}
      {active === 'fraction' && <FractionLab />}
      {active === 'statistics' && <StatisticsLab />}
    </div>
  )
}

/* ------------------------------- نمودار تابع ------------------------------ */
function FunctionLab() {
  const [expr, setExpr] = useState('x^2 - 4')
  const [showTable, setShowTable] = useState(true)
  const fn = useMemo(() => compileFunction(expr), [expr])
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return
    const dpr = window.devicePixelRatio || 1
    const w = cv.clientWidth
    const h = cv.clientHeight
    cv.width = w * dpr
    cv.height = h * dpr
    const ctx = cv.getContext('2d')
    // اگر مرورگر بوم را پشتیبانی نکند یا بافت از دست برود، صفحه نباید بشکند
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const xmin = -10
    const xmax = 10
    const pts = fn ? sample(fn, xmin, xmax, 400) : []
    const ys = pts.map((p) => p.y).filter((y) => Math.abs(y) < 200)
    const ymin = Math.max(-20, Math.min(-10, ...ys))
    const ymax = Math.min(20, Math.max(10, ...ys))
    const X = (x: number) => ((x - xmin) / (xmax - xmin)) * w
    const Y = (y: number) => h - ((y - ymin) / (ymax - ymin)) * h

    // شبکه
    ctx.strokeStyle = 'rgba(120,130,155,0.18)'
    ctx.lineWidth = 1
    for (let x = xmin; x <= xmax; x++) {
      ctx.beginPath()
      ctx.moveTo(X(x), 0)
      ctx.lineTo(X(x), h)
      ctx.stroke()
    }
    for (let y = Math.ceil(ymin); y <= ymax; y++) {
      ctx.beginPath()
      ctx.moveTo(0, Y(y))
      ctx.lineTo(w, Y(y))
      ctx.stroke()
    }
    // محورها
    ctx.strokeStyle = 'rgba(120,130,155,0.65)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(0, Y(0))
    ctx.lineTo(w, Y(0))
    ctx.moveTo(X(0), 0)
    ctx.lineTo(X(0), h)
    ctx.stroke()
    // برچسب
    ctx.fillStyle = 'rgba(120,130,155,0.9)'
    ctx.font = '11px Vazirmatn, sans-serif'
    for (let x = xmin + 2; x < xmax; x += 2) ctx.fillText(String(x), X(x) + 3, Math.min(h - 3, Y(0) + 13))

    // تابع
    if (pts.length > 1) {
      const grad = ctx.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#6366f1')
      grad.addColorStop(1, '#14b8a6')
      ctx.strokeStyle = grad
      ctx.lineWidth = 2.6
      ctx.beginPath()
      let started = false
      for (const p of pts) {
        if (!Number.isFinite(p.y) || Math.abs(p.y) > 500) {
          started = false
          continue
        }
        const px = X(p.x)
        const py = Y(p.y)
        if (!started) {
          ctx.moveTo(px, py)
          started = true
        } else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
  }, [expr, fn])

  const table = useMemo(() => {
    if (!fn) return []
    return [-3, -2, -1, 0, 1, 2, 3].map((x) => ({ x, y: fn(x) }))
  }, [fn])

  const roots = useMemo(() => (fn ? sample(fn, -10, 10, 2000).filter((p, i, arr) => i > 0 && Math.sign(p.y) !== Math.sign(arr[i - 1].y) && Math.abs(p.y) < 1).slice(0, 4) : []), [fn])

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(280px, 1fr)', alignItems: 'start' }}>
      <Card title="صفحهٔ نمودار">
        <canvas ref={canvasRef} className="plot" style={{ width: '100%', height: 380, display: 'block' }} />
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          محدودهٔ نمایش: x از −۱۰ تا ۱۰. اگر نمودار بیرون کادر رفت، مقیاس خودکار آن را محدود کرده است.
        </p>
      </Card>
      <div className="stack">
        <Card title="تابع را تغییر بده">
          <div className="field">
            <label htmlFor="fn-expr">عبارت f(x)</label>
            <input id="fn-expr" className="input" dir="ltr" value={expr} onChange={(e) => setExpr(e.target.value)} placeholder="x^2 - 4" />
            <span className="hint">پشتیبانی: + − × ÷ ^ ( ) sqrt sin cos tan ln log pi e</span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {['x^2 - 4', '2x + 3', 'sqrt(x)', '1/x', '20 - x^2', 'log(x)'].map((e) => (
              <button key={e} className="chip" onClick={() => setExpr(e)}>
                {e}
              </button>
            ))}
          </div>
          {!fn && <p className="error-text" style={{ marginTop: 8 }}>عبارت را نمی‌توان تفسیر کرد. نحو را بررسی کن.</p>}
        </Card>
        <Card title="جدول مقادیر" actions={<button className="btn btn-sm btn-ghost" onClick={() => setShowTable((v) => !v)}>{showTable ? 'پنهان' : 'نمایش'}</button>}>
          {showTable && (
            <table className="tbl" style={{ minWidth: 0 }}>
              <thead>
                <tr>
                  <th>x</th>
                  <th>f(x)</th>
                </tr>
              </thead>
              <tbody>
                {table.map((r) => (
                  <tr key={r.x}>
                    <td>{toFa(r.x)}</td>
                    <td>{Number.isFinite(r.y) ? toFa(Number(r.y.toFixed(3))) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title="ریشه‌های تقریبی">
          {roots.length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>در بازهٔ نمایش، ریشهٔ واضحی دیده نمی‌شود.</p>
          ) : (
            <p style={{ margin: 0 }}>
              x ≈ {roots.map((r) => toFa(Number(r.x.toFixed(2)))).join(' ، ')}
            </p>
          )}
          <p className="muted small" style={{ margin: '6px 0 0' }}>این مقادیر تقریبی‌اند و از تغییر علامت تابع پیدا شده‌اند.</p>
        </Card>
      </div>
    </div>
  )
}

/* --------------------------------- دایره -------------------------------- */
function CircleLab() {
  const [r, setR] = useState(3)
  const [showSquare, setShowSquare] = useState(false)
  const area = Math.PI * r * r
  const circ = 2 * Math.PI * r
  const sq = 4 * r * r
  const size = 260
  const scale = (size / 2 - 14) / 10

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
      <Card title="شکل">
        <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: 320, display: 'block', margin: 'auto' }} role="img" aria-label="دایره با شعاع انتخابی">
          <circle cx={size / 2} cy={size / 2} r={r * scale} fill="rgba(99,102,241,0.14)" stroke="#4f46e5" strokeWidth="2" />
          {showSquare && <rect x={size / 2 - r * scale} y={size / 2 - r * scale} width={r * scale * 2} height={r * scale * 2} fill="none" stroke="#14b8a6" strokeDasharray="5 4" strokeWidth="2" />}
          <line x1={size / 2} y1={size / 2} x2={size / 2 + r * scale} y2={size / 2} stroke="#e11d48" strokeWidth="2" />
          <text x={size / 2 + (r * scale) / 2} y={size / 2 - 6} textAnchor="middle" fontSize="12" fill="#e11d48">
            r = {toFa(r)}
          </text>
          <circle cx={size / 2} cy={size / 2} r="3" fill="#4f46e5" />
        </svg>
      </Card>
      <div className="stack">
        <Card title="تنظیم شعاع">
          <div className="field">
            <label htmlFor="radius">شعاع: {toFa(r)}</label>
            <input id="radius" type="range" min={1} max={10} step={0.5} value={r} onChange={(e) => setR(Number(e.target.value))} />
          </div>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={showSquare} onChange={(e) => setShowSquare(e.target.checked)} />
            نمایش مربع محیطی (مساحت ۴r²)
          </label>
        </Card>
        <Card title="اندازه‌ها">
          <table className="tbl" style={{ minWidth: 0 }}>
            <tbody>
              <tr>
                <td>محیط (۲πr)</td>
                <td className="math">{toFa(Number(circ.toFixed(3)))}</td>
              </tr>
              <tr>
                <td>مساحت (πr²)</td>
                <td className="math">{toFa(Number(area.toFixed(3)))}</td>
              </tr>
              <tr>
                <td>مساحت مربع محیطی</td>
                <td className="math">{toFa(Number(sq.toFixed(3)))}</td>
              </tr>
              <tr>
                <td>نسبت مساحت دایره به مربع</td>
                <td className="math">π/۴ ≈ {toFa(Number((area / sq).toFixed(4)))}</td>
              </tr>
            </tbody>
          </table>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            نسبت مساحت دایره به مربع محیطی همیشه ثابت و برابر π/۴ است — یعنی مستقل از شعاع.
          </p>
        </Card>
      </div>
    </div>
  )
}

/* -------------------------------- مثلث ---------------------------------- */
function TriangleLab() {
  const [a, setA] = useState(3)
  const [b, setB] = useState(4)
  const c = Math.sqrt(a * a + b * b)
  const scale = 200 / Math.max(a, b, c)

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
      <Card title="مثلث قائم‌الزاویه">
        <svg viewBox="0 0 260 220" style={{ width: '100%', maxWidth: 380, display: 'block', margin: 'auto' }} role="img" aria-label="مثلث قائم الزاویه">
          <polygon points={`40,190 ${40 + a * scale},190 ${40},${190 - b * scale}`} fill="rgba(20,184,166,0.14)" stroke="#0d9488" strokeWidth="2.2" />
          <rect x="40" y={190 - 12} width="12" height="12" fill="none" stroke="#0d9488" strokeWidth="1.5" />
          <text x={40 + (a * scale) / 2} y="206" textAnchor="middle" fontSize="12" fill="#0d9488">a = {toFa(a)}</text>
          <text x="24" y={190 - (b * scale) / 2} textAnchor="middle" fontSize="12" fill="#4f46e5">b = {toFa(b)}</text>
          <text x={40 + (a * scale) / 2 + 20} y={190 - (b * scale) / 2 - 6} fontSize="12" fill="#e11d48">c = {toFa(Number(c.toFixed(2)))}</text>
        </svg>
      </Card>
      <div className="stack">
        <Card title="تغییر اضلاع">
          <div className="field">
            <label htmlFor="ta">ضلع a: {toFa(a)}</label>
            <input id="ta" type="range" min={1} max={8} step={0.5} value={a} onChange={(e) => setA(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="tb">ضلع b: {toFa(b)}</label>
            <input id="tb" type="range" min={1} max={8} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </div>
        </Card>
        <Card title="محاسبهٔ وتر">
          <p className="math" style={{ display: 'block', padding: 8 }}>
            c = √(a² + b²) = √({toFa(a)}² + {toFa(b)}²) = √{toFa(a * a + b * b)} = {toFa(Number(c.toFixed(3)))}
          </p>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            دو برابر کردن هر دو ضلع، وتر را دقیقاً دو برابر می‌کند — این یعنی مثلث‌ها متشابه می‌مانند.
          </p>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------- حجم ------------------------------------ */
function VolumeLab() {
  const [r, setR] = useState(3)
  const [h, setH] = useState(6)
  const cyl = Math.PI * r * r * h
  const cone = cyl / 3
  const maxH = 200
  const scaleH = maxH / 10

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)' }}>
      <Card title="استوانه و مخروط با همان قاعده و ارتفاع">
        <svg viewBox="0 0 320 240" style={{ width: '100%', display: 'block' }} role="img" aria-label="مقایسه استوانه و مخروط">
          {/* استوانه */}
          <g transform="translate(70,20)">
            <ellipse cx="0" cy={h * scaleH} rx={r * 12} ry={r * 4} fill="rgba(79,70,229,0.12)" stroke="#4f46e5" strokeWidth="2" />
            <path d={`M${-r * 12} 0 L${-r * 12} ${h * scaleH} M${r * 12} 0 L${r * 12} ${h * scaleH}`} stroke="#4f46e5" strokeWidth="2" />
            <ellipse cx="0" cy="0" rx={r * 12} ry={r * 4} fill="rgba(79,70,229,0.2)" stroke="#4f46e5" strokeWidth="2" />
            <text x="0" y={h * scaleH + 24} textAnchor="middle" fontSize="12" fill="#4f46e5">استوانه</text>
          </g>
          {/* مخروط */}
          <g transform="translate(230,20)">
            <ellipse cx="0" cy={h * scaleH} rx={r * 12} ry={r * 4} fill="rgba(20,184,166,0.12)" stroke="#0d9488" strokeWidth="2" />
            <path d={`M0 0 L${-r * 12} ${h * scaleH} M0 0 L${r * 12} ${h * scaleH}`} stroke="#0d9488" strokeWidth="2" />
            <text x="0" y={h * scaleH + 24} textAnchor="middle" fontSize="12" fill="#0d9488">مخروط</text>
          </g>
        </svg>
      </Card>
      <div className="stack">
        <Card title="پارامترها">
          <div className="field">
            <label htmlFor="vr">شعاع: {toFa(r)}</label>
            <input id="vr" type="range" min={1} max={6} step={0.5} value={r} onChange={(e) => setR(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="vh">ارتفاع: {toFa(h)}</label>
            <input id="vh" type="range" min={1} max={10} step={0.5} value={h} onChange={(e) => setH(Number(e.target.value))} />
          </div>
        </Card>
        <Card title="حجم‌ها">
          <table className="tbl" style={{ minWidth: 0 }}>
            <tbody>
              <tr>
                <td>حجم استوانه (πr²h)</td>
                <td className="math">{toFa(Number(cyl.toFixed(2)))}</td>
              </tr>
              <tr>
                <td>حجم مخروط (⅓πr²h)</td>
                <td className="math">{toFa(Number(cone.toFixed(2)))}</td>
              </tr>
              <tr>
                <td>نسبت مخروط به استوانه</td>
                <td className="math">{toFa(Number((cone / cyl).toFixed(4)))} = ۱/۳</td>
              </tr>
            </tbody>
          </table>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            مستقل از شعاع و ارتفاع، نسبت همیشه ۱/۳ است. این یکی از نتیجه‌های زیبای هندسهٔ فضایی است.
          </p>
        </Card>
      </div>
    </div>
  )
}

/* -------------------------------- کسر ----------------------------------- */
function FractionLab() {
  const [num, setNum] = useState(3)
  const [den, setDen] = useState(8)
  const [other, setOther] = useState({ n: 1, d: 4 })
  const safeDen = Math.max(1, den)
  const res = calculators.fractions([num, safeDen], [other.n, Math.max(1, other.d)], '+')

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
      <Card title="نمایش کسری">
        <svg viewBox="0 0 260 120" style={{ width: '100%' }} role="img" aria-label="نمایش کسر با قطاع‌ها">
          {Array.from({ length: Math.min(safeDen, 20) }).map((_, i) => {
            const w = 240 / Math.min(safeDen, 20)
            return <rect key={i} x={10 + i * w} y={20} width={w - 2} height={64} rx="4" fill={i < num ? '#4f46e5' : 'var(--bg-soft)'} stroke="var(--border)" />
          })}
          <text x="130" y="108" textAnchor="middle" fontSize="14" fill="var(--text)">
            {toFa(num)}/{toFa(safeDen)} = {toFa(Number((num / safeDen).toFixed(4)))} = {toFa(Number(((num / safeDen) * 100).toFixed(1)))}٪
          </text>
        </svg>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="fnum">صورت: {toFa(num)}</label>
          <input id="fnum" type="range" min={0} max={safeDen} value={Math.min(num, safeDen)} onChange={(e) => setNum(Number(e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="fden">مخرج: {toFa(safeDen)}</label>
          <input
            id="fden"
            type="range"
            min={1}
            max={16}
            value={safeDen}
            onChange={(e) => {
              const v = Number(e.target.value)
              setDen(v)
              setNum((x) => Math.min(x, v))
            }}
          />
        </div>
      </Card>
      <div className="stack">
        <Card title="جمع با کسر دیگر">
          <div className="row" style={{ gap: 10 }}>
            <div className="field" style={{ margin: 0, flex: 1 }}>
              <label htmlFor="on">صورت کسر دوم</label>
              <input id="on" className="input" type="number" min={0} max={16} value={other.n} onChange={(e) => setOther({ ...other, n: Math.max(0, Math.min(16, Number(e.target.value))) })} />
            </div>
            <div className="field" style={{ margin: 0, flex: 1 }}>
              <label htmlFor="od">مخرج کسر دوم</label>
              <input id="od" className="input" type="number" min={1} max={16} value={other.d} onChange={(e) => setOther({ ...other, d: Math.max(1, Math.min(16, Number(e.target.value))) })} />
            </div>
          </div>
          <p className="math" style={{ display: 'block', padding: 10, marginTop: 12 }}>
            {toFa(num)}/{toFa(safeDen)} + {toFa(other.n)}/{toFa(other.d)} = {toFa(res.answer)}
          </p>
          <ol className="solution-steps">
            {res.steps.map((s) => (
              <li key={s.title}>
                <strong>{s.title}: </strong>
                {s.detail} {s.expr && <span className="math">{s.expr}</span>}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------ آمار ------------------------------------ */
function StatisticsLab() {
  const [raw, setRaw] = useState('4, 7, 7, 9, 12, 15, 18')
  const nums = raw
    .split(/[,،\s]+/)
    .map((s) => Number(s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))))
    .filter((n) => Number.isFinite(n))
  const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
  const sorted = [...nums].sort((a, b) => a - b)
  const median = sorted.length
    ? sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : 0
  const freq = new Map<number, number>()
  for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1)
  const mode = [...freq.entries()].sort((a, b) => b[1] - a[1])[0]
  const max = Math.max(1, ...nums)

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
      <Card title="داده‌ها">
        <div className="field">
          <label htmlFor="data">اعداد را با کاما جدا کن</label>
          <textarea id="data" className="input" value={raw} onChange={(e) => setRaw(e.target.value)} dir="ltr" />
          <span className="hint">{toFa(nums.length)} داده معتبر شناسایی شد</span>
        </div>
        <svg viewBox="0 0 300 140" style={{ width: '100%' }} role="img" aria-label="نمودار میله‌ای داده‌ها">
          {nums.map((n, i) => {
            const w = Math.min(36, 280 / Math.max(nums.length, 1))
            const h = (n / max) * 100
            return (
              <g key={i}>
                <rect x={10 + i * w} y={120 - h} width={w - 4} height={h} rx="4" fill={n === mode?.[0] && mode?.[1] > 1 ? '#14b8a6' : '#818cf8'} />
                <text x={10 + i * w + (w - 4) / 2} y={134} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
                  {toFa(n)}
                </text>
              </g>
            )
          })}
        </svg>
      </Card>
      <Card title="شاخص‌ها">
        <table className="tbl" style={{ minWidth: 0 }}>
          <tbody>
            <tr>
              <td>میانگین</td>
              <td className="math">{toFa(Number(mean.toFixed(3)))}</td>
            </tr>
            <tr>
              <td>میانه</td>
              <td className="math">{toFa(median)}</td>
            </tr>
            <tr>
              <td>نما (مود)</td>
              <td className="math">{mode && mode[1] > 1 ? `${toFa(mode[0])} (${toFa(mode[1])} بار)` : 'ندارد'}</td>
            </tr>
            <tr>
              <td>بیشینه / کمینه</td>
              <td className="math">{nums.length ? `${toFa(Math.max(...nums))} / ${toFa(Math.min(...nums))}` : '—'}</td>
            </tr>
          </tbody>
        </table>
        <Banner kind="info" title="اثر دادهٔ پرت">
          یک عدد خیلی بزرگ یا کوچک، میانگین را به‌شدت جابه‌جا می‌کند اما میانه تقریباً مقاوم است. برای همین در داده‌های
          واقعی، هر دو را با هم گزارش می‌کنند.
        </Banner>
      </Card>
    </div>
  )
}

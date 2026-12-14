import { useState } from 'react'
import { calculators, type CalcResult } from '../lib/mathkit'
import { Card, PageHead, Status, Tabs, Banner } from '../components/ui'

type Kind = 'expression' | 'fraction' | 'linear' | 'quadratic' | 'system' | 'radical' | 'gcd' | 'percent' | 'area'

const tabs: { id: Kind; label: string }[] = [
  { id: 'expression', label: 'عبارت' },
  { id: 'fraction', label: 'کسر' },
  { id: 'linear', label: 'معادلهٔ خطی' },
  { id: 'quadratic', label: 'معادلهٔ درجه ۲' },
  { id: 'system', label: 'دستگاه' },
  { id: 'radical', label: 'رادیکال' },
  { id: 'gcd', label: 'ب.م.م و ک.م.م' },
  { id: 'percent', label: 'درصد' },
  { id: 'area', label: 'مساحت و حجم' },
]

export default function Calculators() {
  const [tab, setTab] = useState<Kind>('expression')
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="مجموعهٔ محاسبه‌گرهای ریاضی"
        desc="هر محاسبه‌گر علاوه بر نتیجه، مراحل و مفهوم پشت آن را توضیح می‌دهد. همه محلی و آفلاین کار می‌کنند."
        badge={<Status value="فعال" />}
      />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'expression' && <ExpressionCalc />}
      {tab === 'fraction' && <FractionCalc />}
      {tab === 'linear' && <LinearCalc />}
      {tab === 'quadratic' && <QuadraticCalc />}
      {tab === 'system' && <SystemCalc />}
      {tab === 'radical' && <RadicalCalc />}
      {tab === 'gcd' && <GcdCalc />}
      {tab === 'percent' && <PercentCalc />}
      {tab === 'area' && <AreaCalc />}
    </div>
  )
}

function Result({ r }: { r: CalcResult | null }) {
  if (!r) return null
  if (!r.ok) {
    return (
      <div className="feedback no" role="alert">
        <strong>خطا</strong>
        <p style={{ margin: '4px 0 0' }}>{r.error}</p>
      </div>
    )
  }
  return (
    <div className="calc-result">
      <div className="calc-answer">
        <span className="muted small">پاسخ</span>
        <strong className="math" style={{ fontSize: '1.2rem' }}>
          {r.answer}
        </strong>
      </div>
      {r.concept && <Banner kind="info" title="مفهوم">{r.concept}</Banner>}
      <ol className="solution-steps">
        {r.steps.map((s, i) => (
          <li key={i}>
            <strong>{s.title}: </strong>
            {s.detail}
            {s.expr && (
              <div className="math" style={{ display: 'block', marginTop: 4 }}>
                {s.expr}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

function ExpressionCalc() {
  const [src, setSrc] = useState('(3 + 4) * 2^3 - sqrt(16)')
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="محاسبهٔ عبارت">
      <div className="field">
        <label htmlFor="ex">عبارت ریاضی</label>
        <input id="ex" className="input" dir="ltr" value={src} onChange={(e) => setSrc(e.target.value)} />
        <span className="hint">پشتیبانی: + − × ÷ ^ ( ) sqrt abs sin cos tan ln log pi e</span>
      </div>
      <button className="btn btn-primary" onClick={() => setR(calculators.expression(src))}>
        محاسبه
      </button>
      <Result r={r} />
    </Card>
  )
}

function FractionCalc() {
  const [a, setA] = useState<[number, number]>([3, 4])
  const [b, setB] = useState<[number, number]>([2, 5])
  const [op, setOp] = useState<'+' | '-' | '×' | '÷'>('+')
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="عملیات روی کسرها">
      <div className="row" style={{ gap: 10, alignItems: 'flex-end' }}>
        <NumPair label="کسر اول" value={a} onChange={setA} />
        <select className="input" style={{ width: 70 }} value={op} onChange={(e) => setOp(e.target.value as '+' | '-' | '×' | '÷')} aria-label="عملگر">
          <option>+</option>
          <option>-</option>
          <option>×</option>
          <option>÷</option>
        </select>
        <NumPair label="کسر دوم" value={b} onChange={setB} />
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setR(calculators.fractions(a, b, op))}>
        محاسبه
      </button>
      <Result r={r} />
    </Card>
  )
}

function NumPair({ label, value, onChange }: { label: string; value: [number, number]; onChange: (v: [number, number]) => void }) {
  return (
    <div>
      <span className="small muted">{label}</span>
      <div className="row" style={{ gap: 4 }}>
        <input className="input" style={{ width: 62 }} type="number" value={value[0]} onChange={(e) => onChange([Number(e.target.value), value[1]])} aria-label="صورت" />
        <span>/</span>
        <input className="input" style={{ width: 62 }} type="number" value={value[1]} onChange={(e) => onChange([value[0], Number(e.target.value)])} aria-label="مخرج" />
      </div>
    </div>
  )
}

function LinearCalc() {
  const [src, setSrc] = useState('3x + 5 = 20')
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="حل معادلهٔ خطی">
      <div className="field">
        <label htmlFor="lin">معادله را به شکل ax + b = c بنویس</label>
        <input id="lin" className="input" dir="ltr" value={src} onChange={(e) => setSrc(e.target.value)} />
      </div>
      <button className="btn btn-primary" onClick={() => setR(calculators.linearEquation(src))}>
        حل
      </button>
      <Result r={r} />
    </Card>
  )
}

function QuadraticCalc() {
  const [A, setA] = useState(1)
  const [B, setB] = useState(-5)
  const [C, setC] = useState(6)
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="حل معادلهٔ درجهٔ دوم">
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        {[
          ['a', A, setA],
          ['b', B, setB],
          ['c', C, setC],
        ].map(([lbl, val, set]) => (
          <div className="field" key={String(lbl)} style={{ margin: 0 }}>
            <label htmlFor={`q-${String(lbl)}`}>{String(lbl)}</label>
            <input id={`q-${String(lbl)}`} className="input" style={{ width: 90 }} type="number" value={val as number} onChange={(e) => (set as (n: number) => void)(Number(e.target.value))} />
          </div>
        ))}
      </div>
      <p className="math" style={{ display: 'block', padding: 8, margin: '10px 0' }}>
        {A}x² {B >= 0 ? '+' : '−'} {Math.abs(B)}x {C >= 0 ? '+' : '−'} {Math.abs(C)} = 0
      </p>
      <button className="btn btn-primary" onClick={() => setR(calculators.quadratic(A, B, C))}>
        حل
      </button>
      <Result r={r} />
    </Card>
  )
}

function SystemCalc() {
  const [v, setV] = useState({ a1: 3, b1: 1, c1: 11, a2: 1, b2: -1, c2: 1 })
  const [r, setR] = useState<CalcResult | null>(null)
  const keys = Object.keys(v) as (keyof typeof v)[]
  return (
    <Card title="حل دستگاه دو معادله، دو مجهول">
      <div className="grid grid-2">
        {[0, 1].map((row) => (
          <div key={row} className="row" style={{ gap: 6, alignItems: 'flex-end' }}>
            {['a', 'b', 'c'].map((k) => {
              const key = `${k}${row + 1}` as keyof typeof v
              return (
                <div className="field" key={key} style={{ margin: 0 }}>
                  <label htmlFor={key}>{key}</label>
                  <input id={key} className="input" style={{ width: 68 }} type="number" value={v[key]} onChange={(e) => setV({ ...v, [key]: Number(e.target.value) })} />
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="muted small">قالب: a₁x + b₁y = c₁ و a₂x + b₂y = c₂</p>
      <button className="btn btn-primary" onClick={() => setR(calculators.system(v.a1, v.b1, v.c1, v.a2, v.b2, v.c2))}>
        حل
      </button>
      <Result r={r} />
      <span hidden>{keys.length}</span>
    </Card>
  )
}

function RadicalCalc() {
  const [n, setN] = useState(72)
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="ساده‌سازی رادیکال">
      <div className="field">
        <label htmlFor="rad">عدد زیر رادیکال (√n)</label>
        <input id="rad" className="input" style={{ maxWidth: 200 }} type="number" min={0} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </div>
      <button className="btn btn-primary" onClick={() => setR(calculators.radicalSimplify(n))}>
        ساده کن
      </button>
      <Result r={r} />
    </Card>
  )
}

function GcdCalc() {
  const [a, setA] = useState(36)
  const [b, setB] = useState(48)
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="ب.م.م و ک.م.م">
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="g1">عدد اول</label>
          <input id="g1" className="input" style={{ width: 110 }} type="number" min={1} value={a} onChange={(e) => setA(Number(e.target.value))} />
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="g2">عدد دوم</label>
          <input id="g2" className="input" style={{ width: 110 }} type="number" min={1} value={b} onChange={(e) => setB(Number(e.target.value))} />
        </div>
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setR(calculators.gcdLcm(a, b))}>
        محاسبه
      </button>
      <Result r={r} />
    </Card>
  )
}

function PercentCalc() {
  const [part, setPart] = useState(15)
  const [whole, setWhole] = useState(60)
  const [r, setR] = useState<CalcResult | null>(null)
  return (
    <Card title="درصد">
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="p1">بخش</label>
          <input id="p1" className="input" style={{ width: 110 }} type="number" value={part} onChange={(e) => setPart(Number(e.target.value))} />
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="p2">کل</label>
          <input id="p2" className="input" style={{ width: 110 }} type="number" value={whole} onChange={(e) => setWhole(Number(e.target.value))} />
        </div>
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setR(calculators.percent(part, whole))}>
        محاسبه
      </button>
      <Result r={r} />
    </Card>
  )
}

function AreaCalc() {
  const [kind, setKind] = useState<'مستطیل' | 'دایره' | 'مثلث' | 'استوانه' | 'مخروط' | 'هرم'>('مستطیل')
  const [a, setA] = useState(4)
  const [b, setB] = useState(6)
  const [r, setR] = useState<CalcResult | null>(null)
  const labels: Record<string, [string, string]> = {
    'مستطیل': ['طول', 'عرض'],
    'دایره': ['شعاع', '(بی‌اثر)'],
    'مثلث': ['قاعده', 'ارتفاع'],
    'استوانه': ['شعاع', 'ارتفاع'],
    'مخروط': ['شعاع', 'ارتفاع'],
    'هرم': ['مساحت قاعده', 'ارتفاع'],
  }
  return (
    <Card title="مساحت و حجم">
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="k">شکل</label>
          <select id="k" className="input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            {Object.keys(labels).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="a1">{labels[kind][0]}</label>
          <input id="a1" className="input" style={{ width: 100 }} type="number" value={a} onChange={(e) => setA(Number(e.target.value))} />
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="a2">{kind === 'دایره' ? '—' : labels[kind][1]}</label>
          <input id="a2" className="input" style={{ width: 100 }} type="number" value={b} disabled={kind === 'دایره'} onChange={(e) => setB(Number(e.target.value))} />
        </div>
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setR(calculators.area(kind, a, kind === 'دایره' ? 0 : b))}>
        محاسبه
      </button>
      <Result r={r} />
    </Card>
  )
}

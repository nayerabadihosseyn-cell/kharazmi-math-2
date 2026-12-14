import { useState } from 'react'
import { Breadcrumb, Card, Empty, Tabs } from '../components/Surfaces'
import { Button } from '../components/Button'
import { RichText } from '../components/RichText'
import { TextInput } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { calcDivisibility, calcFraction, calcLinear, calcPercent, calcRadical } from '../lib/calc'
import type { CalcResult } from '../lib/calc'
import './calculators.css'

type CalcKey = 'fraction' | 'percent' | 'linear' | 'radical' | 'divisibility'

/** فهرست محاسبه‌گرها — منبع واحد، تا هر جای دیگر (مثل خانه) عدد واقعی نشان دهد. */
export const TABS = [
  { id: 'fraction', label: 'کسر' },
  { id: 'percent', label: 'درصد' },
  { id: 'linear', label: 'معادلهٔ خطی' },
  { id: 'radical', label: 'رادیکال' },
  { id: 'divisibility', label: 'بخش‌پذیری' },
]

export function Calculators() {
  const [tab, setTab] = useState<CalcKey>('fraction')

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'محاسبه‌گر' }]} />

      <div className="page-head">
        <div>
          <h1>محاسبه‌گر مرحله‌دار</h1>
          <p>
            این ابزارها فقط جواب نمی‌دهند؛ هر گام را با دلیلش نشان می‌دهند تا بتوانی همان مسیر را در برگهٔ خودت بازتولید
            کنی. ارقام فارسی و لاتین هر دو پذیرفته می‌شوند.
          </p>
        </div>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={(v) => setTab(v as CalcKey)} label="انتخاب محاسبه‌گر" panelId="calc" />

      <div role="tabpanel" id={`calc-${tab}`} aria-labelledby={`calc-tab-${tab}`} tabIndex={0} className="calc-panel">
        {tab === 'fraction' && <FractionCalc />}
        {tab === 'percent' && <PercentCalc />}
        {tab === 'linear' && <LinearCalc />}
        {tab === 'radical' && <RadicalCalc />}
        {tab === 'divisibility' && <DivisibilityCalc />}
      </div>
    </div>
  )
}

/* ───────────────────────── اجزای مشترک ───────────────────────── */

function StepsView({ result }: { result: CalcResult }) {
  if (!result.ok) {
    return (
      <div className="calc-error" role="alert">
        <strong>⚠ ورودی درست نیست: </strong>
        {result.error}
      </div>
    )
  }
  if (result.steps.length === 0) {
    return <Empty title="هیچ گامی برای نمایش نیست">ورودی را کامل کنید.</Empty>
  }
  return (
    <div className="steps">
      <ol className="steps__list">
        {result.steps.map((s, i) => (
          <li key={i} className="step">
            <span className="step__n" aria-hidden="true">
              {toFaDigits(i + 1)}
            </span>
            <div className="step__body">
              <p className="step__title">{s.title}</p>
              <p className="step__detail">
                <RichText text={s.detail} />
              </p>
              {s.result && <p className="step__result math">{s.result}</p>}
            </div>
          </li>
        ))}
      </ol>
      {result.answer && (
        <p className="calc-answer">
          <span className="calc-answer__tag">پاسخ</span>
          <span className="math calc-answer__value">{result.answer}</span>
        </p>
      )}
    </div>
  )
}

function Field4({
  labels,
  values,
  onChange,
}: {
  labels: string[]
  values: string[]
  onChange: (i: number, v: string) => void
}) {
  return (
    <div className="calc-grid">
      {labels.map((l, i) => (
        <TextInput
          key={l}
          label={l}
          value={values[i]}
          onChange={(e) => onChange(i, e.target.value)}
          inputMode="numeric"
          ltr
        />
      ))}
    </div>
  )
}

/* ═══════════════════════ ۱. کسر ═══════════════════════ */

function FractionCalc() {
  const [vals, setVals] = useState(['3', '4', '1', '6'])
  const [op, setOp] = useState<'+' | '−' | '×' | '÷'>('+')
  const [res, setRes] = useState<CalcResult>(() => calcFraction('3', '4', '1', '6', '+'))

  function run() {
    setRes(calcFraction(vals[0], vals[1], vals[2], vals[3], op))
  }

  return (
    <Card title="محاسبهٔ کسر" subtitle={`${vals[0]}/${vals[1]} ${op} ${vals[2]}/${vals[3]}`}>
      <Field4
        labels={['صورت ۱', 'مخرج ۱', 'صورت ۲', 'مخرج ۲']}
        values={vals}
        onChange={(i, v) => setVals(vals.map((x, j) => (j === i ? v : x)))}
      />
      <div className="calc-actions">
        <div className="row" role="group" aria-label="عمل">
          {(['+', '−', '×', '÷'] as const).map((o) => (
            <button
              key={o}
              type="button"
              className={`chip${op === o ? ' chip--active' : ''}`}
              aria-pressed={op === o}
              onClick={() => setOp(o)}
            >
              {o}
            </button>
          ))}
        </div>
        <Button onClick={run}>حل گام‌به‌گام</Button>
      </div>
      <StepsView result={res} />
    </Card>
  )
}

/* ═══════════════════════ ۲. درصد ═══════════════════════ */

function PercentCalc() {
  const [mode, setMode] = useState<'of' | 'what-percent' | 'change'>('of')
  const [a, setA] = useState('25')
  const [b, setB] = useState('80')
  const [res, setRes] = useState<CalcResult | null>(null)

  const labels: Record<typeof mode, [string, string]> = {
    of: ['درصد', 'مقدار کل'],
    'what-percent': ['مقدار جزو', 'مقدار کل'],
    change: ['مقدار اولیه', 'مقدار جدید'],
  }

  return (
    <Card title="درصد" subtitle="سه حالت: درصد از یک عدد، چند درصد است، و درصد تغییر">
      <div className="row" role="group" aria-label="حالت درصد">
        {(
          [
            ['of', 'چند درصد از یک عدد'],
            ['what-percent', 'چند درصد است'],
            ['change', 'درصد تغییر'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            className={`chip${mode === v ? ' chip--active' : ''}`}
            aria-pressed={mode === v}
            onClick={() => {
              setMode(v)
              setRes(null)
            }}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="calc-grid">
        <TextInput label={labels[mode][0]} value={a} onChange={(e) => setA(e.target.value)} inputMode="numeric" ltr />
        <TextInput label={labels[mode][1]} value={b} onChange={(e) => setB(e.target.value)} inputMode="numeric" ltr />
      </div>

      <div className="calc-actions">
        <Button onClick={() => setRes(calcPercent(a, b, mode))}>حل گام‌به‌گام</Button>
      </div>
      {res && <StepsView result={res} />}
    </Card>
  )
}

/* ═══════════════════════ ۳. معادلهٔ خطی ═══════════════════════ */

function LinearCalc() {
  const [vals, setVals] = useState(['2', '3', '1', '-1'])
  const [res, setRes] = useState<CalcResult | null>(null)

  return (
    <Card title="معادلهٔ خطی" subtitle={`${vals[0]}x + ${vals[1]} = ${vals[2]}x + ${vals[3]}`}>
      <p className="text-sm text-muted calc-hint">
        ضریب‌ها را بنویس. برای معادلهٔ <span className="math">3x − 5 = 7</span> وارد کن:{' '}
        <span className="math">a=3, b=−5, c=0, d=7</span> (چون طرف راست x ندارد، c صفر است).
      </p>
      <Field4
        labels={['ضریب x در طرف چپ (a)', 'عدد ثابت طرف چپ (b)', 'ضریب x در طرف راست (c)', 'عدد ثابت طرف راست (d)']}
        values={vals}
        onChange={(i, v) => setVals(vals.map((x, j) => (j === i ? v : x)))}
      />
      <div className="calc-actions">
        <Button onClick={() => setRes(calcLinear(vals[0], vals[1], vals[2], vals[3]))}>حل گام‌به‌گام</Button>
      </div>
      {res && <StepsView result={res} />}
    </Card>
  )
}

/* ═══════════════════════ ۴. رادیکال ═══════════════════════ */

function RadicalCalc() {
  const [v, setV] = useState('72')
  const [res, setRes] = useState<CalcResult | null>(null)

  return (
    <Card title="ساده‌سازی رادیکال" subtitle="مثلاً √72 → 6√2">
      <div className="calc-grid">
        <TextInput
          label="عدد زیر رادیکال"
          value={v}
          onChange={(e) => setV(e.target.value)}
          inputMode="numeric"
          ltr
          hint="می‌توانی 72 یا √72 بنویسی."
        />
      </div>
      <div className="calc-actions">
        <Button onClick={() => setRes(calcRadical(v))}>ساده کن گام‌به‌گام</Button>
      </div>
      {res && <StepsView result={res} />}
    </Card>
  )
}

/* ═══════════════════════ ۵. بخش‌پذیری ═══════════════════════ */

function DivisibilityCalc() {
  const [v, setV] = useState('36')
  const [res, setRes] = useState<CalcResult | null>(null)

  return (
    <Card title="بخش‌پذیری و اول‌بودن" subtitle="مقسوم‌علیه‌ها و تشخیص عدد اول">
      <div className="calc-grid">
        <TextInput label="عدد" value={v} onChange={(e) => setV(e.target.value)} inputMode="numeric" ltr />
      </div>
      <div className="calc-actions">
        <Button onClick={() => setRes(calcDivisibility(v))}>بررسی</Button>
      </div>
      {res && <StepsView result={res} />}
    </Card>
  )
}

import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { FigureView } from '../components/Figure'
import { TextArea } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { LAB_PRESETS, SCRIPT_HELP, parseGeometry } from '../lib/geometryScript'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── آزمایشگاه ریاضی ───────────────────
 * سه بخش، همه واقعی و بدون سرور:
 *
 *   ۱) آزمایشگاه هندسی — شکل را با متن درخواست می‌کنی و با SVG رسم می‌شود.
 *      هیچ eval و هیچ کد تولیدشده‌ای اجرا نمی‌شود؛ فقط گرامر بستهٔ
 *      `lib/geometryScript.ts`.
 *   ۲) کاوش مجموعه‌ها — اجتماع/اشتراک/تفاضل با پارامتر زنده.
 *   ۳) کاوش رادیکال — رادیکال و اعشار متناوب با تغییر زنده.
 *
 * وضعیت: فعال (بدون سرور). راهنمای هوش مصنوعی برای رسم، در نسخهٔ فعلی
 * قاعده‌محور است و به مدل زبانی وصل نیست — این را صریح می‌نویسیم.
 * ────────────────────────────────────────────────────────
 */

type Tab = 'geometry' | 'sets' | 'radicals'

const TABS: { id: Tab; label: string }[] = [
  { id: 'geometry', label: 'هندسهٔ تعاملی' },
  { id: 'sets', label: 'مجموعه‌ها' },
  { id: 'radicals', label: 'رادیکال' },
]

export function Lab() {
  const [tab, setTab] = useState<Tab>('geometry')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمایشگاه' }]} />
      <div className="page-head">
        <div>
          <h1>آزمایشگاه ریاضی</h1>
          <p>
            تغییر بده و اثرش را ببین. سه کارگاه: رسم هندسه با دستور متنی، کاوش مجموعه‌ها، و کاوش رادیکال و اعشار. همهٔ
            محاسبه‌ها همین‌جا در مرورگر انجام می‌شوند و هیچ داده‌ای جایی فرستاده نمی‌شود.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="کارگاه آزمایشگاه" panelId="lab" />

      {tab === 'geometry' && <GeometryLab />}
      {tab === 'sets' && <SetLab />}
      {tab === 'radicals' && <RadicalLab />}
    </div>
  )
}

/* ═══════════════════════ ۱) هندسه ═══════════════════════ */

function GeometryLab() {
  const [script, setScript] = useStored(STORAGE.lab, LAB_PRESETS[0].script)
  const [showHelp, setShowHelp] = useState(false)

  const result = useMemo(() => parseGeometry(script), [script])

  return (
    <div className="lab-grid">
      <Card title="دستورهای رسم" subtitle="هر خط یک دستور؛ خط‌های ناشناخته با پیام روشن گزارش می‌شوند">
        <TextArea
          label="متن دستور"
          hint="مثال: مثلث A B C — بعد: عمود از A به B C"
          ltr
          rows={8}
          value={script}
          onChange={(e) => setScript(e.target.value)}
        />

        <div className="lab-presets">
          <span className="text-xs text-muted">نمونه‌های آماده:</span>
          {LAB_PRESETS.map((p) => (
            <button key={p.title} type="button" className="chip" onClick={() => setScript(p.script)}>
              {p.title}
            </button>
          ))}
        </div>

        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => setShowHelp((v) => !v)} aria-expanded={showHelp}>
            {showHelp ? 'بستن راهنمای دستورها' : 'راهنمای دستورها'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScript('')}>
            پاک‌کردن
          </Button>
        </div>

        {showHelp && (
          <table className="lab-help">
            <caption className="sr-only">فهرست دستورهای پشتیبانی‌شده</caption>
            <thead>
              <tr>
                <th scope="col">دستور</th>
                <th scope="col">معنی</th>
              </tr>
            </thead>
            <tbody>
              {SCRIPT_HELP.map((h) => (
                <tr key={h.syntax}>
                  <td>
                    <code className="math">{h.syntax}</code>
                  </td>
                  <td>{h.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card
        title="شکل رسم‌شده"
        actions={
          <Badge tone={result.errors.length ? 'warn' : 'ok'}>
            {toFaDigits(result.understood.length)} دستور اجرا شد
          </Badge>
        }
      >
        {result.figure.shapes.length === 0 ? (
          <Empty icon="✏️" title="هنوز چیزی رسم نشده">
            یک دستور بنویس یا یکی از نمونه‌های آماده را بزن.
          </Empty>
        ) : (
          <FigureView figure={result.figure} />
        )}

        {result.understood.length > 0 && (
          <details className="lab-log">
            <summary>چه چیزی رسم شد؟</summary>
            <ul>
              {result.understood.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          </details>
        )}

        {result.errors.length > 0 && (
          <div className="lab-errors" role="alert">
            <p className="lab-errors__title">این خط‌ها اجرا نشدند:</p>
            <ul>
              {result.errors.map((e) => (
                <li key={e.line}>
                  خط {toFaDigits(e.line)}: <code className="math">{e.text}</code> — {e.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  )
}

/* ═══════════════════════ ۲) مجموعه‌ها ═══════════════════════ */

function SetLab() {
  const [aMax, setAMax] = useState(8)
  const [bMax, setBMax] = useState(8)
  const [mode, setMode] = useState<'union' | 'intersection' | 'a-b' | 'symdiff'>('union')

  const A = useMemo(() => Array.from({ length: aMax }, (_, i) => i + 1), [aMax])
  const B = useMemo(() => Array.from({ length: bMax }, (_, i) => i + 5), [bMax])

  const result = useMemo(() => {
    const inB = new Set(B)
    const inA = new Set(A)
    switch (mode) {
      case 'union':
        return Array.from(new Set([...A, ...B])).sort((x, y) => x - y)
      case 'intersection':
        return A.filter((x) => inB.has(x))
      case 'a-b':
        return A.filter((x) => !inB.has(x))
      case 'symdiff':
        return [...A.filter((x) => !inB.has(x)), ...B.filter((x) => !inA.has(x))].sort((x, y) => x - y)
    }
  }, [A, B, mode])

  const label: Record<typeof mode, string> = {
    union: 'A ∪ B',
    intersection: 'A ∩ B',
    'a-b': 'A − B',
    symdiff: '(A − B) ∪ (B − A)',
  }

  return (
    <div className="lab-grid">
      <Card title="پارامترها" subtitle="دو مجموعه را با دامنهٔ متفاوت بساز و عمل را عوض کن">
        <label className="lab-range">
          <span>مجموعهٔ A = اعداد طبیعی تا {toFaDigits(aMax)}</span>
          <input
            type="range"
            min={1}
            max={12}
            value={aMax}
            aria-label="بزرگ‌ترین عضو A"
            onChange={(e) => setAMax(Number(e.target.value))}
          />
        </label>
        <label className="lab-range">
          <span>مجموعهٔ B = اعداد از ۵ تا {toFaDigits(bMax + 4)}</span>
          <input
            type="range"
            min={1}
            max={12}
            value={bMax}
            aria-label="بزرگ‌ترین عضو B"
            onChange={(e) => setBMax(Number(e.target.value))}
          />
        </label>

        <div className="lab-modes" role="group" aria-label="عملیات">
          {(Object.keys(label) as (keyof typeof label)[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`chip${mode === m ? ' chip--active' : ''}`}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              <span className="math">{label[m]}</span>
            </button>
          ))}
        </div>

        <p className="text-sm text-muted">
          <span className="math">A</span> = {aMax ? `{1, …, ${aMax}}` : '∅'} · <span className="math">B</span> ={' '}
          {`{5, …, ${bMax + 4}}`}
        </p>
      </Card>

      <Card title="نتیجه" subtitle="هر تغییر، فوراً در نتیجه و در نمودار دیده می‌شود">
        <p className="lab-result">
          <span className="math">
            {label[mode]} = {'{'}
            {result.join(', ') || ''}
            {'}'}
          </span>
        </p>
        <p className="text-sm text-muted">
          اندازه:{' '}
          <span className="math">
            |{label[mode]}| = {toFaDigits(result.length)}
          </span>
        </p>
        <div className="lab-bars">
          <Bar title="A" value={A.length} max={Math.max(A.length, B.length, 1)} tone="brand" />
          <Bar title="B" value={B.length} max={Math.max(A.length, B.length, 1)} tone="brand" />
          <Bar title={label[mode]} value={result.length} max={Math.max(A.length, B.length, 1)} tone="accent" />
        </div>
        <p className="text-xs text-muted">
          جمع اندازه‌ها منهای اشتراک همیشه برابر اندازهٔ اجتماع است. با تغییر اسلایدرها می‌توانی این رابطه را خودت امتحان
          کنی.
        </p>
      </Card>
    </div>
  )
}

function Bar({ title, value, max, tone }: { title: string; value: number; max: number; tone: 'brand' | 'accent' }) {
  const pct = Math.round((value / max) * 100)
  return (
    <div className="lab-bar">
      <span className="lab-bar__title">{title}</span>
      <div className="lab-bar__track">
        <div className={`lab-bar__fill lab-bar__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="lab-bar__value">{toFaDigits(value)}</span>
    </div>
  )
}

/* ═══════════════════════ ۳) رادیکال ═══════════════════════ */

function RadicalLab() {
  const [n, setN] = useState(48)
  const simplified = useMemo(() => {
    let outside = 1
    let inside = n
    for (let i = 2; i * i <= inside; i++) {
      while (inside % (i * i) === 0) {
        inside /= i * i
        outside *= i
      }
    }
    return { outside, inside }
  }, [n])

  const [num, setNum] = useState(11)
  const decimals = useMemo(() => {
    // تقسیم کسری: ارقام اعشاری num/13 تا ۱۲ رقم، برای دیدن دورهٔ تکرار
    const digits: number[] = []
    let rest = num % 13
    for (let i = 0; i < 12; i++) {
      rest *= 10
      digits.push(Math.floor(rest / 13))
      rest = rest % 13
    }
    return digits
  }, [num])

  return (
    <div className="lab-grid">
      <Card title="ساده‌سازی رادیکال" subtitle="با اسلایدر، عدد زیر رادیکال را عوض کن">
        <label className="lab-range">
          <span>
            عدد زیر رادیکال: <span className="math">{toFaDigits(n)}</span>
          </span>
          <input
            type="range"
            min={2}
            max={200}
            value={n}
            aria-label="عدد زیر رادیکال"
            onChange={(e) => setN(Number(e.target.value))}
          />
        </label>
        <p className="lab-result">
          <span className="math">√{n}</span> ={' '}
          <span className="math">
            {simplified.inside === 1 ? `${simplified.outside}` : `${simplified.outside}√${simplified.inside}`}
          </span>
        </p>
        <p className="text-sm text-muted">
          هر بار که یک مربع کامل از زیر رادیکال بیرون می‌آید، ضریب بیرون بزرگ‌تر می‌شود. اگر{' '}
          <span className="math">√{n}</span> گویا باشد (یعنی زیر رادیکال مربع کامل باشد)، ضریب بیرون در ۱ ضرب می‌شود و
          رادیکال محو می‌شود.
        </p>
        <p className="text-xs text-muted">
          بررسی:{' '}
          <span className="math">
            ({simplified.outside})² × {simplified.inside} = {simplified.outside ** 2 * simplified.inside}
          </span>
        </p>
      </Card>

      <Card title="اعشار متناوب" subtitle="کسری با مخرج ۱۳ و صورت متغیر؛ دورهٔ تکرار را ببین">
        <label className="lab-range">
          <span>
            صورت کسر: <span className="math">{toFaDigits(num)}/13</span>
          </span>
          <input
            type="range"
            min={1}
            max={12}
            value={num}
            aria-label="صورت کسر"
            onChange={(e) => setNum(Number(e.target.value))}
          />
        </label>
        <p className="lab-result math">
          {toFaDigits(num)}/13 = 0.{decimals.join('')}…
        </p>
        <div className="lab-digits" aria-label="ارقام اعشاری">
          {decimals.map((d, i) => (
            <span key={i} className="lab-digit">
              {toFaDigits(d)}
            </span>
          ))}
        </div>
        <p className="text-xs text-muted">
          مخرج ۱۳ دورهٔ تکرار ۶ رقمی دارد؛ هر صورتی که انتخاب کنی، الگو خودش را تکرار می‌کند. این یعنی عدد گویاست، حتی
          وقتی اعشارش تمام نمی‌شود.
        </p>
        <RichText text="اگر اعشار تکرار نشود و تمام هم نشود، عدد گنگ است — مثل $√2$." />
      </Card>
    </div>
  )
}

export function LabLink() {
  return <ButtonLink to="/lab">آزمایشگاه</ButtonLink>
}

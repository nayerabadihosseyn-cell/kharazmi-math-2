import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { GeoBoard } from '../components/GeoBoard'
import type { Tool } from '../components/GeoBoard'
import { TextArea } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { buildPresets, measurements, resolve } from '../lib/geometry'
import type { Scene } from '../lib/geometry'
import { parseGeometry } from '../lib/geometryScript'
import { FigureView } from '../components/Figure'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── آزمایشگاه ریاضی ───────────────────
 * تختهٔ هندسهٔ پویا: نقطه‌های آزاد را می‌کشی، اجزای وابسته (وسط، ارتفاع،
 * مرکز دایرهٔ محیطی، تصویر تقارن) خودشان به‌روز می‌شوند و اندازه‌ها زنده
 * خوانده می‌شوند. ابزار ترسیم، زوم و پن هم در بوم هست.
 *
 * اگر بخواهی شکل را با متن بسازی، «دستور متنی» با همان مفسر بسته و بدون
 * eval کار می‌کند و خروجی‌اش با بازبین شکل‌ها سنجیده می‌شود.
 * ────────────────────────────────────────────────────────
 */

type Tab = 'board' | 'script' | 'sets' | 'radicals'

export function Lab() {
  const [tab, setTab] = useState<Tab>('board')
  const [presets] = useState(() => buildPresets())

  const tabs: { id: Tab; label: string }[] = [
    { id: 'board', label: 'بوم هندسهٔ پویا' },
    { id: 'script', label: 'دستور متنی' },
    { id: 'sets', label: 'کاوش مجموعه‌ها' },
    { id: 'radicals', label: 'رادیکال' },
  ]

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمایشگاه' }]} />
      <div className="page-head">
        <div>
          <h1>آزمایشگاه ریاضی</h1>
          <p>
            شکل را بساز، رأسش را بکش و ببین چه چیزی ثابت می‌ماند. این بوم نقطه‌های وابسته را واقعاً محاسبه می‌کند: وسط
            ضلع، پای ارتفاع، نیمساز، مرکز دایرهٔ محیطی و تصویر تقارن، همه با حرکت دادن رأس دوباره ساخته می‌شوند.
            اندازه‌ها هم زنده‌اند.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="کارگاه‌های آزمایشگاه" panelId="lab" />
      {tab === 'board' && <DynamicBoard presets={presets} />}
      {tab === 'script' && <ScriptLab />}
      {tab === 'sets' && <SetLab />}
      {tab === 'radicals' && <RadicalLab />}
    </div>
  )
}

/* ═══════════════════════ بوم پویا ═══════════════════════ */

const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: 'move', label: 'جابه‌جایی', key: 'V' },
  { id: 'point', label: 'نقطه', key: 'P' },
  { id: 'segment', label: 'پاره‌خط', key: 'S' },
  { id: 'circle', label: 'دایره', key: 'C' },
  { id: 'angle', label: 'زاویه', key: 'A' },
  { id: 'label', label: 'برچسب', key: 'L' },
  { id: 'delete', label: 'حذف', key: 'D' },
]

function DynamicBoard({ presets }: { presets: ReturnType<typeof buildPresets> }) {
  const [activeId, setActiveId] = useState(presets[0]?.id ?? '')
  const active = presets.find((p) => p.id === activeId) ?? presets[0]
  const [scene, setScene] = useState<Scene>(active.scene)
  const [tool, setTool] = useState<Tool>('move')
  const [grid, setGrid] = useState(true)
  const [measuresOn, setMeasuresOn] = useState(true)

  const res = useMemo(() => resolve(scene), [scene])
  const list = useMemo(() => measurements(scene, res), [scene, res])

  function loadPreset(id: string) {
    const p = presets.find((x) => x.id === id)
    if (!p) return
    setActiveId(id)
    setScene(p.scene)
    setTool('move')
  }

  return (
    <div className="lab-board-grid">
      <Card title="بوم" subtitle={active.note}>
        <div className="geo-tools" role="toolbar" aria-label="ابزارهای ترسیم">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip${tool === t.id ? ' chip--active' : ''}`}
              aria-pressed={tool === t.id}
              onClick={() => setTool(t.id)}
              title={`${t.label} (${t.key})`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="geo-toggles">
          <label>
            <input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> شبکه
          </label>
          <label>
            <input type="checkbox" checked={measuresOn} onChange={(e) => setMeasuresOn(e.target.checked)} /> اندازه‌ها
          </label>
          <Button variant="ghost" size="sm" onClick={() => loadPreset(activeId)}>
            بازگشت به شکل اولیه
          </Button>
        </div>

        <GeoBoard scene={scene} onChange={setScene} tool={tool} showGrid={grid} showMeasures={measuresOn} />
      </Card>

      <div className="stack">
        <Card title="شکل‌های آماده" subtitle="هر کدام یک مفهوم کتاب را زنده نشان می‌دهد">
          <ul className="preset-list">
            {presets.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`preset${p.id === activeId ? ' preset--active' : ''}`}
                  onClick={() => loadPreset(p.id)}
                  aria-pressed={p.id === activeId}
                >
                  <span className="preset__title">{p.title}</span>
                  <span className="text-xs text-muted">{p.topic}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="اندازه‌های زنده"
          actions={<Badge tone="info">{toFaDigits(list.length)}</Badge>}
          subtitle="با هر حرکت، این عددها دوباره حساب می‌شوند"
        >
          {list.length === 0 ? (
            <Empty icon="📐" title="اندازه‌ای برای نمایش نیست">
              با ابزار پاره‌خط یا دایره یک جزء بساز.
            </Empty>
          ) : (
            <table className="measure-table">
              <caption className="sr-only">اندازه‌های شکل</caption>
              <thead>
                <tr>
                  <th scope="col">جزء</th>
                  <th scope="col">مقدار</th>
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id}>
                    <td>{m.label}</td>
                    <td className="math">{m.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="text-xs text-muted">
            عددها با حداکثر دو رقم اعشار، به ارقام فارسی. واحد: پیکسل بوم؛ در حالت عادی یک واحد = یک پیکسل.
          </p>
        </Card>

        <Card title="چه چیزی را امتحان کنی؟">
          <ol className="rules-list">
            <li>در «وسط ضلع و میانه»، رأس A را بکش و ببین زاویه‌ها چطور تغییر می‌کنند و مجموعشان چه می‌شود.</li>
            <li>در «هم‌نهشتی ض‌ض‌ض»، یک رأس را جابه‌جا کن؛ برابری تیک‌دارها را زیر سؤال ببر.</li>
            <li>در «قضیهٔ تالس»، گوشهٔ قائمه را بکش؛ ببین زاویهٔ مقابل قطر همیشه ۹۰ درجه می‌ماند.</li>
            <li>ابزار «دایره» را بردار، مرکز و یک نقطه را بزن، بعد مرکز را بکش.</li>
          </ol>
        </Card>
      </div>
    </div>
  )
}

/* ═══════════════════════ دستور متنی ═══════════════════════ */

const SCRIPT_SAMPLE = 'مثلث A B C\nوسط B C را D بنام\nپاره خط A D\nعمود از A به B C'

function ScriptLab() {
  const [script, setScript] = useStored(STORAGE.lab, SCRIPT_SAMPLE)
  const [help, setHelp] = useState(false)
  const result = useMemo(() => parseGeometry(script), [script])

  return (
    <div className="lab-grid">
      <Card title="متن دستور" subtitle="هر خط یک دستور؛ خط ناشناخته با پیام روشن گزارش می‌شود">
        <TextArea label="دستور" ltr rows={8} value={script} onChange={(e) => setScript(e.target.value)} />
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => setHelp((v) => !v)} aria-expanded={help}>
            {help ? 'بستن راهنما' : 'راهنمای دستورها'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScript(SCRIPT_SAMPLE)}>
            نمونه
          </Button>
        </div>
        {help && (
          <ul className="script-help">
            <li>
              <code className="math">مثلث A B C</code> — سه رأس
            </li>
            <li>
              <code className="math">چهارضلعی A B C D</code>
            </li>
            <li>
              <code className="math">وسط B C را M بنام</code>
            </li>
            <li>
              <code className="math">عمود از A به B C</code>
            </li>
            <li>
              <code className="math">نیمساز A به B C</code>
            </li>
            <li>
              <code className="math">دایره O با شعاع 80</code>
            </li>
            <li>
              <code className="math">تیک A B</code> — علامت برابری
            </li>
            <li>
              <code className="math">زاویه در A بین B و C</code>
            </li>
          </ul>
        )}
        <p className="text-xs text-muted">
          این حالت برای نوشتن سریع شکل است؛ برای کشیدن و تغییر زنده، تب «بوم هندسهٔ پویا» را ببین.
        </p>
      </Card>

      <Card
        title="شکل"
        actions={
          <Badge tone={result.errors.length ? 'warn' : 'ok'}>{toFaDigits(result.understood.length)} دستور</Badge>
        }
      >
        {result.figure.shapes.length === 0 ? (
          <Empty icon="✏️" title="هنوز دستوری اجرا نشده" />
        ) : (
          <FigureView figure={result.figure} />
        )}
        {result.errors.length > 0 && (
          <ul className="script-errors" role="alert">
            {result.errors.map((e) => (
              <li key={e.line}>
                خط {toFaDigits(e.line)}: {e.message}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

/* ═══════════════════════ مجموعه‌ها ═══════════════════════ */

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
      <Card title="پارامترها" subtitle="دو مجموعه بساز و عمل را عوض کن">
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
          <span className="math">A</span> = {'{1, …, '}
          {aMax}
          {'}'} · <span className="math">B</span> = {'{5, …, '}
          {bMax + 4}
          {'}'}
        </p>
      </Card>

      <Card title="نتیجه" subtitle="هر تغییر فوراً در نتیجه دیده می‌شود">
        <p className="lab-result">
          <span className="math">
            {label[mode]} = {'{'}
            {result.join(', ')}
            {'}'}
          </span>
        </p>
        <p className="text-sm text-muted">
          اندازه:{' '}
          <span className="math">
            |{label[mode]}| = {toFaDigits(result.length)}
          </span>
        </p>
        <p className="text-xs text-muted">
          رابطهٔ همیشگی: اندازهٔ اجتماع = اندازهٔ A + اندازهٔ B − اندازهٔ اشتراک. با جابه‌جا کردن اسلایدرها خودت امتحان کن.
        </p>
      </Card>
    </div>
  )
}

/* ═══════════════════════ رادیکال ═══════════════════════ */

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
      <Card title="ساده‌سازی رادیکال" subtitle="عدد زیر رادیکال را عوض کن">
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
          هر مربع کاملی که از زیر رادیکال بیرون بیاید، ضریب بیرون را بزرگ‌تر می‌کند. بررسی:{' '}
          <span className="math">
            ({simplified.outside})² × {simplified.inside} = {simplified.outside ** 2 * simplified.inside}
          </span>
        </p>
      </Card>

      <Card title="اعشار متناوب" subtitle="کسری با مخرج ۱۳">
        <label className="lab-range">
          <span>
            صورت: <span className="math">{toFaDigits(num)}/13</span>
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
        <RichText text="مخرج ۱۳ دورهٔ تکرار دارد، پس عدد گویاست. اگر اعشار نه تمام شود و نه تکرار، عدد گنگ است — مثل $√2$." />
      </Card>
    </div>
  )
}

export function LabLink() {
  return <ButtonLink to="/lab">آزمایشگاه</ButtonLink>
}

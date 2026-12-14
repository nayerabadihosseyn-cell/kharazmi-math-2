import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Breadcrumb, Card, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { GgbCanvas } from '../components/GgbCanvas'
import { TextInput } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { SCRIPT_PRESETS, runCommand, runScript } from '../lib/geo/commands'
import { evaluateScene, emptyScene, moveSlider } from '../lib/geo/scene'
import type { Entity, Scene } from '../lib/geo/scene'
import type { ToolId, ToolState } from '../lib/geo/tools'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── آزمایشگاه ───────────────────
 * یک کارگاه هندسه در سه بخش: نوار ابزار کنار بوم، پنل اشیا در سمت
 * چپ (مثل پنال جبر)، و ورودی دستور در پایین.
 *
 * همهٔ ساخت‌ها یا با کلیک روی بوم انجام می‌شوند (tools.ts) یا با
 * دستور (commands.ts)؛ هر دو یک مدل مشترک (scene.ts) را تغییر می‌دهند.
 * ────────────────────────────────────────────────
 */

type Tab = 'board' | 'sets' | 'radicals'

export function Lab() {
  const [tab, setTab] = useState<Tab>('board')
  const tabs: { id: Tab; label: string }[] = [
    { id: 'board', label: 'کارگاه هندسه' },
    { id: 'sets', label: 'کاوش مجموعه‌ها' },
    { id: 'radicals', label: 'رادیکال و اعشار' },
  ]
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمایشگاه' }]} />
      <div className="page-head">
        <div>
          <h1>آزمایشگاه هندسه</h1>
          <p>
            با ابزارها رسم کن یا دستور بنویس. هر چیزی که بسازی وابسته می‌ماند: رأس را بکش، وسط و تقاطع و تصویر و
            اندازه‌ها خودشان به‌روز می‌شوند.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="کارگاه‌های آزمایشگاه" panelId="lab" />
      {tab === 'board' && <Board />}
      {tab === 'sets' && <SetLab />}
      {tab === 'radicals' && <RadicalLab />}
    </div>
  )
}

/* ═══════════════════════ کارگاه ═══════════════════════ */

const STORAGE_FILES = `${STORAGE.lab}:files`
type SavedFile = { name: string; at: string; scene: Scene }

function Board() {
  /* بوم با یک شکل نمونه باز می‌شود تا اول کار خالی نباشد */
  const [scene, setScene] = useState<Scene>(() => runScript(SCRIPT_PRESETS[0].script, emptyScene()).scene)
  const past = useRef<Scene[]>([])
  const future = useRef<Scene[]>([])
  const lastPush = useRef(0)
  const [rev, setRev] = useState(0)

  /**
   * هر تغییر را در تاریخچه می‌گذارد. کشیدن نقطه پیام پی‌درپی می‌فرستد،
   * پس تغییرهای پشت‌سرهم در یک قدم واگرد جمع می‌شوند و ساخت/حذف
   * (تغییر شمار اشیا) همیشه قدم تازه است.
   */
  function commitScene(next: Scene, force = false) {
    const prev = scene
    const structural = prev.entities.length !== next.entities.length || prev.sliders !== next.sliders
    const now = Date.now()
    if (force || structural || now - lastPush.current > 700) {
      past.current = [...past.current, prev].slice(-60)
      future.current = []
      lastPush.current = now
      setRev((r) => r + 1)
    }
    setScene(next)
  }

  function undo() {
    const prev = past.current.pop()
    if (!prev) return
    future.current = [scene, ...future.current].slice(0, 60)
    setScene(prev)
    setRev((r) => r + 1)
    setMsg('یک قدم عقب')
  }

  function redo() {
    const next = future.current.shift()
    if (!next) return
    past.current = [...past.current, scene]
    setScene(next)
    setRev((r) => r + 1)
    setMsg('یک قدم جلو')
  }

  function onPick(id: string | null) {
    setSelected(id)
    if (id) {
      setTool('move')
      setState({ tool: 'move', picks: [] })
    }
  }

  function removeSelected() {
    if (!selected) return
    commitScene({ ...scene, entities: scene.entities.filter((e) => e.id !== selected) }, true)
    setSelected(null)
  }

  /* کلیدها: واگرد، ازنو، حذف */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return
      const meta = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (meta && k === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (meta && (k === 'y' || (k === 'z' && e.shiftKey))) {
        e.preventDefault()
        redo()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        e.preventDefault()
        removeSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const [tool, setTool] = useState<ToolId>('move')
  const [state, setState] = useState<ToolState>({ tool: 'move', picks: [] })
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [grid, setGrid] = useState(true)
  const [axes, setAxes] = useState(true)
  const [labels, setLabels] = useState(true)
  const [cmd, setCmd] = useState('')
  const [log, setLog] = useState<{ ok: boolean; text: string }[]>([])
  const [files, setFiles] = useStored<SavedFile[]>(STORAGE_FILES, [])
  const [fileName, setFileName] = useState('')

  const ev = useMemo(() => evaluateScene(scene), [scene])
  void rev
  const sel = selected ? scene.entities.find((e) => e.id === selected) : null
  const errors = Object.keys(ev.errors)

  function exec(text?: string) {
    const line = (text ?? cmd).trim()
    if (!line) return
    const r = runCommand(line, scene)
    commitScene(r.scene, true)
    setLog((prev) => [{ ok: r.ok, text: r.message || line }, ...prev].slice(0, 8))
    setCmd('')
  }

  function loadPreset(script: string) {
    const r = runScript(script, emptyScene())
    commitScene(r.scene, true)
    setSelected(null)
    setMsg('شکل آماده بارگذاری شد')
  }

  function save() {
    const name = fileName.trim() || `شکل ${files.length + 1}`
    setFiles((prev) => [{ name, at: new Date().toISOString(), scene }, ...prev].slice(0, 20))
    setFileName('')
    setMsg(`«${name}» ذخیره شد`)
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ scene }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `shape-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function importJson(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as { scene?: Scene }
        if (data.scene?.entities) {
          commitScene(data.scene, true)
          setMsg('فایل وارد شد')
        } else {
          setMsg('این فایل شکل معتبری ندارد')
        }
      } catch {
        setMsg('فایل خوانده نشد')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="stack">
      <div className="ggb-wrap">
        <div className="ggb-main">
          <GgbCanvas
            scene={scene}
            ev={ev}
            onChange={commitScene}
            tool={tool}
            onTool={setTool}
            state={state}
            onState={setState}
            selected={selected}
            onSelect={onPick}
            grid={grid}
            axes={axes}
            labels={labels}
            onMessage={setMsg}
          />
          <div className="ggb__toggles">
            <label>
              <input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> شبکه
            </label>
            <label>
              <input type="checkbox" checked={axes} onChange={(e) => setAxes(e.target.checked)} /> محور
            </label>
            <label>
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> برچسب
            </label>
            <span className="text-xs text-muted">
              {toFaDigits(Object.keys(ev.points).length)} نقطه · {toFaDigits(ev.objects.length)} شیء
              {errors.length > 0 && ` · ${toFaDigits(errors.length)} خطا`}
            </span>
            <button
              type="button"
              className="ggb-mini"
              onClick={undo}
              disabled={past.current.length === 0}
              title="واگرد (Ctrl+Z)"
            >
              ↩ واگرد
            </button>
            <button
              type="button"
              className="ggb-mini"
              onClick={redo}
              disabled={future.current.length === 0}
              title="ازنو (Ctrl+Y)"
            >
              ↪ ازنو
            </button>
            <Button variant="ghost" size="sm" onClick={() => commitScene(emptyScene(), true)}>
              بوم خالی
            </Button>
          </div>
        </div>

        <aside className="ggb-side">
          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>اشیای هندسی</h2>
              <span className="text-xs text-muted">{toFaDigits(scene.entities.length)}</span>
            </div>
            {scene.entities.length === 0 ? (
              <p className="text-xs text-muted ggb-panel__empty">
                هنوز چیزی نساخته‌ای. یک ابزار بردار و روی بوم کلیک کن، یا دستور بنویس.
              </p>
            ) : (
              <ul className="ggb-algebra">
                {scene.entities.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      className={`ggb-row${selected === e.id ? ' ggb-row--sel' : ''}${ev.errors[e.id] ? ' ggb-row--err' : ''}`}
                      onClick={() => {
                        setSelected(e.id)
                        setTool('move')
                        setState({ tool: 'move', picks: [] })
                      }}
                      title={e.definition}
                    >
                      <span className="ggb-row__icon" aria-hidden="true">
                        {iconFor(e)}
                      </span>
                      <span className="ggb-row__name">{e.label}</span>
                      <span className="ggb-row__def">{valueFor(e, ev)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {Object.keys(scene.sliders).length > 0 && (
            <div className="ggb-panel">
              <div className="ggb-panel__head">
                <h2>اسلایدرها</h2>
              </div>
              {Object.entries(scene.sliders).map(([name, s]) => (
                <div key={name} className="ggb-slider">
                  <label htmlFor={`sl-${name}`}>
                    <span className="math">{name}</span> ={' '}
                    <strong>{s.value.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}</strong>
                  </label>
                  <input
                    id={`sl-${name}`}
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={s.value}
                    onChange={(e) => setScene(moveSlider(scene, name, Number(e.target.value)))}
                  />
                </div>
              ))}
            </div>
          )}

          {sel && (
            <div className="ggb-panel ggb-panel--sel">
              <div className="ggb-panel__head">
                <h2>{sel.label}</h2>
                <button type="button" className="ggb-mini" onClick={removeSelected}>
                  حذف
                </button>
              </div>
              <p className="ggb-panel__def">{sel.definition ?? '—'}</p>
              {ev.points[sel.id] && (
                <p className="ggb-panel__coord math">
                  ({fmt(ev.points[sel.id].at.x)}، {fmt(ev.points[sel.id].at.y)})
                </p>
              )}
              <div className="ggb-swatches" role="group" aria-label="رنگ">
                {(['brand', 'danger', 'ok', 'purple', 'orange', 'muted'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`ggb-swatch ggb-swatch--${c}`}
                    aria-label={`رنگ ${c}`}
                    onClick={() =>
                      setScene({
                        ...scene,
                        entities: scene.entities.map((e) =>
                          e.id === sel.id ? { ...e, style: { ...e.style, color: c } } : e,
                        ),
                      })
                    }
                  />
                ))}
                <button
                  type="button"
                  className="ggb-mini"
                  onClick={() =>
                    setScene({
                      ...scene,
                      entities: scene.entities.map((e) =>
                        e.id === sel.id ? { ...e, style: { ...e.style, dashed: !e.style?.dashed } } : e,
                      ),
                    })
                  }
                >
                  خط‌چین
                </button>
              </div>
            </div>
          )}

          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>ورودی دستور</h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                exec()
              }}
            >
              <input
                className="input ggb-input"
                dir="ltr"
                value={cmd}
                onChange={(e) => setCmd(e.target.value)}
                placeholder="A = (1, 2)"
                aria-label="ورودی دستور"
              />
              <div className="row">
                <button type="submit" className="ggb-run">
                  اجرا
                </button>
                <button type="button" className="ggb-mini" onClick={() => setCmd('c = Circle(A, 3)')}>
                  نمونه
                </button>
              </div>
            </form>
            {log.length > 0 && (
              <ul className="ggb-log" aria-live="polite">
                {log.map((l, i) => (
                  <li key={i} className={l.ok ? 'ggb-log__ok' : 'ggb-log__err'}>
                    {l.ok ? '✓' : '✗'} {l.text}
                  </li>
                ))}
              </ul>
            )}
            <details className="ggb-details">
              <summary>فهرست دستورها</summary>
              <ul className="ggb-cmdlist">
                {COMMAND_SHORTCUTS.map((c) => (
                  <li key={c}>
                    <button type="button" className="ggb-cmd" dir="ltr" onClick={() => setCmd(c)}>
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>شکل‌های آماده</h2>
            </div>
            <div className="ggb-chips">
              {SCRIPT_PRESETS.map((p) => (
                <button key={p.title} type="button" className="ggb-mini" onClick={() => loadPreset(p.script)}>
                  {p.title}
                </button>
              ))}
            </div>
          </div>

          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>فایل</h2>
            </div>
            <div className="row">
              <TextInput
                label="نام"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="نیمسازها"
              />
              <button type="button" className="ggb-mini" onClick={save}>
                ذخیره
              </button>
              <button type="button" className="ggb-mini" onClick={exportJson}>
                JSON
              </button>
            </div>
            <label className="ggb-file">
              <span>بازکردن JSON</span>
              <input
                type="file"
                accept="application/json"
                className="input"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) importJson(f)
                }}
              />
            </label>
            {files.length > 0 && (
              <ul className="ggb-files">
                {files.map((f) => (
                  <li key={`${f.name}-${f.at}`}>
                    <button
                      type="button"
                      className="ggb-row"
                      onClick={() => {
                        setScene(f.scene)
                        setMsg(`«${f.name}» باز شد`)
                      }}
                    >
                      <span className="ggb-row__icon" aria-hidden="true">
                        ◻
                      </span>
                      <span className="ggb-row__name">{f.name}</span>
                      <span className="ggb-row__def">{new Date(f.at).toLocaleDateString('fa-IR')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <div className="ggb-status" aria-live="polite">
        {msg || 'آماده'}
        <span className="ggb-hintkeys"> · کشیدن نقطه = جابه‌جایی · Ctrl+Z واگرد · Delete حذف</span>
        {errors.length > 0 && (
          <span className="ggb-status__err">
            · اجزای ساخته‌نشده: {errors.map((id) => scene.entities.find((e) => e.id === id)?.label ?? id).join('، ')}
          </span>
        )}
      </div>

      <Card title="این کارگاه چه کاری نمی‌کند؟" subtitle="محدودیت صریح، همان‌قدر که در بقیهٔ سایت هست">
        <ul className="rules-list">
          <li>حل‌گر معادله، جدول داده، رگرسیون و سه‌بعدی ندارد؛ هدف هندسهٔ کلاس نهم است.</li>
          <li>اسکریپت کاربر اجرا نمی‌شود؛ فقط ابزارها و دستورهای فهرست‌شده.</li>
          <li>رسم آزاد با قلم و «حدس شیء» ندارد؛ نقطه روی شبکه و نقطه‌های موجود می‌چسبد.</li>
          <li>هیچ داده‌ای به سرور نمی‌رود؛ ذخیره روی همین دستگاه و فایل JSON است.</li>
        </ul>
      </Card>
    </div>
  )
}

const COMMAND_SHORTCUTS = [
  'A = (1, 2)',
  's = Segment(A, B)',
  'c = Circle(A, 3)',
  'M = Midpoint(A, B)',
  'X = Intersect(l, c)',
  'O = Circumcenter(A, B, C)',
  'k = Slider(-3, 3, 1)',
  'f(x) = sin(x)',
  'A′ = Reflect(A, l)',
  'A′ = Rotate(A, 90°, O)',
  'e = Ellipse(O, 4, 2)',
  'Delete(A)',
]

function iconFor(e: Entity): string {
  if (e.point) return e.point.kind === 'free' ? '●' : '◉'
  const k = e.object?.kind
  if (k === 'segment') return '━'
  if (k === 'line' || k === 'perpendicular' || k === 'parallel') return '╱'
  if (k === 'ray' || k === 'vector') return '→'
  if (k === 'circle') return '◯'
  if (k === 'polygon') return '△'
  if (k === 'function') return '∿'
  if (k === 'measure') return '↔'
  return '◇'
}

function valueFor(e: Entity, ev: ReturnType<typeof evaluateScene>): string {
  if (ev.errors[e.id]) return 'ساخته نشد'
  if (ev.points[e.id]) return `(${fmt(ev.points[e.id].at.x)}, ${fmt(ev.points[e.id].at.y)})`
  const o = ev.objects.find((x) => x.id === e.id)
  if (!o) return e.definition ?? ''
  if (o.value) return o.value
  if (typeof o.raw === 'number' && Number.isFinite(o.raw)) return fmt(o.raw)
  return e.definition ?? ''
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString('fa-IR', { maximumFractionDigits: 2 })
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

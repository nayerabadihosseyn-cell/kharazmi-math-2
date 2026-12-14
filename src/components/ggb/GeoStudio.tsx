import { useEffect, useMemo, useRef, useState } from 'react'
import { GgbCanvas } from '../GgbCanvas'
import { GgbIcon } from './GgbIcon'
import { RelationsPanel } from './RelationsPanel'
import { StylePanel, applyStyle } from './StylePanel'
import { ConstructionPanel } from './ConstructionPanel'
import { ConicPanel } from './ConicPanel'
import { DiagnosticsPanel } from './DiagnosticsPanel'
import {
  addRow,
  clearTable,
  completePairs,
  linearFit,
  removeRow,
  rowCount,
  setCell,
  summarize,
  type Table,
} from '../../lib/geo/data'
import { evaluateScene, emptyScene, moveSlider } from '../../lib/geo/scene'
import type { Entity, Scene } from '../../lib/geo/scene'
import type { ToolId, ToolState } from '../../lib/geo/tools'
import { TOOLS, toolOf } from '../../lib/geo/tools'
import { SCRIPT_PRESETS, runCommand, runScript } from '../../lib/geo/commands'
import { fmtNum } from '../../lib/geo/measure'
import { toFaDigits } from '../Num'
import type { Vec } from '../../lib/geo/vec'
import './gstudio.css'

/**
 * ─────────────────── استودیوی هندسه (نمای تمام‌صفحه) ───────────────────
 * پوسته‌ای هم‌سبک با برنامه‌های هندسهٔ رومیزی و کلاسیک:
 *   • نوار باریک سمت چپ با نام بخش‌ها: جبر، ابزار، جدول، کاربرگ (کلیک = باز/بستن پنل)
 *   • پنل روشن کنار بوم با ردیف ورودی دستور و فهرست اشیا (مثل پنل جبر)
 *   • نوار ابزار باریک سمت راست: هر دکمه یک ابزار با آیکون خطی و نوک‌ابزار
 *   • بوم سفید و روشن با شبکهٔ اصلی/زیرشبکه، محور فلش‌دار و برچسب عددی
 *
 * همهٔ منطق از `lib/geo/*` می‌آید؛ این فایل فقط چیدمان و رنگ‌آمیزی
 * روشن را می‌سازد تا کارکرد هیچ ابزاری تغییر نکند.
 */

type Rail = 'algebra' | 'tools' | 'table' | 'sheet' | 'edit'
type SavedFile = { name: string; at: string; scene: Scene }

type Props = {
  scene: Scene
  onScene: (s: Scene, force?: boolean) => void
  onClose: () => void
  /** ابزار و انتخاب فعلی، تا وقتی استودیو باز می‌شود از همان‌جا ادامه دهیم */
  initialTool?: ToolId
  selected?: string | null
  onSelected?: (id: string | null) => void
  canUndo?: boolean
  canRedo?: boolean
  onUndo?: () => void
  onRedo?: () => void
  files: SavedFile[]
  onFiles: (f: SavedFile[]) => void
  grid: boolean
  axes: boolean
  labels: boolean
  onGrid: (b: boolean) => void
  onAxes: (b: boolean) => void
  onLabels: (b: boolean) => void
  onExportSvg: () => void
  onPrint: () => void
  onHelp: () => void
}

/** بخش‌های پنل کنار؛ با ترتیب دیده‌شده در قاب مرجع. */
const RAIL_ITEMS: { id: Rail; label: string; icon: 'algebra' | 'tools' | 'table' | 'sheet' | 'edit' }[] = [
  { id: 'algebra', label: 'جبر', icon: 'algebra' },
  { id: 'tools', label: 'ابزارها', icon: 'tools' },
  { id: 'table', label: 'جدول', icon: 'table' },
  { id: 'sheet', label: 'کاربرگ', icon: 'sheet' },
  { id: 'edit', label: 'ویرایش', icon: 'edit' },
]

/** نوار ابزار سمت راست: همهٔ ابزارهای موتور، به ترتیب پنل «ابزارها». */
const TOOL_RAIL: ToolId[] = TOOLS.map((t) => t.id)

export function GeoStudio({
  scene,
  onScene,
  onClose,
  initialTool = 'move',
  selected: selectedProp = null,
  onSelected,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  files,
  onFiles,
  grid,
  axes,
  labels,
  onGrid,
  onAxes,
  onLabels,
  onExportSvg,
  onPrint,
  onHelp,
}: Props) {
  const [rail, setRail] = useState<Rail>('algebra')
  const [sideOpen, setSideOpen] = useState(true)
  const [tool, setTool] = useState<ToolId>(initialTool)
  const [state, setState] = useState<ToolState>({ tool: initialTool, picks: [] })
  const [selected, setSelected] = useState<string | null>(selectedProp)
  const syncSelect = (id: string | null) => {
    setSelected(id)
    onSelected?.(id)
  }
  const [multi, setMulti] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const [cmd, setCmd] = useState('')
  const [log, setLog] = useState<{ ok: boolean; text: string }[]>([])
  const [cursor, setCursor] = useState<Vec | null>(null)
  const [zoom, setZoom] = useState(1)
  const [zoomCmd, setZoomCmd] = useState<{ n: number; dir: 'in' | 'out' | 'reset' } | null>(null)
  const zoomN = useRef(0)
  const [sheetName, setSheetName] = useState('')
  const [table, setTable] = useState<Table>(() => ({
    columns: [
      { name: 'x', values: [1, 2, 3, 4, 5, 6] },
      { name: 'y', values: [2.1, 3.9, 6.2, 8.1, 9.8, 12.2] },
    ],
  }))

  const ev = useMemo(() => evaluateScene(scene), [scene])
  const sel = (selected ? scene.entities.find((e) => e.id === selected) : null) ?? null
  const errors = Object.keys(ev.errors)

  /* ── میان‌برهای صفحه‌کلید در استودیو: Esc، Ctrl+Z/Y، حذف، زوم ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName ?? ''
      const typing = /INPUT|TEXTAREA|SELECT/.test(tag)
      if (e.key === 'Escape') {
        if (typing) return
        if (state.picks.length > 0 || tool !== 'move' || selected) {
          setTool('move')
          setState({ tool: 'move', picks: [] })
          syncSelect(null)
          setMsg('لغو شد')
        } else onClose()
        return
      }
      if (typing) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        onUndo?.()
        return
      }
      if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault()
        onRedo?.()
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        e.preventDefault()
        if (selected) {
          onScene({ ...scene, entities: scene.entities.filter((x) => x.id !== selected) }, true)
          onSelected?.(null)
        }
        return
      }
      if (e.key === '+' || e.key === '=') zoomBy('in')
      if (e.key === '-' || e.key === '_') zoomBy('out')
      if (e.key === '0') zoomBy('reset')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* ── قفل اسکرول صفحه هنگام باز بودن ── */
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  function commit(next: Scene, force = false) {
    onScene(next, force)
  }

  function pick(id: string | null) {
    syncSelect(id)
    if (id) {
      setTool('move')
      setState({ tool: 'move', picks: [] })
      setMulti((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-6)))
    } else {
      setMulti([])
    }
  }

  function chooseTool(id: ToolId) {
    setTool(id)
    setState({ tool: id, picks: [] })
    syncSelect(null)
  }

  function run(text?: string) {
    const line = (text ?? cmd).trim()
    if (!line) return
    const r = runCommand(line, scene)
    commit(r.scene, true)
    setLog((prev) => [{ ok: r.ok, text: r.message || line }, ...prev].slice(0, 5))
    setCmd('')
  }

  function zoomBy(dir: 'in' | 'out' | 'reset') {
    zoomN.current += 1
    setZoomCmd({ n: zoomN.current, dir })
  }

  function saveFile() {
    const name = sheetName.trim() || `شکل ${files.length + 1}`
    onFiles([{ name, at: new Date().toISOString(), scene }, ...files].slice(0, 20))
    setSheetName('')
    setMsg(`«${name}» ذخیره شد`)
  }

  function undoEntity() {
    if (!selected) return
    commit({ ...scene, entities: scene.entities.filter((e) => e.id !== selected) }, true)
    syncSelect(null)
  }

  const pairs = useMemo(() => completePairs(table), [table])
  const fit = useMemo(() => linearFit(pairs), [pairs])
  const sx = useMemo(() => summarize(table.columns[0]?.values ?? []), [table])
  const sy = useMemo(() => summarize(table.columns[1]?.values ?? []), [table])

  const t = toolOf(tool)
  const pending = state.picks.map((id) => ev.points[id]?.label ?? scene.entities.find((e) => e.id === id)?.label ?? '?')

  return (
    <div className="gst" role="dialog" aria-modal="true" aria-label="استودیوی هندسه">
      {/* ═══ نوار بالا ═══ */}
      <header className="gst__top">
        <span className="gst__brand">
          <GgbIcon name="geo" />
          استودیوی هندسه
        </span>

        <button
          type="button"
          className={`gst__btn${sideOpen ? ' gst__btn--on' : ''}`}
          onClick={() => setSideOpen((x) => !x)}
          title={sideOpen ? 'بستن پنل کنار' : 'باز کردن پنل کنار'}
          aria-pressed={sideOpen}
        >
          <GgbIcon name="menu" />
          <span className="gst__btn-text">پنل</span>
        </button>

        <button
          type="button"
          className="gst__btn"
          onClick={() => onUndo?.()}
          disabled={!canUndo}
          title="واگرد (Ctrl+Z)"
          aria-label="واگرد"
        >
          <GgbIcon name="undo" />
        </button>
        <button
          type="button"
          className="gst__btn"
          onClick={() => onRedo?.()}
          disabled={!canRedo}
          title="ازنو (Ctrl+Y)"
          aria-label="ازنو"
        >
          <GgbIcon name="redo" />
        </button>

        <span className="gst__spacer" />

        <button type="button" className="gst__btn" onClick={() => zoomBy('in')} title="بزرگ‌نمایی">
          <GgbIcon name="zoomIn" />
        </button>
        <button type="button" className="gst__btn" onClick={() => zoomBy('out')} title="کوچک‌نمایی">
          <GgbIcon name="zoomOut" />
        </button>
        <button type="button" className="gst__btn" onClick={() => zoomBy('reset')} title="بازنشانی نما">
          <GgbIcon name="home" />
        </button>
        <span className="gst__sep" />
        <button type="button" className="gst__btn" onClick={onExportSvg} title="خروجی SVG">
          <GgbIcon name="download" />
          <span className="gst__btn-text">SVG</span>
        </button>
        <button type="button" className="gst__btn" onClick={onPrint} title="چاپ شکل">
          <GgbIcon name="print" />
          <span className="gst__btn-text">چاپ</span>
        </button>
        <button type="button" className="gst__btn" onClick={onHelp} title="راهنمای کلیدها">
          <GgbIcon name="help" />
          <span className="gst__btn-text">راهنما</span>
        </button>
        <button type="button" className="gst__btn" onClick={() => commit(emptyScene(), true)} title="بوم خالی">
          <GgbIcon name="trash" />
          <span className="gst__btn-text">بوم خالی</span>
        </button>
        <button type="button" className="gst__btn" onClick={onClose} title="بازگشت به صفحهٔ آزمایشگاه">
          <GgbIcon name="close" />
          <span className="gst__btn-text">بستن</span>
        </button>
      </header>

      {/* ═══ ریل چپ: نام بخش‌ها ═══ */}
      <nav className="gst__rail" role="tablist" aria-label="بخش‌های استودیو" aria-orientation="vertical">
        {RAIL_ITEMS.map((r) => {
          const on = sideOpen && rail === r.id
          return (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={on}
              className={`gst__railbtn${on ? ' gst__railbtn--on' : ''}`}
              onClick={() => {
                if (rail === r.id && sideOpen) setSideOpen(false)
                else {
                  setRail(r.id)
                  setSideOpen(true)
                }
              }}
            >
              <GgbIcon name={r.icon} />
              {r.label}
            </button>
          )
        })}
        <span className="gst__spacer" />
        <button type="button" className="gst__railbtn gst__railbtn--muted" onClick={onHelp} title="راهنما">
          <GgbIcon name="help" />
          راهنما
        </button>
      </nav>

      {/* ═══ پنل کنار ═══ */}
      {sideOpen && (
        <aside className="gst__side" aria-label={`پنل ${RAIL_ITEMS.find((r) => r.id === rail)?.label}`}>
          {rail === 'algebra' && (
            <AlgebraPane
              scene={scene}
              ev={ev}
              selected={selected}
              onSelect={(id) => {
                setSelected(id)
                setTool('move')
                setState({ tool: 'move', picks: [] })
              }}
              cmd={cmd}
              setCmd={setCmd}
              onRun={run}
              log={log}
              onCommand={setCmd}
              onMessage={setMsg}
              onTransform={(sc) => commit(sc, true)}
              onDelete={undoEntity}
              sel={sel}
              onStyle={(next) => commit(applyStyle(scene, next), true)}
              onPick={(id) => pick(id)}
            />
          )}

          {rail === 'tools' && (
            <div className="gst__pane">
              <div className="gst__pane-head">
                <GgbIcon name="tools" />
                ابزارها
                <span className="gst__spacer" />
                {t.label}
              </div>
              <div className="gst__pane-body">
                <p className="text-xs text-muted">{t.hint}</p>
                {pending.length > 0 && (
                  <p className="text-xs">
                    <strong>انتخاب‌شده:</strong> {pending.join('، ')}
                  </p>
                )}
                <div className="gst__section">
                  <span className="gst__section-title">همهٔ ابزارها</span>
                  <div className="gst__toolgrid">
                    {TOOLS.map((info) => {
                      const on = tool === info.id
                      return (
                        <button
                          key={info.id}
                          type="button"
                          className={`gst__tool${on ? ' gst__tool--on' : ''}`}
                          aria-pressed={on}
                          title={info.hint}
                          onClick={() => chooseTool(info.id)}
                        >
                          <ToolGlyph d={info.icon} />
                          {info.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="gst__section">
                  <span className="gst__section-title">ساخت‌های کتاب</span>
                  <ConstructionPanel />
                </div>
              </div>
            </div>
          )}

          {rail === 'table' && (
            <div className="gst__pane">
              <div className="gst__pane-head">
                <GgbIcon name="table" />
                جدول داده
                <span className="gst__spacer" />
                {toFaDigits(rowCount(table))} سطر
              </div>
              <div className="gst__pane-body gst__pane-body--flush">
                <table className="gst__data-grid">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">x</th>
                      <th scope="col">y</th>
                      <th scope="col" aria-label="حذف" />
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: rowCount(table) }, (_, r) => (
                      <tr key={r}>
                        <td>{toFaDigits(r + 1)}</td>
                        {[0, 1].map((c) => (
                          <td key={c}>
                            <input
                              dir="ltr"
                              inputMode="decimal"
                              value={Number.isFinite(table.columns[c]?.values[r]) ? table.columns[c].values[r] : ''}
                              aria-label={`ستون ${c === 0 ? 'x' : 'y'} سطر ${r + 1}`}
                              onChange={(e) =>
                                setTable((tb) =>
                                  setCell(tb, r, c, e.target.value === '' ? Number.NaN : Number(e.target.value)),
                                )
                              }
                            />
                          </td>
                        ))}
                        <td>
                          <button
                            type="button"
                            className="gst__xbtn"
                            title="حذف سطر"
                            onClick={() => setTable((tb) => removeRow(tb, r))}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="gst__data-actions">
                <button
                  type="button"
                  className="gst__chip"
                  onClick={() => setTable((tb) => addRow(tb, [Number.NaN, Number.NaN]))}
                >
                  <GgbIcon name="plus" size={13} /> سطر تازه
                </button>
                <button type="button" className="gst__chip" onClick={() => setTable((tb) => clearTable(tb))}>
                  <GgbIcon name="trash" size={13} /> پاک کردن
                </button>
              </div>
              <div className="gst__pane-body">
                <div className="gst__section">
                  <span className="gst__section-title">خط برازش</span>
                  {fit ? (
                    <p className="math text-xs" dir="ltr">
                      y = {fit.slope.toFixed(3)}x {fit.intercept >= 0 ? '+' : '−'} {Math.abs(fit.intercept).toFixed(3)}
                    </p>
                  ) : (
                    <p className="text-xs text-muted">برای برازش، دست‌کم دو جفت عدد کامل لازم است.</p>
                  )}
                </div>
                <div className="gst__section">
                  <span className="gst__section-title">میانگین‌ها</span>
                  <p className="text-xs">
                    <span className="math">x̄</span> = {fmtNum(sx.mean)} · <span className="math">ȳ</span> ={' '}
                    {fmtNum(sy.mean)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {rail === 'edit' && (
            <div className="gst__pane">
              <div className="gst__pane-head">
                <GgbIcon name="edit" />
                ویرایش و تحلیل
              </div>
              <div className="gst__pane-body">
                <DiagnosticsPanel
                  scene={scene}
                  onSelect={(id) => {
                    setSelected(id)
                    setMsg(`«${scene.entities.find((e) => e.id === id)?.label ?? id}» انتخاب شد`)
                  }}
                />
                <RelationsPanel
                  points={multi.map((id) => ev.points[id]?.at).filter((p): p is Vec => Boolean(p))}
                  labels={multi.map((id) => scene.entities.find((e) => e.id === id)?.label ?? '?')}
                  onClear={() => {
                    setMulti([])
                    setSelected(null)
                  }}
                />
                <ConicPanel scene={scene} onChange={(sc) => commit(sc, true)} onMessage={setMsg} />
              </div>
            </div>
          )}

          {rail === 'sheet' && (
            <div className="gst__pane">
              <div className="gst__pane-head">
                <GgbIcon name="sheet" />
                شکل‌ها و فایل‌ها
              </div>
              <div className="gst__pane-body">
                <div className="gst__section">
                  <span className="gst__section-title">شکل‌های آماده</span>
                  <div className="ggb-chips">
                    {SCRIPT_PRESETS.map((p) => (
                      <button
                        key={p.title}
                        type="button"
                        className="gst__chip"
                        onClick={() => {
                          commit(runScript(p.script, emptyScene()).scene, true)
                          setSelected(null)
                          setMsg(`«${p.title}» بارگذاری شد`)
                        }}
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="gst__section">
                  <span className="gst__section-title">ذخیرهٔ شکل</span>
                  <div className="row">
                    <input
                      className="input"
                      value={sheetName}
                      onChange={(e) => setSheetName(e.target.value)}
                      placeholder="نام شکل"
                      aria-label="نام شکل"
                    />
                    <button type="button" className="gst__chip" onClick={saveFile}>
                      ذخیره
                    </button>
                  </div>
                </div>
                {files.length > 0 && (
                  <div className="gst__section">
                    <span className="gst__section-title">ذخیره‌شده‌ها</span>
                    <ul className="ggb-files">
                      {files.map((f) => (
                        <li key={`${f.name}-${f.at}`}>
                          <button
                            type="button"
                            className="ggb-row"
                            onClick={() => {
                              commit(f.scene, true)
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
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* ═══ صحنه (بوم) ═══ */}
      <main className="gst__stage">
        <div className="gst__canvas">
          <GgbCanvas
            className="ggb--gg"
            scene={scene}
            ev={ev}
            onChange={commit}
            tool={tool}
            onTool={setTool}
            state={state}
            onState={setState}
            selected={selected}
            onSelect={pick}
            grid={grid}
            axes={axes}
            labels={labels}
            onMessage={setMsg}
            onCursor={setCursor}
            onZoom={setZoom}
            zoomCmd={zoomCmd}
            fit="fill"
          />
        </div>

        {/* گوشهٔ بالا-راست بوم: دکمه‌های دایره‌ای شبیه قاب مرجع */}
        <div className="gst__corner" role="group" aria-label="نما">
          <button type="button" onClick={() => zoomBy('reset')} title="خانه">
            <GgbIcon name="home" size={16} />
          </button>
          <button type="button" onClick={() => zoomBy('in')} title="بزرگ‌نمایی">
            <GgbIcon name="zoomIn" size={16} />
          </button>
          <button type="button" onClick={() => zoomBy('out')} title="کوچک‌نمایی">
            <GgbIcon name="zoomOut" size={16} />
          </button>
        </div>

        <div className="gst__float" role="group" aria-label="نمایش بوم">
          <label>
            <input type="checkbox" checked={axes} onChange={(e) => onAxes(e.target.checked)} /> محور
          </label>
          <label>
            <input type="checkbox" checked={grid} onChange={(e) => onGrid(e.target.checked)} /> شبکه
          </label>
          <label>
            <input type="checkbox" checked={labels} onChange={(e) => onLabels(e.target.checked)} /> برچسب
          </label>
        </div>

        <div className="gst__coords" aria-hidden="true">
          {cursor ? `(${Number(cursor.x.toFixed(2))}, ${Number(cursor.y.toFixed(2))})` : '—'}
        </div>

        <div className="gst__status" aria-live="polite">
          <strong>{t.label}</strong>
          {msg ? <span className="gst__status--msg">{msg}</span> : <span>{t.hint}</span>}
          {errors.length > 0 && <span className="ggb-status__err">· {toFaDigits(errors.length)} جزء ساخته‌نشده</span>}
          <span className="gst__zoomval" dir="ltr">
            ×{zoom.toFixed(2)}
          </span>
        </div>
      </main>

      {/* ═══ نوار ابزار باریک راست ═══ */}
      <aside className="gst__toolrail" role="toolbar" aria-label="ابزارها" aria-orientation="vertical">
        {TOOL_RAIL.map((id) => {
          const info = toolOf(id)
          const on = tool === id
          return (
            <button
              key={id}
              type="button"
              className={`gst__toolbtn${on ? ' gst__toolbtn--on' : ''}`}
              aria-pressed={on}
              aria-label={info.label}
              title={`${info.label} — ${info.hint}`}
              onClick={() => chooseTool(id)}
            >
              <ToolGlyph d={info.icon} />
            </button>
          )
        })}
        <span className="gst__spacer" />
        <button
          type="button"
          className="gst__toolbtn"
          title="ویرایش و تحلیل شکل"
          aria-label="ویرایش و تحلیل شکل"
          onClick={() => {
            setRail('edit')
            setSideOpen(true)
          }}
        >
          <GgbIcon name="settings" />
        </button>
      </aside>
    </div>
  )
}

/* ───────────────────── پنل جبر ───────────────────── */

function AlgebraPane({
  scene,
  ev,
  selected,
  onSelect,
  cmd,
  setCmd,
  onRun,
  log,
  onCommand,
  onMessage,
  onTransform,
  onDelete,
  sel,
  onStyle,
  onPick,
}: {
  scene: Scene
  ev: ReturnType<typeof evaluateScene>
  selected: string | null
  onSelect: (id: string) => void
  cmd: string
  setCmd: (s: string) => void
  onRun: (s?: string) => void
  log: { ok: boolean; text: string }[]
  onCommand: (s: string) => void
  onMessage: (m: string) => void
  onTransform: (s: Scene) => void
  onDelete: () => void
  sel: Entity | null
  onStyle: (s: Entity) => void
  onPick: (id: string | null) => void
}) {
  return (
    <div className="gst__pane">
      <div className="gst__pane-head">
        <GgbIcon name="algebra" />
        اشیای هندسی
        <span className="gst__spacer" />
        {toFaDigits(scene.entities.length)} شیء
      </div>

      {/* ورودی دستور، درست مثل نوار ورودی برنامه‌های هندسه */}
      <form
        className="gst__inputrow"
        onSubmit={(e) => {
          e.preventDefault()
          onRun()
        }}
      >
        <button type="button" title="نمونهٔ دستور" onClick={() => setCmd('c = Circle(A, 3)')} aria-label="نمونهٔ دستور">
          <GgbIcon name="plus" size={16} />
        </button>
        <input
          dir="ltr"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          placeholder="ورودی…  A = (1, 2)"
          aria-label="ورودی دستور"
        />
        <button type="submit" title="اجرای دستور" aria-label="اجرا">
          <GgbIcon name="check" size={16} />
        </button>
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

      <div className="gst__pane-body gst__pane-body--flush">
        {scene.entities.length === 0 ? (
          <p className="text-xs text-muted gst__empty">
            هنوز چیزی نساخته‌ای. ابزاری از نوار راست بردار و روی بوم کلیک کن، یا بالای همین پنل دستور بنویس.
          </p>
        ) : (
          <ul className="gst__algebra">
            {scene.entities.map((e) => (
              <li key={e.id}>
                <div
                  role="button"
                  tabIndex={0}
                  className={`gst__tile${selected === e.id ? ' gst__tile--sel' : ''}${
                    ev.errors[e.id] ? ' gst__tile--err' : ''
                  }`}
                  onClick={() => onSelect(e.id)}
                  onKeyDown={(ev0) => {
                    if (ev0.key === 'Enter' || ev0.key === ' ') onSelect(e.id)
                  }}
                  title={e.definition}
                >
                  <span
                    className={`gst__tile-icon${e.point ? ' gst__tile-icon--point' : ' gst__tile-icon--obj'}`}
                    aria-hidden="true"
                  >
                    {e.point ? '' : e.object?.kind === 'polygon' ? '△' : '◇'}
                  </span>
                  <span className="gst__tile-main">
                    <span className="gst__tile-label">{e.label}</span>
                    <span className="gst__tile-value">{valueFor(e, ev)}</span>
                  </span>
                  {e.style?.hidden && <span className="gst__tile-hidden">پنهان</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {Object.keys(scene.sliders).length > 0 && (
        <div className="gst__pane-body gst__sliders">
          <span className="gst__section-title">اسلایدرها</span>
          {Object.entries(scene.sliders).map(([name, s]) => (
            <div key={name} className="ggb-slider">
              <label htmlFor={`gsl-${name}`}>
                <span className="math">{name}</span> ={' '}
                <strong>{s.value.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}</strong>
              </label>
              <input
                id={`gsl-${name}`}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={(e) => onTransform(moveSlider(scene, name, Number(e.target.value)))}
              />
            </div>
          ))}
        </div>
      )}

      {sel && (
        <div className="gst__pane-body">
          <StylePanel
            entity={sel}
            onChange={(next) => onStyle(next)}
            onDelete={onDelete}
            onClose={() => onPick(null)}
          />
        </div>
      )}

      <details className="ggb-details gst__cmdlist">
        <summary>فهرست دستورها</summary>
        <ul className="ggb-cmdlist">
          {COMMAND_HINTS.map((c) => (
            <li key={c}>
              <button type="button" className="ggb-cmd" dir="ltr" onClick={() => onCommand(c)}>
                {c}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">روی هر دستور بزن تا در کادر ورودی بنشیند.</p>
        <span className="sr-only" aria-live="polite" onClick={() => onMessage('')} />
      </details>
    </div>
  )
}

const COMMAND_HINTS = [
  'A = (-3, -1)',
  's = Segment(A, B)',
  'l = Line(A, B)',
  'c = Circle(O, 3)',
  'M = Midpoint(A, B)',
  'X = Intersect(l, c)',
  'O = Circumcenter(A, B, C)',
  'k = Slider(-3, 3, 1)',
  'f(x) = sin(x)',
  'A′ = Reflect(A, l)',
  'A′ = Rotate(A, 90°, O)',
  'e = Ellipse(O, 4, 2)',
  'k = Conic(A, B, C, D, E)',
  'Delete(A)',
]

/** آیکون ابزار: همان مسیر SVG جدول `tools.ts`، در قاب ۲۰×۲۰. */
function ToolGlyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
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

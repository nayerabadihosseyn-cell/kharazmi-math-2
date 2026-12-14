import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Badge, Breadcrumb, Card, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { GgbCanvas } from '../components/GgbCanvas'
import { RelationsPanel } from '../components/ggb/RelationsPanel'
import { StylePanel, applyStyle } from '../components/ggb/StylePanel'
import { ConstructionPanel } from '../components/ggb/ConstructionPanel'
import { ChallengePanel } from '../components/ggb/ChallengePanel'
import { DataPanel } from '../components/ggb/DataPanel'
import { PrintSheet } from '../components/ggb/PrintSheet'
import { TransformPanel } from '../components/ggb/TransformPanel'
import { StoryPanel } from '../components/ggb/StoryPanel'
import { PathPanel } from '../components/ggb/PathPanel'
import { ConicPanel } from '../components/ggb/ConicPanel'
import { DiagnosticsPanel } from '../components/ggb/DiagnosticsPanel'
import { GeoStudio } from '../components/ggb/GeoStudio'
import { TextInput } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { SCRIPT_PRESETS, runCommand, runScript } from '../lib/geo/commands'
import { evaluateScene, emptyScene, moveSlider } from '../lib/geo/scene'
import type { Entity, Scene } from '../lib/geo/scene'
import type { ToolId, ToolState } from '../lib/geo/tools'
import { KEY_GROUPS, bindingsOf, formatBinding, isTypingTarget, resolveKey } from '../lib/geo/keys'
import { CHALLENGES, evaluateChallenge } from '../lib/geo/challenges'
import {
  emptyProgress,
  recordAttempt,
  resetStage,
  sanitizeProgress,
  setLast,
  type PathProgress,
  type PathStage,
} from '../lib/geo/learning'
import { advance, idle, motionsFromScene, toggle as toggleAnim } from '../lib/geo/animate'
import type { AnimState } from '../lib/geo/animate'
import { downloadSvg } from '../lib/geo/export'
import type { Vec } from '../lib/geo/vec'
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
  /* تب را از نشانی می‌خوانیم: /lab/sets و /lab/radicals قابل اشتراک‌اند */
  const { panel } = useParams<{ panel?: string }>()
  const { pathname } = useLocation()
  /** `/lab/studio` مستقیم با نمای تمام‌صفحه باز می‌شود */
  const studioDirect = panel === 'studio' || pathname.replace(/\/$/, '') === '/lab/studio'
  const initial: Tab = panel === 'sets' ? 'sets' : panel === 'radicals' ? 'radicals' : 'board'
  const [tab, setTab] = useState<Tab>(initial)
  useEffect(() => {
    setTab(initial)
  }, [initial])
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
        <div className="row">
          <ButtonLink to="/lab/api" variant="ghost">
            مرجع API هندسه
          </ButtonLink>
          <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
            {STATUS_LABEL.live.text}
          </Badge>
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="کارگاه‌های آزمایشگاه" panelId="lab" />
      {tab === 'board' && <Board openStudio={studioDirect} studioDirect={studioDirect} />}
      {tab === 'sets' && <SetLab />}
      {tab === 'radicals' && <RadicalLab />}
    </div>
  )
}

/* ═══════════════════════ کارگاه ═══════════════════════ */

const STORAGE_FILES = `${STORAGE.lab}:files`
const STORAGE_PATH = `${STORAGE.lab}:path`
type SavedFile = { name: string; at: string; scene: Scene }

function Board({ openStudio = false, studioDirect = false }: { openStudio?: boolean; studioDirect?: boolean }) {
  const navigate = useNavigate()
  /* بوم با یک شکل نمونه باز می‌شود تا اول کار خالی نباشد */
  const [scene, setScene] = useState<Scene>(() => runScript(SCRIPT_PRESETS[0].script, emptyScene()).scene)
  const [tool, setTool] = useState<ToolId>('move')
  const [state, setState] = useState<ToolState>({ tool: 'move', picks: [] })
  const [selected, setSelected] = useState<string | null>(null)
  const [multi, setMulti] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const [grid, setGrid] = useState(true)
  const [axes, setAxes] = useState(true)
  const [labels, setLabels] = useState(true)
  const [cmd, setCmd] = useState('')
  const [log, setLog] = useState<{ ok: boolean; text: string }[]>([])
  const [files, setFiles] = useStored<SavedFile[]>(STORAGE_FILES, [])
  const [fileName, setFileName] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [challenge, setChallenge] = useState<string | null>(null)
  const [printing, setPrinting] = useState(false)
  /** استودیوی تمام‌صفحه (پوستهٔ شبیه GeoGebra) */
  const [studio, setStudio] = useState(openStudio)
  const [anim, setAnim] = useState<AnimState>(() => idle())
  /** پیشرفت مسیر یادگیری — فقط روی همین دستگاه */
  const [pathRaw, setPathRaw] = useStored<PathProgress>(STORAGE_PATH, emptyProgress())
  const pathProgress = useMemo(() => sanitizeProgress(pathRaw), [pathRaw])
  /** ارزیابی صحنه، برای استفادهٔ درون شنوندهٔ کلید (بدون بستار کهنه) */
  const evRef = useRef<ReturnType<typeof evaluateScene>>({ points: {}, objects: [], numbers: {}, errors: {} })
  const [keyAction, setKeyAction] = useState<
    | { type: 'zoom'; dir: 'in' | 'out' | 'reset' }
    | { type: 'fit'; points: Vec[] }
    | { type: 'pan'; dx: number; dy: number }
  >()
  const past = useRef<Scene[]>([])
  const future = useRef<Scene[]>([])
  const lastPush = useRef(0)
  /* تاریخچه در ref است تا کلیک‌ها بی‌شمار دوباره‌ساز نشوند؛ این شمارنده
     فقط برای تازه‌شدن وضعیت دکمه‌های واگرد/ازنو است. */
  const [, setHistRev] = useState(0)
  const bumpHist = () => setHistRev((x) => x + 1)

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
      bumpHist()
    }
    setScene(next)
  }

  function undo() {
    const prev = past.current.pop()
    if (!prev) return
    future.current = [scene, ...future.current].slice(0, 60)
    setScene(prev)
    bumpHist()
    setMsg('یک قدم عقب')
  }

  function redo() {
    const next = future.current.shift()
    if (!next) return
    past.current = [...past.current, scene]
    setScene(next)
    bumpHist()
    setMsg('یک قدم جلو')
  }

  function onPick(id: string | null) {
    setSelected(id)
    if (id) {
      setTool('move')
      setState({ tool: 'move', picks: [] })
      /* انتخاب چندگانه: با کلیک روی نقطه‌های بعدی، فهرست رشد می‌کند */
      setMulti((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-6)))
    } else {
      setMulti([])
    }
  }

  /** خروجی SVG از همان صحنه‌ای که کاربر می‌بیند */
  function exportSvg() {
    downloadSvg(scene, 'shape.svg', { title: 'ساختهٔ ریاضی‌یار' })
    setMsg('فایل SVG دانلود شد')
  }

  /**
   * پویانمایی اسلایدرها: یک حلقهٔ requestAnimationFrame که هر فریم
   * `advance` را صدا می‌زند. منطق در `lib/geo/animate.ts` است و اینجا
   * فقط ساعت و توقف کار می‌شود.
   */
  const animRef = useRef<AnimState>(anim)
  animRef.current = anim
  const rafRef = useRef<number | null>(null)
  const lastTs = useRef<number>(0)
  const sceneRef = useRef<Scene>(scene)
  sceneRef.current = scene

  useEffect(() => {
    if (!anim.playing) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      return
    }
    lastTs.current = 0
    const tick = (ts: number) => {
      const dt = lastTs.current === 0 ? 16 : Math.min(80, ts - lastTs.current)
      lastTs.current = ts
      const r = advance(sceneRef.current, animRef.current, dt)
      if (r.scene !== sceneRef.current) setScene(r.scene)
      animRef.current = r.state
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [anim.playing])

  /**
   * ثبت پیشرفت ایستگاه: هر بار که درصد سنجه‌های چالش باز از بهترین
   * قبلی بیشتر شود یا تازه حل شود، در مسیر یادگیری ثبت می‌شود. کشیدنِ
   * بی‌اثر شکل، شمار تلاش را بی‌دلیل بالا نمی‌برد.
   */
  useEffect(() => {
    if (!challenge) return
    const c = CHALLENGES.find((x) => x.id === challenge)
    if (!c) return
    const r = evaluateChallenge(c, scene)
    const prevBest = pathProgress.best[challenge] ?? 0
    const freshSolved = r.passed && !pathProgress.solved.includes(challenge)
    if (r.progress > prevBest || freshSolved) {
      setPathRaw((p) => recordAttempt(sanitizeProgress(p), challenge, r.progress))
      if (freshSolved) setMsg(`چالش «${c.title}» حل شد — در مسیر یادگیری ثبت شد`)
    }
  }, [challenge, scene, pathProgress, setPathRaw])

  /** رفتن به یک ایستگاه مسیر: همان چالش، با شکل آغازینش */
  function goToStage(stage: PathStage) {
    setChallenge(stage.challengeId)
    setPathRaw((p) => setLast(sanitizeProgress(p), stage.challengeId))
    const c = CHALLENGES.find((x) => x.id === stage.challengeId)
    if (c?.seed) {
      commitScene(runScript(c.seed.join('\n'), emptyScene()).scene, true)
      setMsg(`ایستگاه ${stage.title} — شکل آغازین بارگذاری شد`)
    }
  }

  /** شروع/توقف پویانمایی اسلایدرها */
  function playSlider() {
    const names = Object.keys(sceneRef.current.sliders)
    if (names.length === 0) {
      setMsg('اسلایدری روی بوم نیست؛ یکی با Slider(0, 10, 1) بساز')
      return
    }
    setAnim((a) => {
      if (a.playing) return toggleAnim(a)
      const motions = a.motions.length > 0 ? a.motions : motionsFromScene(sceneRef.current)
      return { ...toggleAnim({ ...a, motions }), motions }
    })
    setMsg(anim.playing ? 'پویانمایی ایستاد' : 'پویانمایی شروع شد')
  }

  function removeSelected() {
    if (!selected) return
    commitScene({ ...scene, entities: scene.entities.filter((e) => e.id !== selected) }, true)
    setSelected(null)
  }

  /* ── صفحه‌کلید: همهٔ میان‌برها از جدول `lib/geo/keys.ts` می‌آیند ── */
  const evNow = () => evRef.current

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      /* در نمای تمام‌صفحه، استودیو خودش میان‌برها را مدیریت می‌کند */
      if (studio) return
      if (isTypingTarget(e.target)) return
      const mod = e.ctrlKey || e.metaKey
      const a = resolveKey({ code: e.code, key: e.key, mod, shift: e.shiftKey })
      if (!a) return
      e.preventDefault()
      switch (a.kind) {
        case 'undo':
          undo()
          break
        case 'redo':
          redo()
          break
        case 'delete':
          removeSelected()
          break
        case 'escape':
          setState({ tool: 'move', picks: [] })
          setTool('move')
          setSelected(null)
          setMsg('لغو شد')
          break
        case 'clearSelection':
          setSelected(null)
          break
        case 'tool':
          setTool(a.tool as ToolId)
          setState({ tool: a.tool as ToolId, picks: [] })
          setSelected(null)
          break
        case 'toggle':
          if (a.what === 'grid') setGrid((x) => !x)
          if (a.what === 'axes') setAxes((x) => !x)
          if (a.what === 'labels') setLabels((x) => !x)
          break
        case 'zoom':
          setKeyAction({ type: 'zoom', dir: a.dir })
          break
        case 'pan':
          setKeyAction({ type: 'pan', dx: a.dx, dy: a.dy })
          break
        case 'fit': {
          const pts = Object.values(evNow().points).map((p) => p.at)
          setKeyAction({ type: 'fit', points: pts })
          break
        }
        case 'help':
          setShowHelp((x) => !x)
          break
        case 'export':
          exportSvg()
          break
        case 'play':
          playSlider()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const ev = useMemo(() => evaluateScene(scene), [scene])
  evRef.current = ev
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
          <div className="ggb-boardbar">
            <Button variant="primary" size="sm" onClick={() => setStudio(true)}>
              بازکردن در نمای تمام‌صفحه
            </Button>
            <span className="text-xs text-muted">
              پنل جبر، نوار ابزار و بوم روشن بزرگ — همان چیزی که در برنامه‌های هندسهٔ رومیزی می‌بینی.
            </span>
          </div>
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
            action={keyAction}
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
            <button type="button" className="ggb-mini" onClick={exportSvg} title="خروجی SVG (Ctrl+S)">
              ⬇ SVG
            </button>
            <button
              type="button"
              className="ggb-mini"
              onClick={() => {
                setPrinting(true)
                window.setTimeout(() => window.print(), 250)
              }}
              title="برگهٔ چاپ"
            >
              🖨 چاپ
            </button>
            <button
              type="button"
              className="ggb-mini"
              onClick={() => setShowHelp((x) => !x)}
              title="راهنمای کلیدها (?)"
              aria-expanded={showHelp}
            >
              ⌨ کلیدها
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

          {showHelp && (
            <div className="ggb-keys">
              {KEY_GROUPS.map((g) => (
                <div key={g} className="ggb-keys__group">
                  <h3>{g}</h3>
                  <ul>
                    {bindingsOf(g).map((b, i) => (
                      <li key={`${b.key}-${i}`}>
                        <kbd dir="ltr">{formatBinding(b)}</kbd>
                        <span>{b.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className="text-xs text-muted">
                میان‌برها مستقل از چیدمان صفحه‌کلید کار می‌کنند؛ در حالت فارسی هم حرف لاتین همان ابزار را انتخاب می‌کند.
              </p>
            </div>
          )}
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

          <RelationsPanel
            points={multi.map((id) => ev.points[id]?.at).filter((p): p is { x: number; y: number } => Boolean(p))}
            labels={multi.map((id) => scene.entities.find((e) => e.id === id)?.label ?? '?')}
            onClear={() => {
              setMulti([])
              setSelected(null)
            }}
          />

          {sel && (
            <StylePanel
              entity={sel}
              onChange={(next) => commitScene(applyStyle(scene, next), true)}
              onDelete={removeSelected}
              onClose={() => setSelected(null)}
            />
          )}

          <DiagnosticsPanel
            scene={scene}
            onSelect={(id) => {
              setSelected(id)
              setMsg(`«${scene.entities.find((e) => e.id === id)?.label ?? id}» انتخاب شد`)
            }}
          />

          <ConicPanel scene={scene} onChange={(sc) => commitScene(sc, true)} onMessage={setMsg} />

          <PathPanel
            progress={pathProgress}
            scene={scene}
            onPickStage={goToStage}
            onResetStage={(st) => {
              setPathRaw((p) => resetStage(sanitizeProgress(p), st.challengeId))
              setMsg(`ایستگاه «${st.title}» دوباره باز شد`)
            }}
          />

          <ChallengePanel
            activeId={challenge}
            onPick={(id) => {
              setChallenge(id)
              const c = CHALLENGES.find((x) => x.id === id)
              if (c?.seed) {
                commitScene(runScript(c.seed.join('\n'), emptyScene()).scene, true)
                setMsg(`چالش «${c.title}» — شکل آغازین بارگذاری شد`)
              }
            }}
            scene={scene}
            onLoadSeed={(sc) => {
              commitScene(sc, true)
              setMsg('شکل آغازین بارگذاری شد')
            }}
          />

          <DataPanel />

          <TransformPanel scene={scene} onChange={(sc) => commitScene(sc, true)} onMessage={setMsg} />

          <ConstructionPanel />

          <StoryPanel onLoad={(sc) => commitScene(sc, true)} />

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

      {studio && (
        <GeoStudio
          scene={scene}
          onScene={(sc, force) => commitScene(sc, force)}
          onClose={() => {
            setStudio(false)
            if (studioDirect) navigate('/lab', { replace: true })
          }}
          initialTool={tool}
          selected={selected}
          onSelected={setSelected}
          files={files}
          onFiles={setFiles}
          grid={grid}
          axes={axes}
          labels={labels}
          onGrid={setGrid}
          onAxes={setAxes}
          onLabels={setLabels}
          onExportSvg={exportSvg}
          onPrint={() => {
            setPrinting(true)
            window.setTimeout(() => window.print(), 250)
          }}
          onHelp={() => setShowHelp((x) => !x)}
          canUndo={past.current.length > 0}
          canRedo={future.current.length > 0}
          onUndo={undo}
          onRedo={redo}
        />
      )}

      {printing && <PrintSheet scene={scene} title={fileName || 'شکل هندسی'} />}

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
          <li>
            حل‌گر معادله و هندسهٔ سه‌بعدی ندارد؛ هدف هندسهٔ کلاس نهم است. (جدول داده، رگرسیون خطی، مخروطی‌ها، کارتابل
            تبدیل‌ها و تایم‌لاین شکل را دارد.)
          </li>
          <li>اسکریپت کاربر اجرا نمی‌شود؛ فقط ابزارها و دستورهای فهرست‌شده.</li>
          <li>رسم آزاد با قلم و «حدس شیء» ندارد؛ نقطه روی شبکه و نقطه‌های موجود می‌چسبد.</li>
          <li>
            خروجی PDF با پنجرهٔ چاپ مرورگر ساخته می‌شود؛ ذخیرهٔ مستقیم فایل PDF در مرورگر دارد اما صفحه‌بندی سند را مرورگر
            تعیین می‌کند.
          </li>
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
  'k = Conic(A, B, C, D, E)',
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

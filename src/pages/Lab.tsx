import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { GeoWorkspace } from '../components/GeoWorkspace'
import { TextInput } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { SCRIPT_PRESETS, runScript } from '../lib/geo/commands'
import { emptyScene, evaluateScene } from '../lib/geo/scene'
import type { Scene } from '../lib/geo/scene'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── آزمایشگاه ریاضی ───────────────────
 * کارگاه هندسه با زبان دستور (نقطه، خط، دایره، مخروطی، تابع، تبدیل،
 * اسلایدر، اندازه‌گیری)، ذخیره و بازکردن فایل شکل، به‌همراه کاوش
 * مجموعه‌ها و رادیکال.
 *
 * نکتهٔ صادقانه: این کارگاه برای کلاس نهم ساخته شده و عمداً «کل
 * جئوجبرا» نیست: حل‌گر معادله، جدول داده، سه‌بعدی و اسکریپت‌نویسی
 * ندارد. محدودیت‌ها در همین صفحه نوشته شده‌اند.
 * ────────────────────────────────────────────────────
 */

type Tab = 'board' | 'sets' | 'radicals'

const STORAGE_FILES = `${STORAGE.lab}:files`

type SavedFile = { name: string; at: string; scene: Scene }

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
            نقطه بگذار، خط و دایره بساز، وسط و تقاطع و تصویر بگیر، اسلایدر بگذار، تابع رسم کن و اندازه‌ها را زنده ببین.
            همهٔ اجزا به هم وابسته‌اند: رأس را بکش، بقیه خودشان به‌روز می‌شوند.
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

function Board() {
  const [scene, setScene] = useState<Scene>(() => emptyScene())
  const [files, setFiles] = useStored<SavedFile[]>(STORAGE_FILES, [])
  const [name, setName] = useState('')
  const [openName, setOpenName] = useState<string | null>(null)
  const ev = useMemo(() => evaluateScene(scene), [scene])

  function loadPreset(script: string) {
    const r = runScript(script, emptyScene())
    setScene(r.scene)
  }

  function save() {
    const label = name.trim() || `شکل ${files.length + 1}`
    const at = new Date().toISOString()
    setFiles((prev) => [{ name: label, at, scene }, ...prev].slice(0, 12))
    setName('')
  }

  function loadFile(f: SavedFile) {
    setScene(f.scene)
    setOpenName(f.name)
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ name: openName ?? 'شکل', scene }, null, 2)], { type: 'application/json' })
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
          setScene(data.scene)
          setOpenName('فایل وارد‌شده')
        }
      } catch {
        /* فایل نامعتبر: بی‌صدا رد می‌شود تا شکل فعلی از بین نرود */
      }
    }
    reader.readAsText(file)
  }

  const errors = Object.keys(ev.errors)

  return (
    <div className="stack">
      <GeoWorkspace scene={scene} onChange={setScene} span={14} />

      <div className="lab-grid">
        <Card title="شکل‌های آماده" subtitle="هر کدام با دستور ساخته می‌شود، پس قابل ویرایش است">
          <div className="row">
            {SCRIPT_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                className="chip"
                onClick={() => loadPreset(p.script)}
                title={p.script}
              >
                {p.title}
              </button>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setScene(emptyScene())}>
              بوم خالی
            </Button>
          </div>
          {openName && <p className="text-xs text-muted">باز: {openName}</p>}
        </Card>

        <Card title="فایل شکل" subtitle="روی همین دستگاه ذخیره می‌شود؛ فایل JSON هم می‌گیری">
          <div className="row">
            <TextInput
              label="نام فایل"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً: نیمسازها"
            />
            <Button variant="primary" size="sm" onClick={save}>
              ذخیره
            </Button>
            <Button variant="outline" size="sm" onClick={exportJson}>
              بارگیری JSON
            </Button>
          </div>
          <label className="lab-range" style={{ marginTop: 'var(--sp-2)' }}>
            <span>بازکردن فایل JSON</span>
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
          {files.length === 0 ? (
            <p className="text-xs text-muted">هنوز شکلی ذخیره نکرده‌ای.</p>
          ) : (
            <ul className="gw-list" style={{ maxHeight: '10rem' }}>
              {files.map((f) => (
                <li key={`${f.name}-${f.at}`}>
                  <button type="button" className="gw-item" onClick={() => loadFile(f)}>
                    <span className="gw-item__dot" aria-hidden="true">
                      ◻
                    </span>
                    <span className="gw-item__label">{f.name}</span>
                    <span className="gw-item__def">{new Date(f.at).toLocaleDateString('fa-IR')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="وضعیت شکل"
        actions={
          <Badge tone={errors.length ? 'warn' : 'ok'}>
            {errors.length ? `${toFaDigits(errors.length)} خطا` : 'سالم'}
          </Badge>
        }
      >
        {errors.length === 0 ? (
          <p className="text-sm">
            همهٔ اجزا ساخته شدند: {toFaDigits(Object.keys(ev.points).length)} نقطه و {toFaDigits(ev.objects.length)} شیء.
          </p>
        ) : (
          <ul className="rules-list">
            {errors.map((id) => {
              const ent = scene.entities.find((e) => e.id === id)
              return (
                <li key={id}>
                  <strong className="math">{ent?.label ?? id}</strong> — {ev.errors[id]}
                  {ent?.definition && <span className="text-xs text-muted"> ({ent.definition})</span>}
                </li>
              )
            })}
          </ul>
        )}
        <details className="gw-lib" style={{ maxHeight: 'none' }}>
          <summary className="text-sm">این کارگاه چه کاری نمی‌کند؟ (محدودیت صریح)</summary>
          <ul className="rules-list">
            <li>حل‌گر معادله و بهینه‌سازی ندارد؛ هدف، هندسهٔ کلاس نهم است.</li>
            <li>سه‌بعدی، جدول داده و رگرسیون ندارد.</li>
            <li>اسکریپت کاربر اجرا نمی‌شود؛ فقط دستورهای همین فهرست.</li>
            <li>زبان دستور، قرارداد همین کارگاه است و صددرصد با جئوجبرا یکسان نیست.</li>
            <li>هیچ داده‌ای به سرور نمی‌رود؛ ذخیره روی همین دستگاه و فایل JSON است.</li>
          </ul>
        </details>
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
        <p className="text-xs text-muted">رابطهٔ همیشگی: اندازهٔ اجتماع = اندازهٔ A + اندازهٔ B − اندازهٔ اشتراک.</p>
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
          بررسی:{' '}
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

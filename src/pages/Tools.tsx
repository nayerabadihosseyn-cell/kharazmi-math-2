import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { Banner, Card, Empty, PageHead, ProgressBar, Status, Stat } from '../components/ui'
import { faDate, toFa } from '../lib/format'
import { allTopics, chapters, findTopic } from '../data/curriculum'
import { topicMastery } from '../lib/analytics'

/* ------------------------------ پی‌دی‌اف‌خوان ---------------------------- */
/**
 * پی‌دی‌اف‌خوان آموزشی:
 * - فایل فقط در حافظهٔ مرورگر پردازش می‌شود و هیچ‌جا آپلود نمی‌شود.
 * - لایهٔ متن استخراج می‌شود تا «هایلایت جمله» و «یادداشت» واقعی ممکن باشد.
 * الهام از مفهوم PDF Annotator، بدون هیچ کد یا طراحی کپی‌شده.
 */
export function PdfReader() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [pages, setPages] = useState<{ num: number; text: string }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<{ page: number; sentence: string } | null>(null)
  const [highlights, setHighlights] = useState<{ id: string; page: number; sentence: string; color: string }[]>([])
  const [note, setNote] = useState('')
  const [notes, setNotes] = useState<{ id: string; text: string; page: number | null; at: number }[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const load = async (file: File) => {
    setBusy(true)
    setError(null)
    setPages([])
    setFileName(file.name)
    try {
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      const buf = await file.arrayBuffer()
      const doc = await pdfjs.getDocument({ data: buf }).promise
      const out: { num: number; text: string }[] = []
      const max = Math.min(doc.numPages, 40)
      for (let i = 1; i <= max; i++) {
        const page = await doc.getPage(i)
        const content = await page.getTextContent()
        const text = content.items.map((it) => ('str' in it ? it.str : '')).join(' ')
        out.push({ num: i, text })
      }
      setPages(out)
      if (doc.numPages > 40) setError(`این فایل ${doc.numPages} صفحه دارد؛ فقط ۴۰ صفحهٔ اول استخراج شد (برای کارایی).`)
    } catch (e) {
      setError(e instanceof Error ? `خواندن فایل ناموفق بود: ${e.message}` : 'خواندن فایل ناموفق بود.')
    } finally {
      setBusy(false)
    }
  }

  const sentences = (text: string) => text.split(/(?<=[.!?؟])\s+/).filter((s) => s.trim().length > 3)

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="پی‌دی‌اف‌خوان آموزشی" desc="فایل را انتخاب کن؛ متن استخراج می‌شود تا بتوانی جمله را هایلایت کنی و یادداشت بگذاری. فایل هیچ‌جا آپلود نمی‌شود." badge={<Status value="فعال" title="استخراج متن و حاشیه‌نویسی کار می‌کند؛ برای PDFهای تصویری (اسکن‌شده) متن استخراج نمی‌شود." />} />

      <Banner kind="info" title="حریم خصوصی">
        پردازش PDF کاملاً محلی است (pdf.js در مرورگر). هیچ فایلی به سرور فرستاده نمی‌شود. فایل‌های دارای حق نشر را
        بدون اجازه بارگذاری نکن.
      </Banner>

      <Card title="انتخاب فایل">
        <div className="dropzone" onClick={() => inputRef.current?.click()} onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()} role="button" tabIndex={0} aria-label="انتخاب فایل PDF">
          <span aria-hidden="true" style={{ fontSize: '2rem' }}>
            📄
          </span>
          <p style={{ margin: '6px 0 0' }}>{fileName ?? 'فایل PDF را انتخاب کن یا اینجا رها کن'}</p>
          <small className="muted">پردازش محلی · حداکثر ۴۰ صفحه برای استخراج متن</small>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) load(f)
          }}
        />
        {busy && <p className="muted" style={{ marginTop: 10 }}>در حال استخراج متن…</p>}
        {error && <p className="error-text" style={{ marginTop: 10 }}>{error}</p>}
      </Card>

      {pages.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(280px,340px)', alignItems: 'start' }}>
          <Card title="متن سند" subtitle="روی هر جمله کلیک کن تا هایلایت شود">
            <div className="pdf-text">
              {pages.map((p) => (
                <div key={p.num}>
                  <p className="pdf-page-num">صفحهٔ {toFa(p.num)}</p>
                  {sentences(p.text).map((s, i) => {
                    const isHl = highlights.some((h) => h.page === p.num && h.sentence === s)
                    return (
                      <span
                        key={`${p.num}-${i}`}
                        className={`sent${isHl ? ' hl' : ''}${selected?.page === p.num && selected.sentence === s ? ' sel' : ''}`}
                        onClick={() => setSelected({ page: p.num, sentence: s })}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && setSelected({ page: p.num, sentence: s })}
                      >
                        {s}{' '}
                      </span>
                    )
                  })}
                </div>
              ))}
            </div>
          </Card>
          <div className="stack">
            <Card title="حاشیه‌نویسی">
              {selected ? (
                <>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    صفحهٔ {toFa(selected.page)}
                  </p>
                  <p className="quote">«{selected.sentence.slice(0, 160)}»</p>
                  <div className="row" style={{ gap: 6 }}>
                    {[
                      ['#fde68a', 'زرد'],
                      ['#bbf7d0', 'سبز'],
                      ['#bfdbfe', 'آبی'],
                      ['#fecaca', 'صورتی'],
                    ].map(([c, l]) => (
                      <button
                        key={c}
                        className="color-dot"
                        style={{ background: c }}
                        aria-label={`هایلایت ${l}`}
                        onClick={() => setHighlights((h) => (h.some((x) => x.page === selected.page && x.sentence === selected.sentence) ? h.filter((x) => !(x.page === selected.page && x.sentence === selected.sentence)) : [...h, { id: `h-${Date.now()}`, page: selected.page, sentence: selected.sentence, color: c }]))}
                      />
                    ))}
                  </div>
                  <div className="field" style={{ marginTop: 10 }}>
                    <label htmlFor="pdf-note">یادداشت روی این جمله</label>
                    <textarea id="pdf-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!note.trim()}
                    onClick={() => {
                      setNotes((n) => [{ id: `n-${Date.now()}`, text: note, page: selected.page, at: Date.now() }, ...n])
                      setNote('')
                    }}
                  >
                    ثبت یادداشت
                  </button>
                  <p className="muted small" style={{ marginTop: 8 }}>
                    برای ذخیرهٔ دائمی حاشیه‌نویسی‌ها، از «دانلود یادداشت‌ها» استفاده کن.
                  </p>
                </>
              ) : (
                <p className="muted" style={{ margin: 0 }}>اول یک جمله از متن را انتخاب کن.</p>
              )}
            </Card>
            <Card title="یادداشت‌ها" actions={<button className="btn btn-sm btn-outline" disabled={notes.length === 0} onClick={() => downloadText(notes.map((n) => `[صفحهٔ ${n.page}] ${n.text}`).join('\n'))}>دانلود</button>}>
              {notes.length === 0 ? (
                <p className="muted small" style={{ margin: 0 }}>هنوز یادداشتی ثبت نشده.</p>
              ) : (
                <ul className="note-list">
                  {notes.map((n) => (
                    <li key={n.id}>
                      <span className="badge">ص {toFa(n.page ?? 0)}</span>
                      <p style={{ margin: '2px 0 0' }}>{n.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="نشانک‌ها">
              <p className="muted small" style={{ margin: 0 }}>
                {toFa(highlights.length)} جمله هایلایت شده. هایلایت با کلیک روی همان جمله برداشته می‌شود.
              </p>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

function downloadText(text: string, name = 'annotations.txt') {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/* ------------------------------ برنامه‌ریز ----------------------------- */
export function Planner() {
  const { state } = useApp()
  const tm = topicMastery(state.answers)
  const [goal, setGoal] = useState<'تسلط بر فصل ضعیف' | 'آمادگی آزمون' | 'پیشرفت پیوسته'>('تسلط بر فصل ضعیف')
  const [days, setDays] = useState(5)
  const [slots, setSlots] = useState(2)

  const plan = useMemo(() => {
    const weak = [...tm].sort((a, b) => a.mastery - b.mastery)
    const chosen = goal === 'آمادگی آزمون' ? weak.slice(0, days * slots) : weak.filter((t) => t.mastery < 80).slice(0, days * slots)
    const out: { day: number; items: { topicId: string; title: string; kind: string }[] }[] = []
    let k = 0
    for (let d = 1; d <= days; d++) {
      const items = []
      for (let s = 0; s < slots; s++) {
        const t = chosen[k % Math.max(chosen.length, 1)]
        k++
        if (!t) continue
        items.push({ topicId: t.topicId, title: t.title, kind: s === 0 ? 'درس + نمونهٔ حل‌شده' : 'تمرین هدفمند' })
      }
      out.push({ day: d, items })
    }
    return out
  }, [goal, days, slots, tm])

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="برنامه‌ریز درسی" desc="برنامه بر اساس هدف، تعداد روز و تسلط فعلی تو ساخته می‌شود." badge={<Status value="فعال" />} />
      <Card title="تنظیمات">
        <div className="settings-grid">
          <div className="field">
            <label htmlFor="pl-goal">هدف</label>
            <select id="pl-goal" className="input" value={goal} onChange={(e) => setGoal(e.target.value as typeof goal)}>
              <option>تسلط بر فصل ضعیف</option>
              <option>آمادگی آزمون</option>
              <option>پیشرفت پیوسته</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pl-days">تعداد روز: {toFa(days)}</label>
            <input id="pl-days" type="range" min={3} max={14} value={days} onChange={(e) => setDays(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="pl-slots">جلسه در روز: {toFa(slots)}</label>
            <input id="pl-slots" type="range" min={1} max={4} value={slots} onChange={(e) => setSlots(Number(e.target.value))} />
          </div>
        </div>
      </Card>
      <div className="grid grid-3">
        {plan.map((d) => (
          <Card key={d.day} title={`روز ${toFa(d.day)}`}>
            <ul className="plan-list">
              {d.items.map((it, i) => (
                <li key={i}>
                  <Link to={`/learn/${it.topicId}`}>{it.title}</Link>
                  <small className="muted">{it.kind}</small>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <Banner kind="info" title="واقع‌بینی">
        این برنامه پیشنهاد است، نه تعهد. اگر یک روز عقب افتادی، برنامه خودش را تنظیم نمی‌کند — دوباره بسازش.
      </Banner>
    </div>
  )
}

/* -------------------------------- تقویم ------------------------------- */
type Ev = { id: string; date: string; title: string; kind: 'آزمون' | 'تکلیف' | 'یادآور' | 'رویداد' }

export function Calendar() {
  const { state, pushNotification } = useApp()
  const [events, setEvents] = useState<Ev[]>([
    { id: 'e1', date: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), title: 'آزمون آزمایشی فصل ۱ و ۲', kind: 'آزمون' },
    { id: 'e2', date: new Date(Date.now() + 1 * 864e5).toISOString().slice(0, 10), title: 'تکلیف تمرین رادیکال', kind: 'تکلیف' },
  ])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<Ev['kind']>('یادآور')

  const upcoming = [...events].sort((a, b) => a.date.localeCompare(b.date)).filter((e) => e.date >= new Date().toISOString().slice(0, 10))

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="تقویم درسی" desc="تکلیف، آزمون، رویداد و یادآور — در یک نگاه." badge={<Status value="فعال" />} />
      <div className="grid grid-4">
        <Stat icon="📅" value={toFa(upcoming.length)} label="رویداد پیش‌رو" />
        <Stat icon="📝" value={toFa(events.filter((e) => e.kind === 'آزمون').length)} label="آزمون ثبت‌شده" tone="warn" />
        <Stat icon="📌" value={toFa(events.filter((e) => e.kind === 'تکلیف').length)} label="تکلیف" />
        <Stat icon="🔔" value={toFa(state.notifications.length)} label="اعلان" tone="ok" />
      </div>
      <Card title="افزودن رویداد">
        <div className="settings-grid">
          <div className="field">
            <label htmlFor="ev-t">عنوان</label>
            <input id="ev-t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً مرور فصل ۵" />
          </div>
          <div className="field">
            <label htmlFor="ev-d">تاریخ</label>
            <input id="ev-d" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ev-k">نوع</label>
            <select id="ev-k" className="input" value={kind} onChange={(e) => setKind(e.target.value as Ev['kind'])}>
              <option>یادآور</option>
              <option>آزمون</option>
              <option>تکلیف</option>
              <option>رویداد</option>
            </select>
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm"
          disabled={!title.trim()}
          onClick={() => {
            setEvents((e) => [...e, { id: `e-${Date.now()}`, date, title: title.trim(), kind }])
            pushNotification({ kind: 'یادآور', title: 'رویداد ثبت شد', body: `${title} — ${date}` })
            setTitle('')
          }}
        >
          افزودن
        </button>
      </Card>
      <Card title="رویدادها">
        {upcoming.length === 0 ? (
          <Empty icon="📅" title="رویدادی نیست" />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>عنوان</th>
                  <th>نوع</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.date).toLocaleDateString('fa-IR')}</td>
                    <td>{e.title}</td>
                    <td>
                      <span className={`badge ${e.kind === 'آزمون' ? 'badge-danger' : e.kind === 'تکلیف' ? 'badge-warn' : ''}`}>{e.kind}</span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-ghost" onClick={() => setEvents((s) => s.filter((x) => x.id !== e.id))}>
                        حذف
                      </button>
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

/* ----------------------------- آزمون سراسری --------------------------- */
export function NationalExam() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="آزمون سراسری دوهفته‌ای" desc="آزمون هماهنگ با مباحث مشخص، زمان‌بندی، و بازخورد پس از آزمون." badge={<Status value="نیازمند اتصال پشتیبان" />} />
      <Banner kind="warn" title="این آزمون واقعی نیست">
        برگزاری آزمون هماهنگ میان دانش‌آموزان به پایگاه داده، زمان‌بندی سرور و کاربران واقعی نیاز دارد. در این نسخه فقط
        صفحهٔ اطلاع‌رسانی آماده است — نه آزمون سراسری واقعی.
      </Banner>
      <div className="grid grid-3">
        <Card title="چرخهٔ پیشنهادی">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>هر دو هفته، یک آزمون هماهنگ</li>
            <li>مباحث از قبل اعلام می‌شود</li>
            <li>بازخورد و تحلیل ۲۴ ساعت بعد</li>
            <li>رتبه‌بندی منصفانه بر اساس دقت و پیشرفت</li>
          </ul>
        </Card>
        <Card title="برای فعال‌سازی چه لازم است؟">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>Supabase (جدول آزمون و پاسخ‌ها)</li>
            <li>زمان‌بند سرور برای باز و بسته‌شدن آزمون</li>
            <li>حداقل یک گروه کاربران واقعی</li>
          </ul>
        </Card>
        <Card title="جایگزین در دسترس">
          <p className="muted" style={{ marginTop: 0 }}>
            اکنون می‌توانی از «آزمون‌ساز» استفاده کنی که همان سؤالات را با تحلیل محلی ارائه می‌دهد.
          </p>
          <Link className="btn btn-primary btn-sm" to="/exam">
            رفتن به آزمون‌ساز
          </Link>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------ باشگاه نخبگان ------------------------- */
export function Elite() {
  const hard = useMemo(() => chapters, [])
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="باشگاه نخبگان ریاضی" desc="مسئله‌های پیشرفته و چالش‌های گروهی برای آمادگی سمپاد." badge={<Status value="آزمایشی" title="مسئله‌ها تألیفی و محدودند." />} />
      <Banner kind="info" title="سطح واقعی">
        سؤال‌های سطح «چالشی» در بانک فعلی محدود است. به‌جای ادعای پوشش کامل سمپاد، تعداد و منبع صادقانه اعلام می‌شود.
      </Banner>
      <div className="grid grid-2">
        {hard.slice(0, 6).map((c) => (
          <Card key={c.id} title={`چالش ${c.title}`} subtitle={c.description}>
            <div className="row" style={{ gap: 6 }}>
              <Link className="btn btn-sm btn-primary" to={`/practice`}>
                تمرین پیشرفته
              </Link>
              <Link className="btn btn-sm btn-outline" to={`/learn/${c.topics[c.topics.length - 1].id}`}>
                درس پیشرفته
              </Link>
            </div>
          </Card>
        ))}
      </div>
      <Card title="مسئلهٔ نمونه">
        <p style={{ marginTop: 0 }}>
          در یک مدرسه ۱۰۰ دانش‌آموز، ۵۵ نفر عضو باشگاه ریاضی و ۴۰ نفر باشگاه رباتیک‌اند و ۲۵ نفر هر دو. چند نفر عضو
          هیچ‌کدام نیستند؟
        </p>
        <Link className="btn btn-sm btn-outline" to="/bank">
          دیدن راه‌حل در بانک سؤال
        </Link>
      </Card>
    </div>
  )
}

/* ------------------------------ بازی‌ها ------------------------------- */
export function Games() {
  const { addXp, pushNotification } = useApp()
  const [game, setGame] = useState<'mental' | 'match'>('mental')
  const [a, setA] = useState(7)
  const [b, setB] = useState(8)
  const [guess, setGuess] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const [score, setScore] = useState(0)
  const [pairs] = useState(() => shuffle([['√۷۲', '۶√۲'], ['(x+۵)²', 'x²+۱۰x+۲۵'], ['۲⁻³', '۱/۸'], ['۰٫۵', '۱/۲'], ['۳⁴', '۸۱'], ['a²−b²', '(a−b)(a+b)']]))
  const [picked, setPicked] = useState<string[]>([])
  const [matched, setMatched] = useState<string[]>([])

  const newRound = () => {
    setA(Math.floor(Math.random() * 12) + 2)
    setB(Math.floor(Math.random() * 12) + 2)
    setGuess('')
    setFeedback(null)
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="بازی‌های آموزشی" desc="تمرین ذهنی و تطبیق مفاهیم — کوتاه، بدون امتیاز ساختگی." badge={<Status value="فعال" />} />
      <div className="row" style={{ gap: 6 }}>
        <button className="chip" aria-pressed={game === 'mental'} onClick={() => setGame('mental')}>
          🧮 ضرب ذهنی
        </button>
        <button className="chip" aria-pressed={game === 'match'} onClick={() => setGame('match')}>
          🔗 تطبیق مفاهیم
        </button>
        <span className="badge badge-brand">امتیاز این نشست: {toFa(score)}</span>
      </div>

      {game === 'mental' && (
        <Card title="حاصل‌ضرب را سریع بگو">
          <p className="game-question math" style={{ fontSize: '2rem', display: 'block', textAlign: 'center', padding: 20 }}>
            {toFa(a)} × {toFa(b)} = ؟
          </p>
          <form
            className="row"
            style={{ justifyContent: 'center', gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault()
              const v = Number(guess.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))
              const ok = v === a * b
              setFeedback({ ok, msg: ok ? 'درست! 🎉' : `جواب ${toFa(a * b)} بود. دوباره امتحان کن.` })
              if (ok) {
                setScore((s) => s + 1)
                addXp(3)
                pushNotification({ kind: 'سیستم', title: 'امتیاز بازی', body: '+۳ XP برای ضرب ذهنی' })
                setTimeout(newRound, 500)
              }
            }}
          >
            <input className="input" style={{ maxWidth: 140, textAlign: 'center' }} value={guess} onChange={(e) => setGuess(e.target.value)} inputMode="numeric" aria-label="پاسخ" />
            <button className="btn btn-primary" type="submit">
              بررسی
            </button>
            <button className="btn btn-ghost" type="button" onClick={newRound}>
              سؤال تازه
            </button>
          </form>
          {feedback && <p className={`feedback ${feedback.ok ? 'ok' : 'no'}`} style={{ marginTop: 12 }}>{feedback.msg}</p>}
        </Card>
      )}

      {game === 'match' && (
        <Card title="هر عبارت را به معادلش وصل کن">
          <div className="match-grid">
            {pairs.flat().map((cell) => {
              const isMatched = matched.includes(cell)
              const isPicked = picked.includes(cell)
              return (
                <button
                  key={cell}
                  className={`match-cell${isMatched ? ' matched' : ''}${isPicked ? ' picked' : ''}`}
                  disabled={isMatched}
                  onClick={() => {
                    if (picked.length === 0) {
                      setPicked([cell])
                      return
                    }
                    const other = picked[0]
                    const pair = pairs.find((p) => p.includes(other))
                    if (pair && pair.includes(cell) && cell !== other) {
                      setMatched((m) => [...m, cell, other])
                      setPicked([])
                      setScore((s) => s + 2)
                      addXp(2)
                    } else {
                      setPicked([cell])
                    }
                  }}
                >
                  {cell}
                </button>
              )
            })}
          </div>
          <p className="muted small" style={{ margin: '10px 0 0' }}>
            {toFa(matched.length / 2)} جفت از {toFa(pairs.length)} جفت پیدا شد.
          </p>
        </Card>
      )}
    </div>
  )
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

/* ------------------------------ سلامت روان --------------------------- */
export function Wellbeing() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="انگیزه و سلامت روان در مسیر تحصیل" desc="محتوای حمایتی دربارهٔ برنامه‌ریزی، اضطراب امتحان و انگیزه." badge={<Status value="آزمایشی" title="متن‌ها عمومی‌اند و جای مشاوره تخصصی را نمی‌گیرند." />} />
      <Banner kind="warn" title="این بخش تشخیص یا درمان نیست">
        محتوای این صفحه عمومی و آموزشی است. اگر اضطراب یا فشار روانی ادامه‌دار است، با خانواده و مشاور مدرسه صحبت کن.
        مطالب حساس باید با نظارت متخصص تأیید شوند و تأیید فعلی انجام نشده است.
      </Banner>
      {[
        { t: 'اضطراب امتحان: سه قدم عملی', b: '۱) امتحان را به قطعات کوچک تقسیم کن. ۲) قبل از شروع، دو مسئلهٔ آسان حل کن تا مغز گرم شود. ۳) به‌جای «باید عالی باشم» بگو «می‌خواهم تلاشم را بکنم».' },
        { t: 'برنامه‌ریزی واقع‌بینانه', b: '۲۵ دقیقه تمرکز + ۵ دقیقه استراحت، حداکثر چهار دوره در روز. برنامه‌ای که هیچ وقت استراحت ندارد، در عمل اجرا نمی‌شود.' },
        { t: 'انگیزه: نتیجهٔ کوچک برنده است', b: 'هر روز یک چیز کوچک را تمام کن. پیشرفت اندازه‌گیری‌شده در این سامانه، دقیقاً برای همین است: دیدن اینکه دیروز کجا بودی و امروز کجایی.' },
        { t: 'خواب و حافظه', b: 'کم‌خوابی حافظهٔ کاری را مختل می‌کند؛ شب قبل از آزمون، مرور سنگین کمتر از خواب کافی ارزش دارد.' },
      ].map((s) => (
        <Card key={s.t} title={s.t}>
          <p style={{ margin: 0 }}>{s.b}</p>
        </Card>
      ))}
    </div>
  )
}

/* ------------------------------ انتخاب رشته -------------------------- */
export function Careers() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="انتخاب رشته و مسیر ریاضی‌فیزیک" desc="درس‌ها، مهارت‌ها و مسیرهای تحصیلی-شغلی، با تأکید بر مشورت با خانواده و مشاور." badge={<Status value="آزمایشی" title="اطلاعات عمومی است؛ مقررات رشته هر سال تغییر می‌کند." />} />
      <Banner kind="warn" title="مشورت تخصصی">
        انتخاب رشته به نمرات، علاقه و مقررات جاری آموزش‌وپرورش بستگی دارد. این صفحه فقط تصویر کلی می‌دهد؛ تصمیم نهایی را
        با خانواده و مشاور مدرسه بگیر.
      </Banner>
      <div className="grid grid-2">
        <Card title="رشتهٔ ریاضی و فیزیک چیست؟">
          <p className="muted" style={{ marginTop: 0 }}>
            رشته‌ای برای دانش‌آموزانی که از استدلال، محاسبه و حل مسئله لذت می‌برند. پایهٔ ریاضی قوی در این رشته، درهای
            زیادی باز می‌کند.
          </p>
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>درس‌های کلیدی: حسابان، هندسه، فیزیک، شیمی</li>
            <li>مهارت‌های مهم: استدلال منطقی، مدل‌سازی، تحمل ابهام</li>
            <li>ترکیب با برنامه‌نویسی بسیار رایج است</li>
          </ul>
        </Card>
        <Card title="مسیرهای تحصیلی-شغلی نمونه">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>مهندسی (کامپیوتر، برق، مکانیک، عمران)</li>
            <li>ریاضی محض و کاربردی، آمار و داده</li>
            <li>فیزیک و علوم پایه</li>
            <li>اقتصاد و مالی کمی</li>
            <li>معلمی و پژوهش</li>
          </ul>
        </Card>
      </div>
      <Card title="چطور تصمیم بگیرم؟">
        <ol style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>سه مبحثی را که بیشتر دوست داشتی در این سامانه بنویس.</li>
          <li>با یک دانشجو یا شاغل در آن حوزه ده دقیقه گفت‌وگو کن.</li>
          <li>مقررات جاری رشته را از منبع رسمی آموزش‌وپرورش بررسی کن.</li>
          <li>با مشاور مدرسه و خانواده جمع‌بندی کن.</li>
        </ol>
      </Card>
    </div>
  )
}

/* ------------------------------- پروفایل ----------------------------- */
export function Profile() {
  const { state, setState } = useApp()
  const p = state.profile
  const badges = [
    { id: 'b-first', label: 'نخستین قدم', desc: 'اولین آزمون را تمام کرد', got: state.answers.length > 0 },
    { id: 'b-focus', label: 'متمرکز', desc: 'اولین جلسهٔ مطالعه را ثبت کرد', got: state.studySessions.length > 0 },
    { id: 'b-note', label: 'نکته‌نویس', desc: 'اولین نکته را نوشت', got: state.notes.length > 0 },
    { id: 'b-master', label: 'مسلط', desc: 'یک مبحث را تکمیل کرد', got: state.completedTopics.length > 0 },
    { id: 'b-streak', label: 'پیوسته', desc: 'در دو روز متفاوت تمرین کرد', got: new Set(state.answers.map((a) => new Date(a.at).toDateString())).size >= 2 },
  ]

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="پروفایل من" desc="نام مستعار، نشان‌ها و آثار. انتشار عمومی اختیاری و پیش‌فرض خاموش است." badge={<Status value="آزمایشی" />} />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(280px,340px)', alignItems: 'start' }}>
        <div className="stack">
          <Card>
            <div className="profile-head">
              <span className="avatar" aria-hidden="true">
                {p.avatar}
              </span>
              <div>
                <h2 style={{ margin: 0 }}>{p.alias}</h2>
                <p className="muted small" style={{ margin: 0 }}>
                  {p.role} · پایهٔ {p.grade} · {p.region}
                </p>
                <div className="row" style={{ gap: 6, marginTop: 6 }}>
                  <span className="badge badge-brand">{toFa(p.xp)} XP</span>
                  <span className="badge">{toFa(state.completedTopics.length)} مبحث</span>
                  <span className="badge">{p.publicProfile ? 'پروفایل عمومی روشن' : 'پروفایل خصوصی'}</span>
                </div>
              </div>
            </div>
          </Card>

          <Card title="نشان‌ها">
            <div className="badge-grid">
              {badges.map((b) => (
                <div key={b.id} className={`badge-tile${b.got ? ' got' : ''}`}>
                  <span aria-hidden="true">{b.got ? '🏅' : '🔒'}</span>
                  <strong>{b.label}</strong>
                  <small>{b.desc}</small>
                </div>
              ))}
            </div>
          </Card>

          <Card title="آثار من">
            <ul style={{ margin: 0, paddingInlineStart: 18 }}>
              <li>{toFa(state.notes.length)} نکته در دفترچه</li>
              <li>{toFa(state.savedQuestions.length)} سؤال ذخیره‌شده</li>
              <li>{toFa(state.teams.length)} تیم درسی</li>
            </ul>
          </Card>
        </div>

        <Card title="ویرایش پروفایل">
          <div className="field">
            <label htmlFor="pf-alias">نام مستعار</label>
            <input id="pf-alias" className="input" value={p.alias} onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, alias: e.target.value } }))} />
          </div>
          <div className="field">
            <label htmlFor="pf-avatar">آواتار</label>
            <select id="pf-avatar" className="input" value={p.avatar} onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, avatar: e.target.value } }))}>
              {['🦉', '🦊', '🐬', '🚀', '🌟', '🧠', '🎯', '📐'].map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </div>
          <label className="row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={p.publicProfile} onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, publicProfile: e.target.checked } }))} />
            <span className="small">پروفایل عمومی من نمایش داده شود (فقط نام مستعار و نشان‌ها)</span>
          </label>
          <Banner kind="info" title="اطلاعات خصوصی">
            نام واقعی، شمارهٔ تماس، نشانی، کد ملی و مدرسه هرگز عمومی نمی‌شوند و در این پروفایل جمع‌آوری نمی‌شوند.
          </Banner>
          <Link to="/settings" className="btn btn-outline btn-sm btn-block" style={{ marginTop: 8 }}>
            تنظیمات بیشتر
          </Link>
        </Card>
      </div>
    </div>
  )
}

export function Settings() {
  const { state, setState, reset, exportState, importState, pushNotification } = useApp()
  const [json, setJson] = useState('')
  const [msg, setMsg] = useState('')

  const download = () => {
    const blob = new Blob([exportState()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'riazi-yar-backup.json'
    a.click()
    URL.revokeObjectURL(url)
    pushNotification({ kind: 'سیستم', title: 'پشتیبان ساخته شد', body: 'فایل پشتیبان دانلود شد.' })
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="تنظیمات" desc="نقش، ظاهر، هدف روزانه و مدیریت داده‌ها." />
      <div className="grid grid-2">
        <Card title="ظاهر">
          <div className="field">
            <label htmlFor="th">پوسته</label>
            <select id="th" className="input" value={state.settings.theme} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, theme: e.target.value as 'light' | 'dark' } }))}>
              <option value="light">روشن</option>
              <option value="dark">تیره</option>
            </select>
          </div>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={state.settings.reducedMotion} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, reducedMotion: e.target.checked } }))} />
            <span>کاهش حرکت و انیمیشن (دسترس‌پذیری)</span>
          </label>
        </Card>
        <Card title="یادگیری">
          <div className="field">
            <label htmlFor="dg">هدف مطالعهٔ روزانه: {toFa(state.settings.dailyGoalMinutes)} دقیقه</label>
            <input id="dg" type="range" min={10} max={90} step={5} value={state.settings.dailyGoalMinutes} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, dailyGoalMinutes: Number(e.target.value) } }))} />
          </div>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={state.settings.soundOn} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, soundOn: e.target.checked } }))} />
            <span>صدای پایان تایمر</span>
          </label>
        </Card>
      </div>

      <Card title="دادهٔ من">
        <p className="muted" style={{ marginTop: 0 }}>
          همهٔ داده‌های این حساب (پاسخ‌ها، یادداشت‌ها، جلسات مطالعه) در همین مرورگر ذخیره می‌شوند. می‌توانی پشتیبان
          بگیری یا همه را پاک کنی.
        </p>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={download}>
            دانلود پشتیبان (JSON)
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              if (confirm('همهٔ داده‌های محلی پاک شود؟ این کار برگشت‌پذیر نیست.')) {
                reset()
                setMsg('همهٔ داده‌ها پاک شد.')
              }
            }}
          >
            بازنشانی همهٔ داده‌ها
          </button>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="imp">بازیابی از فایل پشتیبان</label>
          <textarea id="imp" className="input" value={json} onChange={(e) => setJson(e.target.value)} placeholder="محتوای JSON پشتیبان را اینجا بچسبان" dir="ltr" />
        </div>
        <button
          className="btn btn-outline btn-sm"
          disabled={!json.trim()}
          onClick={() => setMsg(importState(json) ? 'داده‌ها بازیابی شد.' : 'فایل نامعتبر بود.')}
        >
          بازیابی
        </button>
        {msg && <p className="badge badge-ok" style={{ display: 'block', marginTop: 10 }}>{msg}</p>}
      </Card>

      <Card title="دربارهٔ ذخیره‌سازی و حریم خصوصی">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>هیچ داده‌ای به سرور ارسال نمی‌شود (مگر پس از تنظیم Supabase و فعال‌کردن همگام‌سازی).</li>
          <li>اطلاعات حساس مثل کد ملی و شمارهٔ تماس جمع‌آوری نمی‌شود.</li>
          <li>در حالت آفلاین، فقط محتوای عمومی کش می‌شود؛ یادداشت‌ها در دستگاه می‌مانند.</li>
        </ul>
      </Card>
    </div>
  )
}

export { Empty, ProgressBar, findTopic, allTopics, chapters, faDate }

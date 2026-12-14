import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, ProgressBar, StatCard, Tabs } from '../components/Surfaces'
import { Button } from '../components/Button'
import { Select, TextInput } from '../components/Field'
import { Num, toFaDigits, faDate } from '../components/Num'
import { allTopics, chapters } from '../data/curriculum'
import { useProgress } from '../lib/progress'
import { useStored, STORAGE, todayKey } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── مطالعه و برنامه‌ریزی ───────────────────
 * سه ابزار که به هم وصل‌اند:
 *   ۱) تایمر مطالعه با ثبت جلسه و استراحت
 *   ۲) برنامه‌ریز هفتگی بر اساس مبحث‌های ضعیف واقعی دانش‌آموز
 *   ۳) تقویم درسی با رویداد، تکلیف و یادآوری
 *
 * همهٔ داده‌ها روی همین دستگاه می‌مانند و با پنل پیشرفت هم‌خوان‌اند.
 * ───────────────────────────────────────────────────────────
 */

type Tab = 'timer' | 'planner' | 'calendar'

const TABS: { id: Tab; label: string }[] = [
  { id: 'timer', label: 'تایمر مطالعه' },
  { id: 'planner', label: 'برنامه‌ریز هفتگی' },
  { id: 'calendar', label: 'تقویم و یادآور' },
]

type Session = { day: string; minutes: number }
type PlanItem = { id: string; day: string; topic: string; minutes: number; done: boolean }
type Event = { id: string; date: string; title: string; kind: 'آزمون' | 'تکلیف' | 'رویداد'; note: string }

export function Study() {
  const [tab, setTab] = useState<Tab>('timer')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مطالعه و برنامه' }]} />
      <div className="page-head">
        <div>
          <h1>مطالعه و برنامه‌ریزی</h1>
          <p>
            تایمر، برنامهٔ هفتگی و تقویم، همه در یک جا و همه متصل به مبحث‌های واقعی همین درس‌نامه. هیچ‌چیز به سرور
            نمی‌رود و برنامه بر اساس پاسخ‌های واقعی خودت ساخته می‌شود.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="ابزارهای مطالعه" panelId="study" />
      {tab === 'timer' && <TimerPanel />}
      {tab === 'planner' && <PlannerPanel />}
      {tab === 'calendar' && <CalendarPanel />}
    </div>
  )
}

/* ═══════════════════════ تایمر ═══════════════════════ */

const PRESETS = [15, 25, 45]

function TimerPanel() {
  const [minutes, setMinutes] = useState(25)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [sessions, setSessions] = useStored<Session[]>(STORAGE.study, [])
  const tick = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    tick.current = window.setInterval(() => {
      setLeft((v) => (v > 0 ? v - 1 : 0))
    }, 1000)
    return () => {
      if (tick.current) window.clearInterval(tick.current)
    }
  }, [running])

  useEffect(() => {
    if (left === 0 && running) {
      setRunning(false)
      const day = todayKey()
      setSessions((prev) => {
        const found = prev.find((s) => s.day === day)
        return found
          ? prev.map((s) => (s.day === day ? { ...s, minutes: s.minutes + minutes } : s))
          : [...prev, { day, minutes }]
      })
    }
  }, [left, running, minutes, setSessions])

  const today = sessions.find((s) => s.day === todayKey())?.minutes ?? 0
  const weekTotal = useMemo(() => {
    const now = Date.now()
    return sessions
      .filter((s) => {
        const t = new Date(s.day).getTime()
        return now - t < 7 * 86400000
      })
      .reduce((a, s) => a + s.minutes, 0)
  }, [sessions])

  function reset() {
    setRunning(false)
    setLeft(minutes * 60)
  }

  return (
    <div className="lab-grid">
      <Card title="تایمر تمرکز" subtitle="جلسه پس از اتمام خودکار ثبت می‌شود">
        <div className="timer" aria-live="polite">
          <span className="timer__clock math">
            {toFaDigits(String(Math.floor(left / 60)).padStart(2, '0'))}:
            {toFaDigits(String(left % 60).padStart(2, '0'))}
          </span>
          <ProgressBar value={100 - (left / (minutes * 60)) * 100} label="پیشرفت جلسه" showValue={false} />
        </div>

        <div className="lab-modes" role="group" aria-label="مدت جلسه">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className={`chip${minutes === p ? ' chip--active' : ''}`}
              aria-pressed={minutes === p}
              onClick={() => {
                setMinutes(p)
                setLeft(p * 60)
                setRunning(false)
              }}
            >
              {toFaDigits(p)} دقیقه
            </button>
          ))}
        </div>

        <div className="row">
          <Button variant="primary" size="sm" onClick={() => setRunning((r) => !r)}>
            {running ? 'توقف موقت' : 'شروع'}
          </Button>
          <Button variant="outline" size="sm" onClick={reset}>
            از نو
          </Button>
        </div>
        <p className="text-xs text-muted">
          تایمر تا وقتی این صفحه باز است کار می‌کند. اگر تب را ببندی، جلسه ثبت نمی‌شود.
        </p>
      </Card>

      <Card title="زمان مطالعهٔ من">
        <div className="grid grid-2">
          <StatCard icon="⏱" value={<Num value={today} />} label="دقیقه امروز" tone="ok" />
          <StatCard icon="📅" value={<Num value={weekTotal} />} label="دقیقه ۷ روز اخیر" tone="ok" />
        </div>
        {sessions.length === 0 ? (
          <Empty icon="⏳" title="هنوز جلسه‌ای ثبت نشده">
            یک جلسهٔ {toFaDigits(PRESETS[1])} دقیقه‌ای شروع کن.
          </Empty>
        ) : (
          <ul className="study-days">
            {[...sessions]
              .sort((a, b) => (a.day < b.day ? 1 : -1))
              .slice(0, 7)
              .map((s) => (
                <li key={s.day}>
                  <span>{faDate(new Date(s.day).getTime())}</span>
                  <span className="math">{toFaDigits(s.minutes)} دقیقه</span>
                </li>
              ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

/* ═══════════════════════ برنامه‌ریز ═══════════════════════ */

const DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']

function PlannerPanel() {
  const { attempts } = useProgress()
  const [perDay, setPerDay] = useState(45)
  const [goal, setGoal] = useState<'مرور' | 'آزمون' | 'پیشرفت'>('پیشرفت')
  const [plan, setPlan] = useStored<PlanItem[]>(STORAGE.planner, [])

  /** مبحث‌هایی که کمترین تسلط را دارند، از پاسخ‌های واقعی. */
  const weakTopics = useMemo(() => {
    const stats = allTopics.map((t) => {
      const qs = attempts.filter((a) => a.topic === t.id)
      const correct = qs.filter((a) => a.correct).length
      return { id: t.id, title: t.title, answered: qs.length, rate: qs.length ? correct / qs.length : null }
    })
    return stats
      .filter((s) => s.answered > 0)
      .sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1))
      .slice(0, 5)
  }, [attempts])

  function build() {
    const source = weakTopics.length ? weakTopics : allTopics.slice(0, 4).map((t) => ({ id: t.id, title: t.title }))
    const items: PlanItem[] = []
    let i = 0
    for (const day of DAYS) {
      const topic = source[i % source.length]
      items.push({ id: `${day}-${topic.id}`, day, topic: topic.title, minutes: perDay, done: false })
      i++
    }
    setPlan(items)
  }

  const doneCount = plan.filter((p) => p.done).length

  return (
    <div className="lab-grid">
      <Card title="برنامه‌ساز" subtitle="بر اساس مبحث‌های ضعیفِ پاسخ‌های واقعی تو">
        <label className="lab-range">
          <span>زمان آزاد روزانه: {toFaDigits(perDay)} دقیقه</span>
          <input
            type="range"
            min={15}
            max={120}
            step={5}
            value={perDay}
            aria-label="زمان آزاد روزانه"
            onChange={(e) => setPerDay(Number(e.target.value))}
          />
        </label>

        <Select label="هدف این هفته" value={goal} onChange={(e) => setGoal(e.target.value as typeof goal)}>
          <option value="پیشرفت">پیشرفت در مبحث‌های ضعیف</option>
          <option value="مرور">مرور یکنواخت همهٔ مبحث‌ها</option>
          <option value="آزمون">آماده‌شدن برای آزمون</option>
        </Select>

        <Button variant="primary" size="sm" onClick={build}>
          ساخت برنامهٔ هفتگی
        </Button>

        {weakTopics.length === 0 && (
          <p className="text-sm text-muted">
            هنوز پاسخ کافی برای تشخیص مبحث ضعیف نداری؛ برنامه با مبحث‌های اول فصل ساخته می‌شود. چند سؤال تمرین کن و
            دوباره بساز.
          </p>
        )}
      </Card>

      <Card
        title="برنامهٔ هفته"
        actions={
          <Badge tone={doneCount === plan.length && plan.length ? 'ok' : 'neutral'}>
            {toFaDigits(doneCount)} از {toFaDigits(plan.length)}
          </Badge>
        }
      >
        {plan.length === 0 ? (
          <Empty icon="🗒" title="هنوز برنامه‌ای نساخته‌ای">
            زمان آزاد را تعیین کن و «ساخت برنامهٔ هفتگی» را بزن.
          </Empty>
        ) : (
          <ul className="plan-list">
            {plan.map((p) => (
              <li key={p.id} className={p.done ? 'plan-item plan-item--done' : 'plan-item'}>
                <label>
                  <input
                    type="checkbox"
                    checked={p.done}
                    onChange={() => setPlan((prev) => prev.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)))}
                  />
                  <span className="plan-item__day">{p.day}</span>
                  <span className="plan-item__topic">{p.topic}</span>
                  <span className="text-xs text-muted math">{toFaDigits(p.minutes)} دقیقه</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          هدف: {goal}. برنامه روی همین دستگاه ذخیره می‌شود؛ با تغییر پاسخ‌هایت دوباره بسازش تا به‌روز شود.
        </p>
      </Card>
    </div>
  )
}

/* ═══════════════════════ تقویم ═══════════════════════ */

function CalendarPanel() {
  const [events, setEvents] = useStored<Event[]>(STORAGE.calendar, [])
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(todayKey())
  const [kind, setKind] = useState<Event['kind']>('تکلیف')

  function add() {
    if (!title.trim() || !date) return
    setEvents((prev) => [...prev, { id: `e-${Date.now()}`, date, title: title.trim(), kind, note: '' }])
    setTitle('')
  }

  const sorted = [...events].sort((a, b) => (a.date < b.date ? -1 : 1))
  const upcoming = sorted.filter((e) => e.date >= todayKey())
  const past = sorted.filter((e) => e.date < todayKey())

  return (
    <div className="lab-grid">
      <Card title="رویداد تازه">
        <TextInput
          label="عنوان"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثلاً: آزمون فصل ۳"
        />
        <TextInput label="تاریخ" type="date" value={date} onChange={(e) => setDate(e.target.value)} ltr />
        <Select label="نوع" value={kind} onChange={(e) => setKind(e.target.value as Event['kind'])}>
          <option value="آزمون">آزمون</option>
          <option value="تکلیف">تکلیف</option>
          <option value="رویداد">رویداد</option>
        </Select>
        <Button variant="primary" size="sm" onClick={add} disabled={!title.trim()}>
          افزودن به تقویم
        </Button>
        <p className="text-xs text-muted">
          یادآوری در همین مرورگر نمایش داده می‌شود؛ ارسال اعلان به دستگاه‌های دیگر نیازمند پشتیبان است.
        </p>
      </Card>

      <Card title="پیش رو" actions={<Badge tone="info">{toFaDigits(upcoming.length)} رویداد</Badge>}>
        {upcoming.length === 0 ? (
          <Empty icon="📅" title="رویدادی ثبت نشده">
            آزمون یا تکلیف بعدی‌ات را اضافه کن.
          </Empty>
        ) : (
          <ul className="event-list">
            {upcoming.map((e) => (
              <li key={e.id} className="event-item">
                <Badge tone={e.kind === 'آزمون' ? 'danger' : e.kind === 'تکلیف' ? 'warn' : 'info'}>{e.kind}</Badge>
                <span className="event-item__title">{e.title}</span>
                <span className="text-xs text-muted">{faDate(new Date(e.date).getTime())}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEvents((prev) => prev.filter((x) => x.id !== e.id))}
                >
                  حذف
                </Button>
              </li>
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <details className="lab-log">
            <summary>گذشته ({toFaDigits(past.length)})</summary>
            <ul>
              {past.map((e) => (
                <li key={e.id}>
                  {e.title} — {faDate(new Date(e.date).getTime())}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>
    </div>
  )
}

/** خلاصهٔ فصل‌ها برای پیوند «مبحث ← برنامه». */
export function chapterSummary() {
  return chapters.map((c) => ({ id: c.id, title: c.title, topics: c.topics.length }))
}

/** متن راهنمای مطالعه، برای صفحهٔ حمایت. */
export const STUDY_TIPS: { title: string; text: string }[] = [
  {
    title: '۲۵ دقیقه، ۵ دقیقه',
    text: 'یک جلسهٔ کوتاه با استراحت کوتاه، از دو ساعت پیوسته بهتر جواب می‌دهد. تایمر همین بالاست.',
  },
  {
    title: 'اول ضعیف‌ترین',
    text: 'پنل پیشرفت نشان می‌دهد کدام مبحث کمترین تسلط را دارد. برنامه‌ساز همان را اول می‌گذارد.',
  },
  {
    title: 'اشتباه را ببین، نه فقط نمره',
    text: 'هر گزینهٔ نادرست در تمرین یک برچسب خطا دارد. همان برچسب، نقشهٔ مطالعهٔ توست.',
  },
]

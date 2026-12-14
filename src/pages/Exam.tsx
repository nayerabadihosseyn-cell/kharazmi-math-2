import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { questions } from '../data/questions'
import { questionTopicIds } from '../data/topics'
import { ERROR_TAGS, LEVELS, LEVEL_LABEL, TOPIC_LABEL } from '../data/types'
import type { Level } from '../data/types'
import { Badge, Breadcrumb, Card, Empty, ProgressBar, ProgressRing, StatCard } from '../components/Surfaces'
import { LevelBadge } from '../components/Lesson'
import { Button, ButtonLink } from '../components/Button'
import { RichText } from '../components/RichText'
import { FigureView } from '../components/Figure'
import { tabIndexFor, useRadioKeys } from '../components/ChoiceGroup'
import { Num, Percent, toFaDigits, faDate } from '../components/Num'
import { useProgress } from '../lib/progress'
import { abandonExam, analyze, clearAnswer, finishExam, setAnswer, startExam, useExam, useRemaining } from '../lib/exam'
import type { ExamConfig, ExamResult } from '../lib/exam'
import './exam.css'

/** دامنهٔ آزمون از مبحث‌هایی ساخته می‌شود که واقعاً سؤال دارند. */
const SCOPES: { value: ExamConfig['scope']; label: string }[] = [
  { value: 'all', label: 'همهٔ مبحث‌ها' },
  ...questionTopicIds.map((id) => ({ value: id as ExamConfig['scope'], label: TOPIC_LABEL[id] })),
]

const COUNTS = [5, 10, 15, 20]
const MINUTES = [5, 10, 15, 20]

export function Exam() {
  const { active, history } = useExam()
  const [result, setResult] = useState<ExamResult | null>(null)
  const { attempts } = useProgress()

  if (result) {
    return <ResultView result={result} onBack={() => setResult(null)} />
  }
  if (active) {
    return <RunningExam onFinish={setResult} />
  }
  return <ExamIntro history={history} seen={new Set(attempts.map((a) => a.qid))} onStart={setResult} />
}

/* ═══════════════════════════ شروع ═══════════════════════════ */

function ExamIntro({
  history,
  seen,
  onStart,
}: {
  history: ExamResult[]
  seen: Set<string>
  onStart: (r: ExamResult | null) => void
}) {
  const [scope, setScope] = useState<ExamConfig['scope']>('all')
  const [level, setLevel] = useState<Level | 'all'>('all')
  const [count, setCount] = useState(10)
  const [minutes, setMinutes] = useState(10)

  const pool = questions.filter(
    (q) => (scope === 'all' || q.topic === scope) && (level === 'all' || (q.level ?? 'basic') === level),
  )
  const maxCount = Math.min(Math.max(...COUNTS), pool.length)

  function start() {
    const cfg: ExamConfig = { scope, count: Math.min(count, pool.length), minutes, level }
    startExam(cfg, questions, seen)
    onStart(null)
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمون' }]} />

      <div className="page-head">
        <div>
          <h1>آزمون زمان‌دار</h1>
          <p>پاسخ‌ها تا پایان آزمون پنهان می‌مانند. اگر صفحه را ببندی یا رفرش کنی، آزمون و زمان از دست نمی‌رود.</p>
        </div>
      </div>

      <Card title="ساخت آزمون">
        <div className="exam-setup">
          <div className="exam-setup__row">
            <span className="exam-setup__label">دامنه</span>
            <div className="exam-setup__opts" role="group" aria-label="دامنهٔ آزمون">
              {SCOPES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`chip${scope === s.value ? ' chip--active' : ''}`}
                  aria-pressed={scope === s.value}
                  onClick={() => setScope(s.value)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="exam-setup__row">
            <span className="exam-setup__label">سطح</span>
            <div className="exam-setup__opts" role="group" aria-label="سطح سؤال‌ها">
              <button
                type="button"
                className={`chip${level === 'all' ? ' chip--active' : ''}`}
                aria-pressed={level === 'all'}
                onClick={() => setLevel('all')}
              >
                همه
              </button>
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={`chip${level === lv ? ' chip--active' : ''}`}
                  aria-pressed={level === lv}
                  onClick={() => setLevel(lv)}
                >
                  {LEVEL_LABEL[lv]}
                </button>
              ))}
            </div>
          </div>

          <div className="exam-setup__row">
            <span className="exam-setup__label">تعداد سؤال</span>
            <div className="exam-setup__opts" role="group" aria-label="تعداد سؤال">
              {COUNTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip${count === c ? ' chip--active' : ''}`}
                  aria-pressed={count === c}
                  disabled={c > maxCount}
                  onClick={() => setCount(c)}
                >
                  {toFaDigits(c)}
                </button>
              ))}
            </div>
          </div>

          <div className="exam-setup__row">
            <span className="exam-setup__label">زمان</span>
            <div className="exam-setup__opts" role="group" aria-label="زمان آزمون">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip${minutes === m ? ' chip--active' : ''}`}
                  aria-pressed={minutes === m}
                  onClick={() => setMinutes(m)}
                >
                  {toFaDigits(m)} دقیقه
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-muted exam-setup__summary">
            {toFaDigits(Math.min(count, pool.length))} سؤال از {toFaDigits(pool.length)} سؤال موجود · سطح:{' '}
            {level === 'all' ? 'همه' : LEVEL_LABEL[level]} · زمان: {toFaDigits(minutes)} دقیقه · پاسخ‌ها پس از پایان
            نمایش داده می‌شوند.
          </p>

          <Button size="lg" onClick={start}>
            شروع آزمون
          </Button>
        </div>
      </Card>

      {pool.length === 0 && <Empty title="برای این دامنه سؤالی نیست">دامنهٔ دیگری انتخاب کنید.</Empty>}

      <Card title="آزمون‌های قبلی" subtitle={history.length ? '۱۰ آزمون آخر روی این دستگاه' : 'هنوز آزمونی نداده‌ای'}>
        {history.length === 0 ? (
          <p className="text-sm text-muted" style={{ margin: 0 }}>
            پس از اولین آزمون، نتیجه‌ها این‌جا می‌مانند تا روند خودت را ببینی.
          </p>
        ) : (
          <ul className="exam-history">
            {history.map((h) => {
              const a = analyze(h, questions, TOPIC_LABEL)
              return (
                <li key={h.id} className="exam-history__item">
                  <div>
                    <span className="exam-history__scope">
                      {h.config.scope === 'all' ? 'همهٔ مبحث‌ها' : TOPIC_LABEL[h.config.scope]}
                    </span>
                    <span className="text-xs text-muted"> · {faDate(h.finishedAt)}</span>
                  </div>
                  <div className="exam-history__stats">
                    <Badge tone={a.score >= 80 ? 'ok' : a.score >= 50 ? 'warn' : 'danger'}>
                      <Percent value={a.score} />
                    </Badge>
                    <span className="text-xs text-muted">
                      <Num value={a.correct} /> از <Num value={a.total} />
                      {h.timedOut && ' · زمان تمام شد'}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => onStart(h)}>
                      تحلیل
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

/* ═══════════════════════════ در حال اجرا ═══════════════════════════ */

function RunningExam({ onFinish }: { onFinish: (r: ExamResult | null) => void }) {
  const { active } = useExam()
  const remaining = useRemaining(active?.deadline ?? null)
  const [index, setIndex] = useState(0)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const finishedRef = useRef(false)
  const last = useRef(remaining)
  /**
   * اعلام تغییر سؤال برای صفحه‌خوان. بدون این، جابه‌جایی بین سؤال‌ها برای
   * کاربر صفحه‌خوان بی‌صدا است و نمی‌فهمد سؤال عوض شده یا نه.
   * مهلت آزمون عمداً اعلام نمی‌شود؛ ثانیه‌شماری هر ثانیه، صفحه‌خوان را
   * غرق می‌کند و برای همین `aria-live` زمان‌سنج خاموش است.
   */
  const [announce, setAnnounce] = useState('')

  useEffect(() => {
    last.current = remaining
  }, [remaining])

  useEffect(() => {
    if (!active || finishedRef.current) return
    if (remaining === 0) {
      finishedRef.current = true
      const r = finishExam(true, questions)
      onFinish(r)
    }
  }, [remaining, active, onFinish])

  const qs = useMemo(() => (active ? active.qids.map((id) => questions.find((q) => q.id === id)) : []), [active])
  const q = qs[index]
  if (!active || !q) {
    return <Empty title="آزمونی در جریان نیست">به صفحهٔ آزمون برگردید.</Empty>
  }

  const answeredCount = Object.keys(active.answers).length
  const isLowTime = remaining <= 60
  const picked = active.answers[q.id]
  const examRadio = useRadioKeys(q.choices.length, false)

  function go(next: number) {
    const target = Math.max(0, Math.min(qs.length - 1, next))
    setIndex(target)
    const item = qs[target]
    if (item) {
      const answered = active && active.answers[item.id] !== undefined ? ' — پاسخ داده‌شده' : ' — بی‌پاسخ'
      setAnnounce(`سؤال ${toFaDigits(target + 1)} از ${toFaDigits(qs.length)}${answered}`)
    }
  }

  function submit() {
    if (finishedRef.current) return
    finishedRef.current = true
    const r = finishExam(false, questions)
    onFinish(r)
  }

  return (
    <div className="stack-lg">
      <div className="exam-bar">
        <div className="exam-bar__left">
          <Badge tone="brand">
            سؤال {toFaDigits(index + 1)} از {toFaDigits(qs.length)}
          </Badge>
          <span className="text-xs text-muted">
            <Num value={answeredCount} /> پاسخ داده‌شده
          </span>
        </div>
        <div
          className={`exam-timer${isLowTime ? ' exam-timer--low' : ''}`}
          role="timer"
          aria-live="off"
          aria-label={`زمان باقی‌مانده ${toFaDigits(Math.floor(remaining / 60))} دقیقه و ${toFaDigits(remaining % 60)} ثانیه`}
        >
          <span aria-hidden="true">⏱</span>
          <span className="exam-timer__text">
            {toFaDigits(Math.floor(remaining / 60))}:{toFaDigits(String(remaining % 60).padStart(2, '0'))}
          </span>
        </div>
      </div>

      <ProgressBar value={(answeredCount / qs.length) * 100} showValue={false} />

      <Card>
        <div className="row" style={{ marginBottom: 'var(--sp-3)' }}>
          <Badge>{q ? TOPIC_LABEL[q.topic] : ''}</Badge>
          {q && (
            <>
              <LevelBadge level={q.level ?? 'basic'} />
              <Badge tone={q.difficulty === 'آسان' ? 'ok' : q.difficulty === 'متوسط' ? 'warn' : 'danger'}>
                {q.difficulty}
              </Badge>
            </>
          )}
        </div>

        <p className="practice__prompt">
          <RichText text={q.prompt} />
        </p>
        {q.figure && <FigureView figure={q.figure} />}

        <div className="practice__choices" role="radiogroup" aria-label="گزینه‌ها">
          {q.choices.map((c, i) => {
            const isPicked = active.answers[q.id] === i
            return (
              <button
                key={i}
                ref={examRadio.setRef(i)}
                type="button"
                role="radio"
                aria-checked={isPicked}
                tabIndex={tabIndexFor(i, picked ?? null)}
                className={`pchoice${isPicked ? ' pchoice--picked' : ''}`}
                onClick={() => (isPicked ? clearAnswer(q.id) : setAnswer(q.id, i))}
                onKeyDown={(e) => examRadio.onKeyDown(e, i)}
              >
                <span className="pchoice__key" aria-hidden="true">
                  {['الف', 'ب', 'ج', 'د'][i] ?? toFaDigits(i + 1)}
                </span>
                <span className="pchoice__text">
                  <RichText text={c} />
                </span>
              </button>
            )
          })}
        </div>

        <p className="text-xs text-muted" style={{ margin: 0 }}>
          با زدن دوبارهٔ یک گزینه، پاسخ آن سؤال پاک می‌شود.
        </p>
      </Card>

      <div className="exam-nav">
        <Button variant="outline" onClick={() => go(index - 1)} disabled={index === 0}>
          قبلی
        </Button>
        <div className="exam-dots" role="group" aria-label="فهرست سؤال‌ها">
          {qs.map((item, i) => (
            <button
              key={i}
              type="button"
              className={`exam-dot${i === index ? ' exam-dot--current' : ''}${
                item && active.answers[item.id] !== undefined ? ' exam-dot--answered' : ''
              }`}
              onClick={() => go(i)}
              aria-label={`سؤال ${toFaDigits(i + 1)}${
                item && active.answers[item.id] !== undefined ? ' — پاسخ داده‌شده' : ' — بی‌پاسخ'
              }`}
              aria-current={i === index ? 'true' : undefined}
            >
              {toFaDigits(i + 1)}
            </button>
          ))}
        </div>
        {index < qs.length - 1 ? (
          <Button onClick={() => go(index + 1)}>بعدی</Button>
        ) : (
          <Button variant="primary" onClick={submit}>
            پایان و دیدن تحلیل
          </Button>
        )}
      </div>

      <div className="row exam-foot">
        {answerCountUnanswered(active.answers, active.qids) > 0 && (
          <span className="text-sm text-muted">
            {toFaDigits(answerCountUnanswered(active.answers, active.qids))} سؤال بی‌پاسخ مانده است.
          </span>
        )}
        {confirmAbandon ? (
          <>
            <span className="text-sm">آزمون بدون ثبت نتیجه بسته شود؟</span>
            <Button variant="danger" size="sm" onClick={abandonExam}>
              بله، ببند
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmAbandon(false)}>
              انصراف
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmAbandon(true)}>
            رها کردن آزمون
          </Button>
        )}
      </div>

      {/* اعلام تغییر سؤال برای صفحه‌خوان؛ از چشم پنهان است. */}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}

function answerCountUnanswered(answers: Record<string, number>, qids: string[]) {
  return qids.filter((id) => answers[id] === undefined).length
}

/* ═══════════════════════════ تحلیل نتیجه ═══════════════════════════ */

function ResultView({ result, onBack }: { result: ExamResult; onBack: () => void }) {
  const a = analyze(result, questions, TOPIC_LABEL)
  const minutes = Math.max(1, Math.round(result.durationMs / 60_000))
  const headingRef = useRef<HTMLHeadingElement>(null)

  // با نمایش نتیجه، فوکوس روی عنوان می‌رود تا صفحه‌خوان از ابتدای تحلیل بخواند.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمون', to: '/exam' }, { label: 'تحلیل' }]} />

      <div className="page-head">
        <div>
          <h1 ref={headingRef} tabIndex={-1}>
            تحلیل آزمون
          </h1>
          <p>
            {result.timedOut ? 'زمان آزمون تمام شد و پاسخ‌ها خودکار ثبت شدند.' : 'آزمون به پایان رسید.'} زمان صرف‌شده:{' '}
            {toFaDigits(minutes)} دقیقه.
          </p>
        </div>
        <Badge tone={a.score >= 80 ? 'ok' : a.score >= 50 ? 'warn' : 'danger'} icon={a.score >= 80 ? '✓' : '!'}>
          <Percent value={a.score} />
        </Badge>
      </div>

      <div className="grid grid-4">
        <StatCard
          icon="✓"
          value={<Num value={a.correct} />}
          label="درست"
          tone="ok"
          hint={`از ${toFaDigits(a.total)}`}
        />
        <StatCard icon="✕" value={<Num value={a.wrong} />} label="نادرست" tone="danger" />
        <StatCard icon="—" value={<Num value={a.unanswered} />} label="بی‌پاسخ" tone="warn" />
        <StatCard icon="⏱" value={<Num value={minutes} />} label="دقیقه" hint="زمان صرف‌شده" />
      </div>

      <div className="grid grid-2">
        <Card title="نتیجه به تفکیک مبحث">
          <div className="stack">
            {a.perTopic.map((t) => (
              <div key={t.topic} className="exam-topic">
                <div className="mastery__head">
                  <span className="mastery__topic">{t.label}</span>
                  <span className="mastery__value">
                    <Num value={t.correct} /> از <Num value={t.total} />
                  </span>
                </div>
                <ProgressBar value={(t.correct / t.total) * 100} showValue={false} tone={tone(t.correct / t.total)} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="تسلط این آزمون">
          <div className="row" style={{ justifyContent: 'center', padding: 'var(--sp-3)' }}>
            <ProgressRing value={a.score} label="نمرهٔ آزمون" size={140} />
          </div>
        </Card>
      </div>

      {a.errors.length > 0 && (
        <Card title="خطاهای این آزمون" subtitle="چه اشتباهی و چند بار">
          <ul className="error-list">
            {a.errors.map(({ tag, count }) => (
              <li key={tag} className="error-item">
                <div className="error-item__head">
                  <span className="error-item__label">{ERROR_TAGS[tag].label}</span>
                  <Badge tone="danger">{toFaDigits(count)} بار</Badge>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="مرور سؤال‌به‌سؤال">
        <ol className="review-list">
          {a.review.map((r, i) => (
            <li
              key={i}
              className={`review-item${r.correct ? ' review-item--ok' : r.answered ? ' review-item--bad' : ''}`}
            >
              <div className="review-item__head">
                <span className="review-item__n">{toFaDigits(i + 1)}</span>
                <span className="review-item__status">
                  {r.correct ? '✓ درست' : r.answered ? '✕ نادرست' : '— بی‌پاسخ'}
                </span>
                {r.tag && <Badge tone="danger">{ERROR_TAGS[r.tag].label}</Badge>}
              </div>
              {r.q && (
                <>
                  <p className="review-item__prompt">
                    <RichText text={r.q.prompt} />
                  </p>
                  <p className="text-sm review-item__answer">
                    <strong>پاسخ درست: </strong>
                    <RichText text={r.q.solution} />
                  </p>
                </>
              )}
            </li>
          ))}
        </ol>
      </Card>

      <div className="row">
        <Button variant="primary" onClick={onBack}>
          آزمون تازه
        </Button>
        <ButtonLink to="/progress" variant="outline">
          پنل پیشرفت
        </ButtonLink>
        <Link to="/practice" className="text-sm">
          تمرین ضعیف‌ترین مبحث
        </Link>
      </div>
    </div>
  )
}

function tone(ratio: number): 'ok' | 'warn' | 'danger' {
  return ratio >= 0.8 ? 'ok' : ratio >= 0.5 ? 'warn' : 'danger'
}

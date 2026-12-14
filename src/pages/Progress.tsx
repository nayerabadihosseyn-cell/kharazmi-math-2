import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ERROR_TAGS, TOPIC_LABEL } from '../data/types'
import { questions } from '../data/questions'
import { hasOwnLesson, lessonFor, lessonHref } from '../data/topics'
import { Badge, Breadcrumb, Card, Empty, MasteryBar, ProgressRing, StatCard } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Num, Percent, toFaDigits, faDate } from '../components/Num'
import { RichText } from '../components/RichText'
import { nextStep, overallStats, resetProgress, topicStats, useProgress } from '../lib/progress'
import { analyze, getHistory } from '../lib/exam'
import './practice.css'

export function Progress() {
  const { attempts } = useProgress()
  const [confirm, setConfirm] = useState(false)
  const stats = topicStats(attempts)
  const overall = overallStats(attempts)
  const step = nextStep(attempts)

  if (attempts.length === 0) {
    return (
      <div className="stack-lg">
        <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پیشرفت' }]} />
        <div className="page-head">
          <div>
            <h1>پیشرفت</h1>
            <p>هیچ پاسخی ثبت نشده است، پس هیچ عددی هم نمایش داده نمی‌شود.</p>
          </div>
        </div>
        <Empty
          icon="📊"
          title="هنوز داده‌ای نیست"
          action={
            <ButtonLink to="/practice" variant="primary">
              رفتن به تمرین
            </ButtonLink>
          }
        >
          به‌جای نشان‌دادن درصد ساختگی، این صفحه خالی می‌ماند تا اولین پاسخ را بدهی. داده فقط روی همین دستگاه ذخیره
          می‌شود.
        </Empty>
        <Card title="چرا صفر نشان نمی‌دهیم؟">
          <p className="text-sm text-muted" style={{ margin: 0 }}>
            صفر یعنی «تلاش کردی و هیچ‌کدام درست نبود». برای کسی که هنوز شروع نکرده، این عدد دروغ است. تا اولین پاسخ،
            همه‌چیز «—» است.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پیشرفت' }]} />

      <div className="page-head">
        <div>
          <h1>پیشرفت</h1>
          <p>
            بر اساس {toFaDigits(overall.answered)} پاسخ ثبت‌شده. داده فقط روی همین دستگاه است و به هیچ سروری فرستاده
            نمی‌شود.
          </p>
        </div>
        <Badge tone="info">آخرین به‌روزرسانی: {faDate(Math.max(...attempts.map((a) => a.at)))}</Badge>
      </div>

      <div className="grid grid-4">
        <StatCard
          icon="📝"
          value={<Num value={overall.answered} />}
          label="پاسخ ثبت‌شده"
          hint={`از ${toFaDigits(questions.length)} سؤال`}
        />
        <StatCard
          icon="✓"
          value={<Num value={overall.correct} />}
          label="پاسخ درست"
          tone="ok"
          hint={overall.answered ? `${toFaDigits(Math.round((overall.correct / overall.answered) * 100))}٪` : '—'}
        />
        <StatCard
          icon="!"
          value={<Num value={overall.answered - overall.correct} />}
          label="پاسخ نادرست"
          tone="danger"
        />
        <StatCard
          icon="🎯"
          value={overall.mastery === null ? '—' : <Percent value={overall.mastery} />}
          label="تسلط کلی"
          tone="warn"
        />
      </div>

      <div className="grid grid-2">
        <Card title="تسلط به تفکیک مبحث">
          <div className="stack">
            {stats.map((s) => (
              <div key={s.topic} className="progress-topic">
                {s.mastery === null ? (
                  <div className="mastery">
                    <div className="mastery__head">
                      <span className="mastery__topic">{s.label}</span>
                      <span className="mastery__value">— پاسخ نداده</span>
                    </div>
                    <div className="progress">
                      <span className="progress__fill" style={{ width: '0%' }} />
                    </div>
                  </div>
                ) : (
                  <MasteryBar topic={s.label} value={s.mastery} />
                )}
                <p className="progress-topic__meta text-xs text-muted">
                  {s.answered === 0 ? (
                    <Link to={`/practice?topic=${s.topic}`}>شروع تمرین این مبحث</Link>
                  ) : (
                    <>
                      <Num value={s.correct} /> درست از <Num value={s.answered} />
                      {s.topError && <> · پرتکرارترین خطا: {ERROR_TAGS[s.topError.tag].label}</>}
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card title="قدم بعدی">
          <div className="next-step">
            <ProgressRing value={overall.mastery ?? 0} label="تسلط کلی" size={120} />
            <div className="next-step__text">
              <p className="next-step__title">{step.title}</p>
              <p className="text-sm text-muted">{step.reason}</p>
              <div className="row">
                <ButtonLink to={step.to} variant="primary" size="sm">
                  برو
                </ButtonLink>
                <ButtonLink to="/practice" variant="outline" size="sm">
                  تمرین آزاد
                </ButtonLink>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card title="خطاهای پرتکرار" subtitle="هر خطا با نام و قاعدهٔ درستش">
        {overall.rankedErrors.length === 0 ? (
          <p className="text-sm text-muted" style={{ margin: 0 }}>
            هنوز خطایی ثبت نشده است. هر وقت پاسخ نادرست بدهی، این‌جا دسته‌بندی می‌شود.
          </p>
        ) : (
          <ul className="error-list">
            {overall.rankedErrors.map(({ tag, count }) => (
              <li key={tag} className="error-item">
                <div className="error-item__head">
                  <span className="error-item__label">{ERROR_TAGS[tag].label}</span>
                  <Badge tone="danger">{toFaDigits(count)} بار</Badge>
                </div>
                <p className="error-item__hint text-sm text-muted">{ERROR_TAGS[tag].hint}</p>
                <Link to={lessonHref(ERROR_TAGS[tag].topic) ?? '/learn'} className="text-xs error-item__link">
                  {hasOwnLesson(ERROR_TAGS[tag].topic)
                    ? `مرور مبحث: ${TOPIC_LABEL[ERROR_TAGS[tag].topic]}`
                    : `مرور «${TOPIC_LABEL[ERROR_TAGS[tag].topic]}» در درس‌نامهٔ ${TOPIC_LABEL[lessonFor(ERROR_TAGS[tag].topic) ?? ERROR_TAGS[tag].topic]}`}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ExamSummary />

      <Card title="پاسخ‌های ثبت‌شده" subtitle="آخرین ۱۰ مورد">
        <ul className="attempt-list">
          {[...attempts]
            .sort((a, b) => b.at - a.at)
            .slice(0, 10)
            .map((a) => {
              const q = questions.find((qq) => qq.id === a.qid)
              return (
                <li key={a.qid} className="attempt-item">
                  <span
                    className={`attempt-item__mark attempt-item__mark--${a.correct ? 'ok' : 'bad'}`}
                    aria-hidden="true"
                  >
                    {a.correct ? '✓' : '✕'}
                  </span>
                  <span className="attempt-item__q">{q ? <RichText text={q.prompt} /> : 'سؤال حذف‌شده'}</span>
                  <span className="text-xs text-muted attempt-item__meta">{TOPIC_LABEL[a.topic]}</span>
                </li>
              )
            })}
        </ul>
      </Card>

      <div className="row">
        {confirm ? (
          <>
            <span className="text-sm">همهٔ دادهٔ پیشرفت پاک شود؟ این کار برگشت‌پذیر نیست.</span>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                resetProgress()
                setConfirm(false)
              }}
            >
              بله، پاک کن
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>
              انصراف
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
            پاک کردن دادهٔ پیشرفت
          </Button>
        )}
      </div>
    </div>
  )
}

/* ───────────── خلاصهٔ آزمون‌ها ───────────── */
function ExamSummary() {
  const history = getHistory()
  if (history.length === 0) {
    return (
      <Card title="آزمون‌ها" subtitle="هنوز آزمونی نداده‌ای">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="text-sm text-muted" style={{ margin: 0 }}>
            آزمون زمان‌دار، تحلیل مبحثی و مرور سؤال‌به‌سؤال دارد.
          </p>
          <ButtonLink to="/exam" variant="outline" size="sm">
            ساخت آزمون
          </ButtonLink>
        </div>
      </Card>
    )
  }
  return (
    <Card title="آزمون‌های اخیر" subtitle={`${toFaDigits(history.length)} آزمون روی این دستگاه`}>
      <ul className="error-list">
        {history.slice(0, 5).map((h) => {
          const a = analyze(h, questions, TOPIC_LABEL)
          return (
            <li key={h.id} className="error-item">
              <div className="error-item__head">
                <span className="error-item__label">
                  {h.config.scope === 'all' ? 'همهٔ مبحث‌ها' : TOPIC_LABEL[h.config.scope]}
                </span>
                <Badge tone={a.score >= 80 ? 'ok' : a.score >= 50 ? 'warn' : 'danger'}>
                  <Percent value={a.score} />
                </Badge>
              </div>
              <p className="error-item__hint text-sm text-muted">
                <Num value={a.correct} /> از <Num value={a.total} /> · {faDate(h.finishedAt)}
                {h.timedOut && ' · زمان تمام شد'}
              </p>
            </li>
          )
        })}
      </ul>
      <div className="row" style={{ marginTop: 'var(--sp-3)' }}>
        <ButtonLink to="/exam" variant="primary" size="sm">
          آزمون تازه
        </ButtonLink>
      </div>
    </Card>
  )
}

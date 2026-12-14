import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { findChapter, findTopic } from '../data/curriculum'
import { questions } from '../data/questions'
import { useApp } from '../state'
import { masteryScore, stageOf } from '../lib/analytics'
import { Banner, Card, Empty, ProgressBar, Status } from '../components/ui'
import { toFa } from '../lib/format'
import { QuizRunner } from '../components/QuizRunner'

const tabs = [
  { id: 'lesson', label: 'درس‌نامه' },
  { id: 'worked', label: 'نمونهٔ حل‌شده' },
  { id: 'practice', label: 'تمرین' },
  { id: 'lab', label: 'آزمایشگاه' },
  { id: 'progress', label: 'پیشرفت من' },
] as const

export default function TopicDetail() {
  const { topicId = '' } = useParams()
  const topic = findTopic(topicId)
  const chapter = topic ? findChapter(topic.chapterId) : undefined
  const { state, completeTopic, toggleBookmark } = useApp()
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('lesson')

  if (!topic || !chapter) {
    return (
      <Empty
        icon="🔎"
        title="این مبحث پیدا نشد"
        action={
          <Link className="btn btn-primary" to="/learn">
            بازگشت به فهرست فصل‌ها
          </Link>
        }
      >
        ممکن است نشانی اشتباه باشد.
      </Empty>
    )
  }

  const relAnswers = state.answers.filter((a) => a.topicId === topic.id)
  const correct = relAnswers.filter((a) => a.correct).length
  const m = masteryScore(relAnswers.length, correct)
  const topicQuestions = questions.filter((q) => q.topicId === topic.id)
  const bookmarked = state.bookmarks.some((b) => b.href === `/learn/${topic.id}`)

  return (
    <div className="stack" style={{ gap: 18 }}>
      <nav className="breadcrumb" aria-label="مسیر">
        <Link to="/learn">آموزش</Link>
        <span aria-hidden="true">›</span>
        <Link to={`/learn?chapter=${chapter.id}`}>فصل {toFa(chapter.order)} — {chapter.title}</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{topic.title}</span>
      </nav>

      <header className="topic-head" style={{ ['--cc' as string]: chapter.color }}>
        <div>
          <div className="row" style={{ marginBottom: 6 }}>
            <span className="badge badge-brand">{topic.level}</span>
            <span className="badge">{toFa(topic.minutes)} دقیقه</span>
            <span className="badge">{topicQuestions.length} سؤال مرتبط</span>
          </div>
          <h1 style={{ margin: '0 0 4px' }}>{topic.title}</h1>
          <p className="muted" style={{ margin: 0, maxWidth: '72ch' }}>
            {topic.summary}
          </p>
        </div>
        <div className="row">
          <button className="btn btn-outline btn-sm" onClick={() => toggleBookmark({ label: topic.title, href: `/learn/${topic.id}` })}>
            {bookmarked ? '★ نشانک‌شده' : '☆ نشانک'}
          </button>
          <button className="btn btn-accent btn-sm" onClick={() => completeTopic(topic.id)} disabled={state.completedTopics.includes(topic.id)}>
            {state.completedTopics.includes(topic.id) ? '✓ تکمیل شده' : 'علامت‌زدن به‌عنوان تکمیل'}
          </button>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="بخش‌های مبحث">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'lesson' && (
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2.3fr) minmax(240px, 1fr)', alignItems: 'start' }}>
          <div className="stack">
            {topic.lesson.map((l, i) => (
              <Card key={l.heading} title={`${toFa(i + 1)}. ${l.heading}`}>
                <p style={{ margin: 0, color: 'var(--text)' }}>{l.body}</p>
              </Card>
            ))}
            <Banner kind="warn" title="دربارهٔ صحت محتوا">
              این درس‌نامه توسط تیم پروژه نوشته شده و رونوشت کتاب درسی نیست. پیش از استفادهٔ رسمی، باید با دبیر ریاضی
              بازبینی شود. اگر جایی به نظرت اشتباه است، از دکمهٔ «گزارش» در بخش تماس استفاده کن.
            </Banner>
          </div>
          <aside className="stack">
            <Card title="اهداف یادگیری">
              <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                {topic.goals.map((g) => (
                  <li key={g} style={{ marginBottom: 4 }}>
                    {g}
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="مهارت‌های سنجیده‌شده">
              <div className="row" style={{ gap: 6 }}>
                {topic.skills.map((s) => (
                  <span key={s} className="badge">
                    {s}
                  </span>
                ))}
              </div>
            </Card>
            <Card title="تسلط فعلی تو">
              <ProgressBar value={m} label={stageOf(m, relAnswers.length)} />
              <p className="muted small" style={{ margin: '8px 0 0' }}>
                بر اساس {toFa(relAnswers.length)} پاسخ ثبت‌شده. تحلیل بر پایهٔ پاسخ‌های واقعی است، نه حدس.
              </p>
            </Card>
          </aside>
        </div>
      )}

      {tab === 'worked' && (
        <div className="stack">
          {topic.worked.map((w) => (
            <Card key={w.problem} title="مسئله">
              <p style={{ fontWeight: 600 }}>{w.problem}</p>
              <ol className="solution-steps">
                {w.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <p className="answer-line">
                <strong>پاسخ:</strong> <span className="math">{w.answer}</span>
              </p>
            </Card>
          ))}
        </div>
      )}

      {tab === 'practice' && (
        <div className="stack">
          {topicQuestions.length === 0 ? (
            <Empty icon="🧩" title="برای این مبحث هنوز سؤالی ثبت نشده">
              از بانک سؤال می‌توانی سؤال‌های فصل را ببینی.
            </Empty>
          ) : (
            <QuizRunner
              questions={topicQuestions}
              context="تمرین"
              title={`تمرین ${topic.title}`}
              onFinishRedirect="/progress"
            />
          )}
        </div>
      )}

      {tab === 'lab' && (
        <Card title="آزمایشگاه مرتبط" subtitle="مشاهدهٔ اثر تغییر پارامترها">
          {topic.labId ? (
            <Link className="btn btn-primary" to={`/lab?activity=${topic.labId}`}>
              باز کردن فعالیت تعاملی
            </Link>
          ) : (
            <Banner kind="warn" title="فعالیت اختصاصی ندارد">
              برای این مبحث فعالیت آزمایشگاهی تعریف نشده است. می‌توانی از آزمایشگاه نمودار برای بررسی رفتار توابع
              استفاده کنی.{' '}
              <Link to="/lab">رفتن به آزمایشگاه</Link>
            </Banner>
          )}
        </Card>
      )}

      {tab === 'progress' && (
        <div className="grid grid-2">
          <Card title="خلاصهٔ تسلط">
            <ProgressBar value={m} label={stageOf(m, relAnswers.length)} />
            <ul style={{ margin: '12px 0 0', paddingInlineStart: 18 }}>
              <li>تعداد پاسخ: {toFa(relAnswers.length)}</li>
              <li>پاسخ درست: {toFa(correct)}</li>
              <li>دقت: {relAnswers.length ? toFa(Math.round((correct / relAnswers.length) * 100)) : '—'}٪</li>
            </ul>
          </Card>
          <Card title="وضعیت محتوا">
            <div className="stack">
              <div className="row-between">
                <span>درس‌نامه</span>
                <Status value="آزمایشی" />
              </div>
              <div className="row-between">
                <span>نمونهٔ حل‌شده</span>
                <Status value="فعال" />
              </div>
              <div className="row-between">
                <span>تمرین</span>
                <Status value="فعال" />
              </div>
              <div className="row-between">
                <span>ویدئوی تأییدشده</span>
                <span className="badge">به‌زودی / نیازمند منبع</span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

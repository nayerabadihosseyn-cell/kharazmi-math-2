import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { chapters } from '../data/curriculum'
import { questions } from '../data/questions'
import { useApp } from '../state'
import { pickAdaptiveQuestions, topicMastery } from '../lib/analytics'
import { QuizRunner } from '../components/QuizRunner'
import { Banner, Card, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'

const templates = [
  { id: 'quick', label: 'آزمونک سریع', desc: '۵ سؤال، ۵ دقیقه، بازخورد فوری', count: 5, min: 5, timed: false },
  { id: 'chapter', label: 'آزمون فصل', desc: '۱۰ سؤال از یک فصل، ۱۵ دقیقه', count: 10, min: 15, timed: true },
  { id: 'mixed', label: 'آزمون ترکیبی', desc: '۱۲ سؤال از همهٔ فصل‌ها، ۲۰ دقیقه', count: 12, min: 20, timed: true },
  { id: 'hard', label: 'آزمون چالشی', desc: '۸ سؤال دشوار برای آمادگی سمپاد', count: 8, min: 20, timed: true },
] as const

export default function Exam() {
  const { state } = useApp()
  const [topicIds, setTopicIds] = useState<string[]>([])
  const [templateId, setTemplateId] = useState<(typeof templates)[number]['id']>('mixed')
  const [timed, setTimed] = useState(true)
  const [issues, setIssues] = useState<string[]>([])
  const [runKey, setRunKey] = useState(0)
  const [built, setBuilt] = useState<{ id: number; qs: ReturnType<typeof pickAdaptiveQuestions>; tpl: (typeof templates)[number] } | null>(null)

  const tpl = templates.find((t) => t.id === templateId)!
  const mastery = topicMastery(state.answers)

  const build = () => {
    const errs: string[] = []
    if (topicIds.length === 0) {
      // اگر خالی باشد همه فصل‌ها
    }
    const pool = topicIds.length ? questions.filter((q) => topicIds.includes(q.topicId)) : questions
    if (pool.length < tpl.count) errs.push(`برای این انتخاب فقط ${toFa(pool.length)} سؤال وجود دارد؛ تعداد سؤال آزمون به همان محدود می‌شود.`)
    let qs = pickAdaptiveQuestions({
      answers: state.answers,
      count: tpl.count,
      topicIds: topicIds.length ? topicIds : undefined,
      difficulty: templateId === 'hard' ? 4 : 'auto',
    })
    if (templateId === 'hard' && qs.filter((q) => q.difficulty >= 3).length < 4) {
      errs.push('سؤال‌های سطح «چالشی» فعلاً کم هستند؛ بخشی از آزمون از سطح دشوار تأمین می‌شود.')
      qs = pickAdaptiveQuestions({ answers: state.answers, count: tpl.count, topicIds: topicIds.length ? topicIds : undefined, difficulty: 3 })
    }
    setIssues(errs)
    setRunKey((k) => k + 1)
    setBuilt({ id: runKey + 1, qs, tpl })
  }

  const preview = useMemo(() => built, [built])

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="سؤال‌ساز و آزمون‌ساز"
        desc="مبحث، قالب و سطح دشواری را انتخاب کن. سؤال‌ها از بانک تألیفی پروژه با پاسخ تشریحی انتخاب می‌شوند."
        badge={<Status value="آزمایشی" title="آزمون‌ساز فعال است، اما بانک سؤال هنوز کوچک است و به تأیید دبیر نیاز دارد." />}
        actions={
          <>
            <Link to="/national-exam" className="btn btn-outline btn-sm">
              آزمون سراسری دوهفته‌ای
            </Link>
            <Link to="/exams-archive" className="btn btn-outline btn-sm">
              مخزن آزمون‌ها
            </Link>
          </>
        }
      />

      <div className="grid grid-4">
        {templates.map((t) => (
          <button
            key={t.id}
            className={`template-card${templateId === t.id ? ' active' : ''}`}
            aria-pressed={templateId === t.id}
            onClick={() => setTemplateId(t.id)}
          >
            <strong>{t.label}</strong>
            <small>{t.desc}</small>
          </button>
        ))}
      </div>

      <Card title="انتخاب مبحث">
        <div className="row" style={{ gap: 6 }}>
          <button className="chip" aria-pressed={topicIds.length === 0} onClick={() => setTopicIds([])}>
            همهٔ فصل‌ها
          </button>
          {chapters.map((c) => {
            const all = c.topics.every((t) => topicIds.includes(t.id))
            return (
              <button
                key={c.id}
                className="chip"
                aria-pressed={all}
                onClick={() =>
                  setTopicIds((s) =>
                    all ? s.filter((id) => !c.topics.some((t) => t.id === id)) : Array.from(new Set([...s, ...c.topics.map((t) => t.id)])),
                  )
                }
              >
                {c.title}
              </button>
            )
          })}
        </div>
        {topicIds.length > 0 && (
          <div className="row" style={{ gap: 6, marginTop: 10 }}>
            {chapters
              .flatMap((c) => c.topics)
              .filter((t) => topicIds.includes(t.id))
              .map((t) => {
                const m = mastery.find((x) => x.topicId === t.id)!
                return (
                  <button key={t.id} className="chip" aria-pressed onClick={() => setTopicIds((s) => s.filter((id) => id !== t.id))}>
                    {t.title} · {toFa(Math.round(m.mastery))}٪ ✕
                  </button>
                )
              })}
          </div>
        )}
        <label className="row" style={{ marginTop: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
          <span>آزمون با محدودیت زمان ({toFa(tpl.min)} دقیقه)</span>
        </label>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn btn-primary" onClick={build}>
            ساخت آزمون
          </button>
          <span className="muted small">پس از ساخت، آزمون بلافاصله شروع می‌شود.</span>
        </div>
      </Card>

      {issues.length > 0 && (
        <Banner kind="warn" title="محدودیت‌های این آزمون">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            {issues.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Banner>
      )}

      {preview && (
        <QuizRunner
          key={preview.id}
          questions={preview.qs}
          context="آزمون"
          title={`${preview.tpl.label} — ${toFa(preview.qs.length)} سؤال`}
          durationSec={timed ? preview.tpl.min * 60 : undefined}
          onFinishRedirect="/analysis"
        />
      )}

      {!preview && (
        <Card title="آماده‌ای؟">
          <p className="muted" style={{ margin: 0 }}>
            با انتخاب «ساخت آزمون» سؤال‌ها بر اساس تسلط فعلی‌ات چیده می‌شوند: مبحث‌های ضعیف‌تر سهم بیشتری می‌گیرند. این
            یک آزمون واقعی نیست و نتیجهٔ آن به‌عنوان امتحان رسمی محسوب نمی‌شود.
          </p>
        </Card>
      )}
    </div>
  )
}

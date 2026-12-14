import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { chapters } from '../data/curriculum'
import { questions } from '../data/questions'
import { useApp } from '../state'
import { pickAdaptiveQuestions, topicMastery } from '../lib/analytics'
import { QuizRunner } from '../components/QuizRunner'
import { Card, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'

const skills = Array.from(new Set(questions.map((q) => q.skill))).sort()

export default function Practice() {
  const { state } = useApp()
  const [chapterIds, setChapterIds] = useState<string[]>([])
  const [skill, setSkill] = useState<string>('')
  const [count, setCount] = useState(6)
  const [difficulty, setDifficulty] = useState<'auto' | 1 | 2 | 3 | 4>('auto')
  const [started, setStarted] = useState(0)

  const topicIds = useMemo(() => {
    if (chapterIds.length === 0) return undefined
    return chapters.filter((c) => chapterIds.includes(c.id)).flatMap((c) => c.topics.map((t) => t.id))
  }, [chapterIds])

  const qs = useMemo(
    () =>
      pickAdaptiveQuestions({
        answers: state.answers,
        count,
        topicIds,
        skills: skill ? [skill] : undefined,
        difficulty,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [started],
  )

  const weakest = [...topicMastery(state.answers)].filter((t) => t.attempts > 0).sort((a, b) => a.mastery - b.mastery)[0]

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="تمرین هدفمند"
        desc="به‌جای تمرین تصادفی، سؤال‌ها بر اساس مبحث ضعیف و سطح دشواری متناسب با تسلط فعلی انتخاب می‌شوند."
        badge={<Status value="فعال" />}
        actions={
          <Link to="/bank" className="btn btn-outline btn-sm">
            بانک سؤال
          </Link>
        }
      />

      {weakest && (
        <Card title="پیشنهاد سامانه" subtitle="از دادهٔ واقعی خودت">
          <p style={{ margin: 0 }}>
            ضعیف‌ترین مبحث دیده‌شدهٔ تو <strong>{weakest.title}</strong> با تسلط تخمینی {toFa(Math.round(weakest.mastery))}٪
            است.{' '}
            <Link to={`/learn/${weakest.topicId}`}>مرور درس‌نامه</Link> یا تمرین همین مبحث را انتخاب کن.
          </p>
        </Card>
      )}

      <Card title="تنظیم تمرین">
        <div className="settings-grid">
          <div>
            <p className="field-label">فصل‌ها</p>
            <div className="row" style={{ gap: 6 }}>
              <button className="chip" aria-pressed={chapterIds.length === 0} onClick={() => setChapterIds([])}>
                همه
              </button>
              {chapters.map((c) => (
                <button
                  key={c.id}
                  className="chip"
                  aria-pressed={chapterIds.includes(c.id)}
                  onClick={() => {
                    setChapterIds((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id]))
                    setStarted((x) => x + 1)
                  }}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="skill">مهارت</label>
            <select
              id="skill"
              className="input"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value)
                setStarted((x) => x + 1)
              }}
            >
              <option value="">همهٔ مهارت‌ها</option>
              {skills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="diff">سطح دشواری</label>
            <select
              id="diff"
              className="input"
              value={String(difficulty)}
              onChange={(e) => {
                const v = e.target.value
                setDifficulty(v === 'auto' ? 'auto' : (Number(v) as 1 | 2 | 3 | 4))
                setStarted((x) => x + 1)
              }}
            >
              <option value="auto">خودکار (متناسب با تسلط)</option>
              <option value="1">آسان</option>
              <option value="2">متوسط</option>
              <option value="3">دشوار</option>
              <option value="4">چالشی (سمپاد)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="count">تعداد سؤال: {toFa(count)}</label>
            <input id="count" type="range" min={3} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          </div>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn btn-primary btn-sm" onClick={() => setStarted((x) => x + 1)}>
            ساخت تمرین تازه
          </button>
          <span className="muted small">
            {questions.length} سؤال در بانک · {toFa(qs.length)} سؤال در این دور
          </span>
        </div>
      </Card>

      <QuizRunner
        key={started}
        questions={qs}
        context="تمرین"
        title="تمرین هدفمند"
        onFinishRedirect="/progress"
      />
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { questions } from '../data/questions'
import { hasOwnLesson, lessonFor, lessonHref, questionTopicIds } from '../data/topics'
import { ERROR_TAGS, LEVELS, LEVEL_LABEL, TOPIC_LABEL } from '../data/types'
import type { ErrorTag, Level, Question, TopicId } from '../data/types'
import { Badge, Breadcrumb, Card, Empty, ProgressBar } from '../components/Surfaces'
import { LevelBadge } from '../components/Lesson'
import { Button, ButtonLink } from '../components/Button'
import { RichText } from '../components/RichText'
import { FigureView } from '../components/Figure'
import { tabIndexFor, useRadioKeys } from '../components/ChoiceGroup'
import { toFaDigits } from '../components/Num'
import { recordAttempt, useProgress } from '../lib/progress'
import './practice.css'

const TOPICS: TopicId[] = questionTopicIds

type Filter = TopicId | 'all'
type LevelFilter = Level | 'all'

/** سطح یک سؤال؛ سؤال‌های قدیمی بی‌سطح، «پایه» حساب می‌شوند. */
const levelOf = (q: Question): Level => q.level ?? 'basic'

export function Practice() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('topic')
  const initial: Filter = raw && TOPICS.includes(raw as TopicId) ? (raw as TopicId) : 'all'
  const rawLevel = params.get('level')
  const initialLevel: LevelFilter = rawLevel && LEVELS.includes(rawLevel as Level) ? (rawLevel as Level) : 'all'
  const [filter, setFilter] = useState<Filter>(initial)
  const [level, setLevel] = useState<LevelFilter>(initialLevel)
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const progress = useProgress()

  // وقتی پاسخ ثبت شد، صفحه‌خوان باید نتیجه را بخواند — فوکوس را به کادر توضیح می‌بریم.
  useEffect(() => {
    if (chosen !== null) feedbackRef.current?.focus()
  }, [chosen, index])

  const pool = useMemo(
    () =>
      questions.filter((q) => (filter === 'all' || q.topic === filter) && (level === 'all' || levelOf(q) === level)),
    [filter, level],
  )
  const q: Question | undefined = pool[Math.min(index, pool.length - 1)]
  const lesson = q ? lessonHref(q.topic) : null
  const radio = useRadioKeys(q?.choices.length ?? 0, chosen !== null)

  const answeredIds = new Set(progress.attempts.map((a) => a.qid))
  const answeredInPool = pool.filter((p) => answeredIds.has(p.id)).length

  function applyFilters(nextTopic: Filter, nextLevel: LevelFilter) {
    setFilter(nextTopic)
    setLevel(nextLevel)
    setIndex(0)
    setChosen(null)
    const params: Record<string, string> = {}
    if (nextTopic !== 'all') params.topic = nextTopic
    if (nextLevel !== 'all') params.level = nextLevel
    setParams(params)
  }

  function answer(choice: number) {
    if (!q || chosen !== null) return
    setChosen(choice)
    const correct = choice === q.correct
    const tag: ErrorTag | null = correct ? null : (q.wrongNotes[wrongIndex(q, choice)]?.tag ?? 'no-error-just-guess')
    recordAttempt({ qid: q.id, topic: q.topic, chosen: choice, correct, tag })
  }

  function next() {
    setChosen(null)
    setIndex((i) => Math.min(i + 1, pool.length - 1))
  }

  if (!q) {
    return <Empty title="سؤالی برای این مبحث نیست">فیلتر دیگری انتخاب کنید.</Empty>
  }

  const done = chosen !== null
  const isCorrect = done && chosen === q.correct
  const wrongNote = done && !isCorrect ? q.wrongNotes[wrongIndex(q, chosen)] : null

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'تمرین' }]} />

      <div className="page-head">
        <div>
          <h1>تمرین هدفمند</h1>
          <p>
            هر پاسخ نادرست برچسب نوع خطا می‌خورد تا بدانی کدام تصور غلط تو را به آن گزینه رسانده — نه فقط اینکه «غلط
            بود».
          </p>
        </div>
      </div>

      <div className="filter-bar" role="group" aria-label="انتخاب مبحث">
        <button
          type="button"
          className={`chip${filter === 'all' ? ' chip--active' : ''}`}
          onClick={() => applyFilters('all', level)}
          aria-pressed={filter === 'all'}
        >
          همه ({toFaDigits(questions.length)})
        </button>
        {TOPICS.map((t) => {
          const n = questions.filter((qq) => qq.topic === t).length
          return (
            <button
              key={t}
              type="button"
              className={`chip${filter === t ? ' chip--active' : ''}`}
              onClick={() => applyFilters(t, level)}
              aria-pressed={filter === t}
            >
              {TOPIC_LABEL[t]} ({toFaDigits(n)})
            </button>
          )
        })}
      </div>

      <div className="filter-bar filter-bar--level" role="group" aria-label="انتخاب سطح">
        <span className="filter-bar__label">سطح:</span>
        <button
          type="button"
          className={`chip${level === 'all' ? ' chip--active' : ''}`}
          onClick={() => applyFilters(filter, 'all')}
          aria-pressed={level === 'all'}
        >
          همه ({toFaDigits(questions.length)})
        </button>
        {LEVELS.map((lv) => {
          const n = questions.filter((qq) => levelOf(qq) === lv).length
          return (
            <button
              key={lv}
              type="button"
              className={`chip${level === lv ? ' chip--active' : ''}`}
              onClick={() => applyFilters(filter, lv)}
              aria-pressed={level === lv}
            >
              {LEVEL_LABEL[lv]} ({toFaDigits(n)})
            </button>
          )
        })}
      </div>

      <Card>
        <div className="practice__meta">
          <div className="row">
            <Badge tone="brand">
              سؤال {toFaDigits(index + 1)} از {toFaDigits(pool.length)}
            </Badge>
            <Badge>{TOPIC_LABEL[q.topic]}</Badge>
            <LevelBadge level={levelOf(q)} />
            <Badge tone={q.difficulty === 'آسان' ? 'ok' : q.difficulty === 'متوسط' ? 'warn' : 'danger'}>
              {q.difficulty}
            </Badge>
          </div>
          <span className="text-xs text-muted">
            {toFaDigits(answeredInPool)} از {toFaDigits(pool.length)} پاسخ داده‌شده
          </span>
        </div>

        <ProgressBar value={(answeredInPool / pool.length) * 100} showValue={false} />

        <p className="practice__prompt">
          <RichText text={q.prompt} />
        </p>
        {q.figure && <FigureView figure={q.figure} />}

        <div className="practice__choices" role="radiogroup" aria-label="گزینه‌ها">
          {q.choices.map((c, i) => {
            const state = !done ? 'idle' : i === q.correct ? 'correct' : chosen === i ? 'wrong' : 'idle'
            return (
              <button
                key={i}
                ref={radio.setRef(i)}
                type="button"
                role="radio"
                aria-checked={chosen === i}
                tabIndex={tabIndexFor(i, chosen)}
                disabled={done}
                className={`pchoice pchoice--${state}${chosen === i && !done ? ' pchoice--picked' : ''}`}
                onClick={() => answer(i)}
                onKeyDown={(e) => radio.onKeyDown(e, i)}
              >
                <span className="pchoice__key" aria-hidden="true">
                  {['الف', 'ب', 'ج', 'د'][i] ?? toFaDigits(i + 1)}
                </span>
                <span className="pchoice__text">
                  <RichText text={c} />
                </span>
                {done && i === q.correct && (
                  <span className="pchoice__mark" aria-hidden="true">
                    ✓
                  </span>
                )}
                {done && state === 'wrong' && (
                  <span className="pchoice__mark" aria-hidden="true">
                    ✕
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {done && (
          <div
            className={`answer-box ${isCorrect ? 'answer-box--ok' : 'answer-box--bad'}`}
            role="status"
            tabIndex={-1}
            ref={feedbackRef}
          >
            <p className="answer-box__title">
              {isCorrect ? '✓ درست' : `✕ نادرست — نوع خطا: ${wrongNote ? ERROR_TAGS[wrongNote.tag].label : 'نامشخص'}`}
            </p>

            {wrongNote && (
              <p className="answer-box__note">
                <strong>چرا این گزینه جواب نیست: </strong>
                <RichText text={wrongNote.note} />
              </p>
            )}

            {wrongNote && (
              <p className="answer-box__hint">
                <strong>قاعده‌ای که یادت رفته: </strong>
                {ERROR_TAGS[wrongNote.tag].hint}
              </p>
            )}

            <p className="answer-box__solution">
              <strong>پاسخ درست: </strong>
              <RichText text={q.solution} />
            </p>

            <div className="answer-box__actions">
              {lesson ? (
                <Link to={lesson} className="text-sm answer-box__learn">
                  {hasOwnLesson(q.topic)
                    ? 'مرور درس‌نامهٔ این مبحث'
                    : `مرور «${TOPIC_LABEL[q.topic]}» در درس‌نامهٔ ${TOPIC_LABEL[lessonFor(q.topic) ?? q.topic]}`}
                </Link>
              ) : (
                <span className="text-sm text-muted">برای این مبحث درس‌نامه‌ای نوشته نشده است.</span>
              )}
              <Button onClick={next} disabled={index >= pool.length - 1}>
                سؤال بعدی
              </Button>
            </div>
            {index >= pool.length - 1 && (
              <p className="text-sm answer-box__end">
                این آخرین سؤال این فیلتر بود. <Link to="/progress">پیشرفت خود را ببین</Link>.
              </p>
            )}
          </div>
        )}
      </Card>

      <div className="row practice__foot">
        <Button
          variant="ghost"
          size="sm"
          leading="🖨"
          onClick={() => window.print()}
          title="چاپ همهٔ سؤال‌های این فیلتر با پاسخ‌ها"
        >
          چاپ برگهٔ تمرین
        </Button>
        <Button variant="outline" size="sm" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
          سؤال قبلی
        </Button>
        <ButtonLink to="/progress" variant="ghost" size="sm">
          دیدن پنل پیشرفت
        </ButtonLink>
      </div>
    </div>
  )
}

/** ایندکس توضیح خطا برای گزینهٔ انتخاب‌شده: هر گزینهٔ نادرست یکی از سه یادداشت را می‌گیرد. */
function wrongIndex(q: Question, choice: number): number {
  const wrongs = q.choices.map((_, i) => i).filter((i) => i !== q.correct)
  const at = wrongs.indexOf(choice)
  return at === -1 ? 0 : at
}

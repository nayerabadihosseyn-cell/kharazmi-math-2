import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Question, AnswerRecord } from '../types'
import { useApp } from '../state'
import { detectError } from '../lib/analytics'
import { faDate, toFa } from '../lib/format'
import { Card, ProgressBar } from './ui'
import { findTopic } from '../data/curriculum'
import { difficultyLabel } from '../data/questions'

type Props = {
  questions: Question[]
  context: AnswerRecord['context']
  title: string
  /** زمان کل به ثانیه — اگر نباشد، بی‌زمان است */
  durationSec?: number
  showSolutions?: boolean
  onFinishRedirect?: string
  onFinish?: (result: { answers: AnswerRecord[]; score: number; total: number }) => void
  intro?: React.ReactNode
}

export function QuizRunner({ questions, context, title, durationSec, showSolutions = true, onFinishRedirect, onFinish, intro }: Props) {
  const { addAnswer, addXp, pushNotification } = useApp()
  const navigate = useNavigate()
  const [started, setStarted] = useState(false)
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [records, setRecords] = useState<AnswerRecord[]>([])
  const [done, setDone] = useState(false)
  const [remaining, setRemaining] = useState(durationSec ?? 0)
  const timerRef = useRef<number | null>(null)

  const q = questions[i]
  const total = questions.length

  useEffect(() => {
    if (!started || done || !durationSec) return
    timerRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(timerRef.current!)
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [started, done, durationSec])

  useEffect(() => {
    if (durationSec && started && !done && remaining === 0) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining])

  const score = useMemo(() => records.filter((r) => r.correct).length, [records])

  function record(given: number | string) {
    const res = detectError(q, given)
    const rec: AnswerRecord = {
      questionId: q.id,
      topicId: q.topicId,
      skill: q.skill,
      correct: res.correct,
      errorLabel: res.errorLabel,
      at: Date.now(),
      context,
    }
    setRecords((r) => [...r, rec])
    addAnswer(rec)
    return res
  }

  function submit() {
    if (!q) return
    if (q.type === 'چهارگزینه‌ای' && picked === null) return
    if (q.type !== 'چهارگزینه‌ای' && text.trim() === '') return
    const given = q.type === 'چهارگزینه‌ای' ? picked! : text
    record(given)
    addXp(q.difficulty * 5)
    setRevealed(true)
  }

  function next() {
    if (i + 1 >= total) {
      finish()
      return
    }
    setI(i + 1)
    setPicked(null)
    setText('')
    setRevealed(false)
  }

  function finish() {
    if (done) return
    setDone(true)
    if (timerRef.current) window.clearInterval(timerRef.current)
    const s = records.filter((r) => r.correct).length
    pushNotification({
      kind: 'سیستم',
      title: `${title} تمام شد`,
      body: `نتیجه: ${toFa(s)} از ${toFa(records.length)} پاسخ درست در ${faDate(Date.now())}.`,
    })
    onFinish?.({ answers: records, score: s, total: records.length })
    setDone(true)
  }

  if (!started) {
    return (
      <Card title={title} subtitle={intro ? undefined : `${toFa(total)} سؤال${durationSec ? ` · ${toFa(Math.ceil(durationSec / 60))} دقیقه` : ' · بدون محدودیت زمان'}`}>
        {intro}
        <div className="quiz-intro">
          <div>
            <span className="badge badge-brand">{context}</span>
            <span className="badge">{toFa(total)} سؤال</span>
            {durationSec && <span className="badge badge-warn">زمان‌دار</span>}
            <p className="muted small" style={{ margin: '10px 0 0' }}>
              پس از هر پاسخ، پاسخ تشریحی نمایش داده می‌شود
              {showSolutions ? '' : ' (در آزمون رسمی، بازخورد در پایان ارائه می‌شود)'}. همهٔ نتیجه‌ها روی همین دستگاه
              ذخیره می‌شوند.
            </p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setStarted(true)}>
            شروع
          </button>
        </div>
      </Card>
    )
  }

  if (done) {
    return (
      <Card>
        <div className="result-hero">
          <div className="result-ring" style={{ ['--p' as string]: `${total ? (score / total) * 100 : 0}%` }}>
            <span>
              {toFa(score)}
              <small>/ {toFa(total)}</small>
            </span>
          </div>
          <div>
            <h2 style={{ margin: '0 0 4px' }}>نتیجه ثبت شد</h2>
            <p className="muted" style={{ margin: 0 }}>
              {total ? toFa(Math.round((score / total) * 100)) : 0}٪ پاسخ درست — تحلیل کامل و پیشنهاد قدم بعدی در
              صفحهٔ پیشرفت است.
            </p>
          </div>
        </div>
        <div className="stack" style={{ marginTop: 18 }}>
          {questions.map((qq, idx) => {
            const r = records[idx]
            const t = findTopic(qq.topicId)
            return (
              <details key={qq.id} className="review-item">
                <summary>
                  <span className={`review-dot ${r?.correct ? 'ok' : 'no'}`} aria-hidden="true">
                    {r?.correct ? '✓' : '✕'}
                  </span>
                  <span className="review-q">{qq.prompt}</span>
                  <span className="badge">{t?.title}</span>
                </summary>
                <div className="review-body">
                  <p>
                    <strong>پاسخ درست: </strong>
                    {qq.type === 'چهارگزینه‌ای' ? qq.choices?.[qq.correct as number] : String(qq.correct)}
                  </p>
                  <ol className="solution-steps">
                    {qq.solution.map((s, k) => (
                      <li key={k}>{s}</li>
                    ))}
                  </ol>
                  {!r?.correct && r?.errorLabel && (
                    <p className="small" style={{ color: 'var(--danger-500)' }}>
                      خطای شناسایی‌شده: {r.errorLabel}
                    </p>
                  )}
                  <p className="small muted" style={{ margin: 0 }}>
                    منبع: {qq.source} · مهارت: {qq.skill} · دشواری: {difficultyLabel[qq.difficulty]}
                  </p>
                </div>
              </details>
            )
          })}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button
            className="btn btn-outline"
            onClick={() => {
              setStarted(false)
              setDone(false)
              setI(0)
              setRecords([])
              setPicked(null)
              setText('')
              setRevealed(false)
              setRemaining(durationSec ?? 0)
            }}
          >
            تلاش دوباره
          </button>
          {onFinishRedirect ? (
            <Link to={onFinishRedirect} className="btn btn-primary">
              دیدن تحلیل پیشرفت
            </Link>
          ) : (
            <button className="btn btn-primary" onClick={() => navigate('/progress')}>
              دیدن تحلیل پیشرفت
            </button>
          )}
        </div>
      </Card>
    )
  }

  if (!q) return null
  const res = revealed ? detectError(q, q.type === 'چهارگزینه‌ای' ? picked! : text) : null

  return (
    <Card>
      <div className="quiz-top">
        <div className="row-between" style={{ marginBottom: 8 }}>
          <span className="badge badge-brand">
            سؤال {toFa(i + 1)} از {toFa(total)}
          </span>
          <div className="row" style={{ gap: 6 }}>
            <span className="badge">{findTopic(q.topicId)?.title}</span>
            <span className="badge">{difficultyLabel[q.difficulty]}</span>
            {durationSec && (
              <span className={`badge ${remaining < 60 ? 'badge-danger' : 'badge-warn'}`}>
                ⏱ {toFa(Math.floor(remaining / 60))}:{toFa(String(remaining % 60).padStart(2, '0'))}
              </span>
            )}
          </div>
        </div>
        <ProgressBar value={((i + (revealed ? 1 : 0)) / total) * 100} />
      </div>

      <div className="question-body">
        <p className="question-prompt">{q.prompt}</p>

        {q.type === 'چهارگزینه‌ای' && (
          <div className="choices" role="radiogroup" aria-label="گزینه‌ها">
            {q.choices!.map((c, idx) => {
              const isCorrect = idx === q.correct
              const isPicked = picked === idx
              const cls = revealed ? (isCorrect ? 'choice correct' : isPicked ? 'choice wrong' : 'choice') : isPicked ? 'choice picked' : 'choice'
              return (
                <button
                  key={idx}
                  className={cls}
                  role="radio"
                  aria-checked={isPicked}
                  disabled={revealed}
                  onClick={() => setPicked(idx)}
                >
                  <span className="choice-key" aria-hidden="true">{['الف', 'ب', 'ج', 'د'][idx]}</span>
                  <span className="math-inline">{c}</span>
                </button>
              )
            })}
          </div>
        )}

        {q.type === 'درست/غلط' && (
          <div className="choices" role="radiogroup" aria-label="درست یا غلط">
            {['درست', 'غلط'].map((label, idx) => {
              const isCorrect = idx === Number(q.correct)
              const isPicked = picked === idx
              const cls = revealed ? (isCorrect ? 'choice correct' : isPicked ? 'choice wrong' : 'choice') : isPicked ? 'choice picked' : 'choice'
              return (
                <button key={label} className={cls} role="radio" aria-checked={isPicked} disabled={revealed} onClick={() => setPicked(idx)}>
                  <span className="choice-key" aria-hidden="true">{idx === 0 ? '✓' : '✕'}</span>
                  {label}
                </button>
              )
            })}
          </div>
        )}

        {q.type === 'پاسخ کوتاه' && (
          <div className="field" style={{ maxWidth: 320 }}>
            <label htmlFor="short-answer">پاسخ خود را بنویس (اعداد فارسی هم پذیرفته می‌شود)</label>
            <input
              id="short-answer"
              className="input"
              value={text}
              disabled={revealed}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !revealed) submit()
              }}
              placeholder="پاسخ…"
              autoComplete="off"
              dir="ltr"
              style={{ textAlign: 'center', fontSize: '1.05rem' }}
            />
          </div>
        )}

        {revealed && (
          <div className={`feedback ${res?.correct ? 'ok' : 'no'}`} role="status">
            <strong>{res?.correct ? 'درست است 🎉' : 'درست نبود'}</strong>
            {!res?.correct && (
              <p style={{ margin: '2px 0 6px' }}>
                پاسخ درست: <strong>{q.type === 'چهارگزینه‌ای' ? q.choices?.[q.correct as number] : String(q.correct)}</strong>
                {res?.errorLabel && <span className="muted"> — خطای رایج: {res.errorLabel}</span>}
              </p>
            )}
            <ol className="solution-steps">
              {q.solution.map((s, k) => (
                <li key={k}>{s}</li>
              ))}
            </ol>
            {(q.misconceptions?.length ?? 0) > 0 && (
              <p className="small muted" style={{ margin: 0 }}>
                خطاهای رایج این سؤال: {q.misconceptions!.map((m) => m.label).join(' · ')}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="row-between" style={{ marginTop: 16 }}>
        <span className="muted small">
          منبع سؤال: {q.source} · مهارت: {q.skill}
        </span>
        {!revealed ? (
          <button
            className="btn btn-primary"
            onClick={submit}
            disabled={q.type === 'چهارگزینه‌ای' || q.type === 'درست/غلط' ? picked === null : text.trim() === ''}
          >
            ثبت پاسخ
          </button>
        ) : (
          <button className="btn btn-primary" onClick={next}>
            {i + 1 >= total ? 'پایان و نتیجه' : 'سؤال بعدی'}
          </button>
        )}
      </div>
    </Card>
  )
}

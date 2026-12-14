import { useEffect, useState } from 'react'
import type { ErrorTag, Level, Question, TopicId } from '../data/types'
import { questionTopicIds } from '../data/topics'
import { recordAttempt } from './progress'

/**
 * ───────────────────────── موتور آزمون — T-104 ─────────────────────────
 * آزمون زمان‌دار با وضعیت ماندگار: اگر صفحه را رفرش کنی، آزمون و زمان
 * از دست نمی‌رود (مهلت با زمان مطلق ذخیره می‌شود، نه با شمارنده).
 * نتیجه در همان `ryn:progress:v1` هم ثبت می‌شود تا پنل پیشرفت کامل شود.
 * ────────────────────────────────────────────────────────────────────────
 */

const ACTIVE_KEY = 'ryn:exam-active:v1'
const HISTORY_KEY = 'ryn:exam-history:v1'
const HISTORY_MAX = 10

export type ExamLevel = Level | 'all'

export type ExamConfig = {
  scope: 'all' | TopicId
  count: number
  minutes: number
  /** سطح سؤال‌های آزمون؛ آزمون‌های قدیمی که این فیلد را ندارند «همه» حساب می‌شوند. */
  level?: ExamLevel
}

export type ActiveExam = {
  id: string
  startedAt: number
  /** زمان مطلق پایان — با رفرش هم درست می‌ماند */
  deadline: number
  config: ExamConfig
  qids: string[]
  answers: Record<string, number>
}

export type ExamResult = {
  id: string
  config: ExamConfig
  qids: string[]
  answers: Record<string, number>
  startedAt: number
  finishedAt: number
  durationMs: number
  timedOut: boolean
}

/* ───────────────────────── ذخیره و خواندن ───────────────────────── */

function readJSON<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* بی‌صدا رد شو */
  }
}

export function isActive(v: unknown): v is ActiveExam {
  if (!v || typeof v !== 'object') return false
  const a = v as Record<string, unknown>
  return (
    typeof a.id === 'string' &&
    typeof a.startedAt === 'number' &&
    typeof a.deadline === 'number' &&
    Array.isArray(a.qids) &&
    typeof a.answers === 'object' &&
    a.answers !== null
  )
}

/* ───────────────────────── اشتراک وضعیت ───────────────────────── */

type Listener = () => void
const listeners = new Set<Listener>()
let active: ActiveExam | null = (() => {
  const raw = readJSON<unknown>(ACTIVE_KEY, null)
  return isActive(raw) ? raw : null
})()
let history: ExamResult[] = readJSON<ExamResult[]>(HISTORY_KEY, [])

function emit() {
  listeners.forEach((l) => l())
  // ذخیره‌ها اینجا متمرکزند
  if (active) writeJSON(ACTIVE_KEY, active)
  else {
    try {
      localStorage.removeItem(ACTIVE_KEY)
    } catch {
      /* رد شو */
    }
  }
  writeJSON(HISTORY_KEY, history)
}

export function getActive(): ActiveExam | null {
  return active
}
export function getHistory(): ExamResult[] {
  return history
}

/* ───────────────────────── عملیات آزمون ───────────────────────── */

function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * انتخاب سؤال: اول سؤال‌هایی که دانش‌آموز هنوز ندیده، بعد بقیه.
 * این‌طور هر آزمون چیز تازه‌ای هم دارد، بدون اینکه از بانک بیرون بزند.
 */
export function startExam(config: ExamConfig, pool: Question[], seenIds: Set<string>): ActiveExam {
  const level = config.level ?? 'all'
  const scoped = pool.filter(
    (q) => (config.scope === 'all' || q.topic === config.scope) && (level === 'all' || (q.level ?? 'basic') === level),
  )
  const unseen = shuffle(scoped.filter((q) => !seenIds.has(q.id)))
  const seen = shuffle(scoped.filter((q) => seenIds.has(q.id)))
  const picked = [...unseen, ...seen].slice(0, Math.min(config.count, scoped.length))

  const now = Date.now()
  active = {
    id: `ex-${now}`,
    startedAt: now,
    deadline: now + config.minutes * 60_000,
    config,
    qids: picked.map((q) => q.id),
    answers: {},
  }
  emit()
  return active
}

export function setAnswer(qid: string, choice: number) {
  if (!active) return
  active = { ...active, answers: { ...active.answers, [qid]: choice } }
  emit()
}

export function clearAnswer(qid: string) {
  if (!active) return
  const next = { ...active.answers }
  delete next[qid]
  active = { ...active, answers: next }
  emit()
}

/**
 * پایان آزمون: نتیجه ساخته می‌شود، در تاریخچه می‌ماند، و هر پاسخِ داده‌شده
 * با برچسب خطا در پیشرفت ثبت می‌شود تا پنل پیشرفت کامل شود.
 */
export function finishExam(timedOut: boolean, pool: Question[]): ExamResult | null {
  if (!active) return null
  const finishedAt = Date.now()
  const result: ExamResult = {
    id: active.id,
    config: active.config,
    qids: active.qids,
    answers: active.answers,
    startedAt: active.startedAt,
    finishedAt,
    durationMs: finishedAt - active.startedAt,
    timedOut,
  }

  for (const qid of result.qids) {
    const chosen = result.answers[qid]
    if (chosen === undefined) continue // بی‌پاسخ در پیشرفت ثبت نمی‌شود
    const q = pool.find((x) => x.id === qid)
    if (!q) continue
    const correct = chosen === q.correct
    const tag: ErrorTag | null = correct ? null : tagForChoice(q, chosen)
    recordAttempt({ qid, topic: q.topic, chosen, correct, tag })
  }

  history = [result, ...history.filter((h) => h.id !== result.id)].slice(0, HISTORY_MAX)
  active = null
  emit()
  return result
}

export function abandonExam() {
  active = null
  emit()
}

export function tagForChoice(q: Question, choice: number): ErrorTag {
  const wrongs = q.choices.map((_, i) => i).filter((i) => i !== q.correct)
  const at = wrongs.indexOf(choice)
  return q.wrongNotes[at]?.tag ?? 'no-error-just-guess'
}

/* ───────────────────────── تحلیل نتیجه ───────────────────────── */

export type QuestionReview = {
  q: Question | undefined
  chosen: number | undefined
  correct: boolean
  answered: boolean
  tag: ErrorTag | null
}

export type ExamAnalysis = {
  total: number
  correct: number
  wrong: number
  unanswered: number
  score: number
  perTopic: { topic: TopicId; label: string; total: number; correct: number }[]
  errors: { tag: ErrorTag; count: number }[]
  review: QuestionReview[]
}

export function analyze(result: ExamResult, pool: Question[], labels: Record<TopicId, string>): ExamAnalysis {
  const review: QuestionReview[] = result.qids.map((qid) => {
    const q = pool.find((x) => x.id === qid)
    const chosen = result.answers[qid]
    const correct = q !== undefined && chosen === q.correct
    return {
      q,
      chosen,
      correct,
      answered: chosen !== undefined,
      tag: q && chosen !== undefined && !correct ? tagForChoice(q, chosen) : null,
    }
  })

  const answered = review.filter((r) => r.answered)
  const correct = review.filter((r) => r.correct)
  const errorMap = new Map<ErrorTag, number>()
  for (const r of review) {
    if (r.answered && !r.correct && r.tag) errorMap.set(r.tag, (errorMap.get(r.tag) ?? 0) + 1)
  }

  const topicIds: TopicId[] = questionTopicIds
  const perTopic = topicIds
    .map((topic) => {
      const items = review.filter((r) => r.q?.topic === topic)
      return {
        topic,
        label: labels[topic],
        total: items.length,
        correct: items.filter((r) => r.correct).length,
      }
    })
    .filter((t) => t.total > 0)

  return {
    total: result.qids.length,
    correct: correct.length,
    wrong: answered.length - correct.length,
    unanswered: review.length - answered.length,
    score: result.qids.length === 0 ? 0 : Math.round((correct.length / result.qids.length) * 100),
    perTopic,
    errors: [...errorMap.entries()].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count })),
    review,
  }
}

/* ───────────────────────── قلاب ───────────────────────── */

export function useExam() {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
  return { active, history }
}

/** ثانیه‌های باقی‌مانده تا پایان مهلت (هیچ‌وقت منفی نمی‌شود). */
export function useRemaining(deadline: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!deadline) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [deadline])
  if (!deadline) return 0
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

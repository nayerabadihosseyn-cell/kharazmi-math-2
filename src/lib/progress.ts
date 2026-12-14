import { useEffect, useState } from 'react'
import type { ErrorTag, TopicId } from '../data/types'
import { TOPIC_LABEL } from '../data/types'
import { hasOwnLesson, lessonHref, questionTopicIds } from '../data/topics'

/**
 * ───────────────────── سنجش تسلط و پنل پیشرفت ─────────────────────
 * همه‌چیز روی همین دستگاه در localStorage می‌ماند و به هیچ سروری
 * فرستاده نمی‌شود. هیچ عدد ساختگی نمایش داده نمی‌شود: تا وقتی سؤالی
 * پاسخ داده نشده، تسلط «—» است، نه ۰٪ که به‌نظر «شکست» بیاید.
 * ──────────────────────────────────────────────────────────────────
 */

const KEY = 'ryn:progress:v1'

export type Attempt = {
  qid: string
  topic: TopicId
  /** گزینه‌ای که دانش‌آموز زد */
  chosen: number
  correct: boolean
  /** اگر غلط بود، خطای متناظر */
  tag: ErrorTag | null
  at: number
}

type State = {
  attempts: Attempt[]
}

const EMPTY: State = { attempts: [] }

function isAttempt(v: unknown): v is Attempt {
  if (!v || typeof v !== 'object') return false
  const a = v as Record<string, unknown>
  return (
    typeof a.qid === 'string' &&
    typeof a.topic === 'string' &&
    typeof a.chosen === 'number' &&
    typeof a.correct === 'boolean' &&
    (a.tag === null || typeof a.tag === 'string') &&
    typeof a.at === 'number'
  )
}

export function readState(): State {
  try {
    if (typeof localStorage === 'undefined') return EMPTY
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return EMPTY
    const list = (parsed as { attempts?: unknown }).attempts
    if (!Array.isArray(list)) return EMPTY
    return { attempts: list.filter(isAttempt) }
  } catch {
    return EMPTY
  }
}

function write(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* حافظه پر است — بی‌صدا رد شو */
  }
}

/* ─────────────── اشتراک بین چند کامپوننت (پیشرفت + تمرین) ─────────────── */

type Listener = () => void
const listeners = new Set<Listener>()
let cache: State = readState()

export function getState(): State {
  return cache
}

function commit(next: State) {
  cache = next
  write(next)
  listeners.forEach((l) => l())
}

export function recordAttempt(a: Omit<Attempt, 'at'>) {
  // آخرین پاسخ همان سؤال جایگزین می‌شود تا تکرار، تسلط را باد نکند.
  const others = cache.attempts.filter((x) => x.qid !== a.qid)
  commit({ attempts: [...others, { ...a, at: Date.now() }] })
}

export function resetProgress() {
  commit(EMPTY)
}

export function useProgress() {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
  return cache
}

/* ───────────────────────────── محاسبات ───────────────────────────── */

export type TopicStat = {
  topic: TopicId
  label: string
  /** درصد تسلط؛ null یعنی هنوز داده‌ای نیست */
  mastery: number | null
  answered: number
  correct: number
  /** پرتکرارترین خطا در این مبحث */
  topError: { tag: ErrorTag; count: number } | null
  /** پاسخ‌های نادرستِ بی‌برچسب (حدس) */
  guesses: number
}

/** فهرست مبحث‌ها از داده می‌آید، نه از یک آرایهٔ دستی. */
const TOPICS: TopicId[] = questionTopicIds

export function topicStats(attempts: Attempt[]): TopicStat[] {
  return TOPICS.map((topic) => {
    const list = attempts.filter((a) => a.topic === topic)
    const correct = list.filter((a) => a.correct).length
    const counts = new Map<ErrorTag, number>()
    for (const a of list) {
      if (!a.correct && a.tag) counts.set(a.tag, (counts.get(a.tag) ?? 0) + 1)
    }
    const top = [...counts.entries()].sort((x, y) => y[1] - x[1])[0]
    return {
      topic,
      label: TOPIC_LABEL[topic],
      mastery: list.length === 0 ? null : Math.round((correct / list.length) * 100),
      answered: list.length,
      correct,
      topError: top ? { tag: top[0], count: top[1] } : null,
      guesses: list.filter((a) => !a.correct && !a.tag).length,
    }
  })
}

export function overallStats(attempts: Attempt[]) {
  const answered = attempts.length
  const correct = attempts.filter((a) => a.correct).length
  const counts = new Map<ErrorTag, number>()
  for (const a of attempts) {
    if (!a.correct && a.tag) counts.set(a.tag, (counts.get(a.tag) ?? 0) + 1)
  }
  const ranked = [...counts.entries()].sort((x, y) => y[1] - x[1]).map(([tag, count]) => ({ tag, count }))
  return {
    answered,
    correct,
    mastery: answered === 0 ? null : Math.round((correct / answered) * 100),
    rankedErrors: ranked,
    weakTopics: topicStats(attempts)
      .filter((t) => t.mastery !== null && t.mastery < 60)
      .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0)),
  }
}

/** پیشنهاد قدم بعدی، بر اساس داده‌ی واقعی — نه تصادفی. */
export function nextStep(attempts: Attempt[]): { title: string; reason: string; to: string } {
  const stats = topicStats(attempts)
  // مبحثی که درس‌نامهٔ مستقل دارد اولویت دارد؛ «کاربردی» درس‌نامه ندارد
  // و باید آخرین انتخاب باشد، وگرنه کاربر بی‌دلیل به درس‌نامهٔ دیگری می‌رود.
  const untouched =
    stats.find((s) => s.mastery === null && hasOwnLesson(s.topic)) ?? stats.find((s) => s.mastery === null)
  if (untouched) {
    const href = lessonHref(untouched.topic)
    if (href) {
      return {
        title: `شروع از «${untouched.label}»`,
        reason: hasOwnLesson(untouched.topic)
          ? 'هنوز در این مبحث پاسخی ثبت نشده است.'
          : 'این مبحث درس‌نامهٔ جدا ندارد؛ نزدیک‌ترین مرور، اصل شمول و عدم شمول است.',
        to: href,
      }
    }
    return {
      title: `تمرین «${untouched.label}»`,
      reason: 'این مبحث درس‌نامهٔ مستقل ندارد، پس مستقیم به تمرینش می‌رویم.',
      to: `/practice?topic=${untouched.topic}`,
    }
  }
  const weakest = stats.filter((s) => s.mastery !== null).sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))[0]
  if (weakest && (weakest.mastery ?? 0) < 80) {
    return {
      title: `تمرین بیشتر روی «${weakest.label}»`,
      reason: `تسلط ${weakest.mastery}٪ — پایین‌ترین مبحث تو.`,
      to: `/practice?topic=${weakest.topic}`,
    }
  }
  return {
    title: 'همهٔ مبحث‌ها بالای ۸۰٪',
    reason: 'تسلط همهٔ مبحث‌ها بالای ۸۰٪ است؛ وقت آزمون زمان‌دار است.',
    to: '/exam',
  }
}

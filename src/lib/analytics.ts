import type { AnswerRecord, Question } from '../types'
import { allTopics, chapters, findTopic } from '../data/curriculum'
import { questions } from '../data/questions'

export type TopicMastery = {
  topicId: string
  title: string
  chapterId: string
  chapterTitle: string
  attempts: number
  correct: number
  accuracy: number
  /** ۰ تا ۱۰۰ — با اطمینان کم‌شمار شمرده می‌شود */
  mastery: number
  stage: 'دیده‌نشده' | 'آغازین' | 'در حال یادگیری' | 'نزدیک تسلط' | 'مسلط'
}

/** تسلط با فرمول «میانگین شونده به سمت ۵۰٪» تا با چند پاسخ، عدد گمراه‌کننده نسازد. */
export function masteryScore(attempts: number, correct: number): number {
  if (attempts === 0) return 0
  const accuracy = correct / attempts
  const confidence = attempts / (attempts + 4) // ۰ تا ۱
  const raw = accuracy * 100 * confidence + 50 * (1 - confidence)
  // اگر چند پاسخ و همه درست، کمتر از ۱۰۰ نماند
  return Math.max(0, Math.min(100, correct === attempts && attempts >= 3 ? Math.max(raw, 85) : raw))
}

export function stageOf(mastery: number, attempts: number): TopicMastery['stage'] {
  if (attempts === 0) return 'دیده‌نشده'
  if (attempts < 2) return 'آغازین'
  if (mastery < 55) return 'در حال یادگیری'
  if (mastery < 80) return 'نزدیک تسلط'
  return 'مسلط'
}

export function topicMastery(answers: AnswerRecord[]): TopicMastery[] {
  return allTopics.map((t) => {
    const rel = answers.filter((a) => a.topicId === t.id)
    const correct = rel.filter((a) => a.correct).length
    const m = masteryScore(rel.length, correct)
    const ch = chapters.find((c) => c.id === t.chapterId)!
    return {
      topicId: t.id,
      title: t.title,
      chapterId: t.chapterId,
      chapterTitle: ch.title,
      attempts: rel.length,
      correct,
      accuracy: rel.length ? (correct / rel.length) * 100 : 0,
      mastery: m,
      stage: stageOf(m, rel.length),
    }
  })
}

export function overallMastery(answers: AnswerRecord[]): number {
  const withData = topicMastery(answers).filter((t) => t.attempts > 0)
  if (withData.length === 0) return 0
  return withData.reduce((s, t) => s + t.mastery, 0) / withData.length
}

export type Diagnosis = {
  strengths: TopicMastery[]
  weaknesses: TopicMastery[]
  untouched: TopicMastery[]
  errorPatterns: { label: string; count: number; topicId?: string }[]
  recommended: { topicId: string; title: string; reason: string; action: string; href: string }[]
  headline: string
}

/**
 * تشخیص بر اساس «برچسب مهارت و خطای واقعی» — نه حدس دربارهٔ هوش یا توانایی دانش‌آموز.
 */
export function diagnose(answers: AnswerRecord[]): Diagnosis {
  const mastery = topicMastery(answers)
  const withData = mastery.filter((t) => t.attempts > 0)
  const strengths = [...withData].sort((a, b) => b.mastery - a.mastery).filter((t) => t.mastery >= 70).slice(0, 4)
  const weaknesses = [...withData].sort((a, b) => a.mastery - b.mastery).filter((t) => t.mastery < 70).slice(0, 4)
  const untouched = mastery.filter((t) => t.attempts === 0)

  const counts = new Map<string, { count: number; topicId?: string }>()
  for (const a of answers) {
    if (a.correct) continue
    const q = questions.find((x) => x.id === a.questionId)
    const label = a.errorLabel ?? q?.misconceptions?.[0]?.label ?? 'خطای بدون برچسب'
    const prev = counts.get(label) ?? { count: 0, topicId: a.topicId }
    counts.set(label, { count: prev.count + 1, topicId: a.topicId })
  }
  const errorPatterns = [...counts.entries()]
    .map(([label, v]) => ({ label, count: v.count, topicId: v.topicId }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const recommended: Diagnosis['recommended'] = []
  for (const w of weaknesses.slice(0, 3)) {
    const t = findTopic(w.topicId)
    if (!t) continue
    recommended.push({
      topicId: w.topicId,
      title: t.title,
      reason: `تسلط تخمینی ${Math.round(w.mastery)}٪ با ${w.attempts} پاسخ — کم‌ترین تسلط در مباحث دیده‌شده.`,
      action: t.labId || w.mastery < 50 ? 'درس‌نامه را مرور کن، بعد آزمایشگاه و ۵ تمرین هدفمند' : 'تمرین سطح دشوارتر + آزمون کوتاه',
      href: `/learn/${t.id}`,
    })
  }
  if (recommended.length === 0 && untouched.length > 0) {
    const t = untouched[0]
    recommended.push({
      topicId: t.topicId,
      title: t.title,
      reason: 'هنوز در این مبحث پاسخی ثبت نشده است.',
      action: 'با درس‌نامه و سپس سه تمرین کوتاه شروع کن',
      href: `/learn/${t.topicId}`,
    })
  }

  const headline =
    answers.length === 0
      ? 'هنوز داده‌ای نداریم. با آزمون تشخیصی شروع کن تا پیشنهادها واقعی شوند.'
      : weaknesses.length === 0
        ? 'همهٔ مباحث دیده‌شده بالای ۷۰٪ تسلط دارند. حالا سراغ سطح چالشی برو.'
        : `${withData.length} مبحث دیده شده؛ بیشترین فرصت بهبود در «${weaknesses[0].title}» است.`

  return { strengths, weaknesses, untouched, errorPatterns, recommended, headline }
}

/** انتخاب سؤال هوشمند: اولویت به مبحث ضعیف، سپس تنوع مهارت و دشواری متناسب */
export function pickAdaptiveQuestions(opts: {
  answers: AnswerRecord[]
  count: number
  topicIds?: string[]
  difficulty?: 1 | 2 | 3 | 4 | 'auto'
  skills?: string[]
}): Question[] {
  const { answers, count, topicIds, difficulty = 'auto', skills } = opts
  const mastery = new Map(topicMastery(answers).map((m) => [m.topicId, m.mastery]))
  const seen = new Set(answers.map((a) => a.questionId))
  const recentCorrect = new Set(answers.slice(-8).filter((a) => a.correct).map((a) => a.questionId))

  let pool = questions.filter((q) => (topicIds && topicIds.length ? topicIds.includes(q.topicId) : true))
  if (skills && skills.length) pool = pool.filter((q) => skills.includes(q.skill))
  if (pool.length === 0) pool = questions

  const score = (q: Question) => {
    const m = mastery.get(q.topicId) ?? 0
    const weakBoost = (100 - m) / 25
    const unseen = seen.has(q.id) ? -1.2 : 1.4
    const repeatPenalty = recentCorrect.has(q.id) ? -2.5 : 0
    let diffFit = 0
    if (difficulty === 'auto') {
      const targetM = m === 0 ? 1.5 : m < 50 ? 1.8 : m < 80 ? 2.6 : 3.4
      diffFit = -Math.abs(q.difficulty - targetM) * 1.1
    } else {
      diffFit = -Math.abs(q.difficulty - difficulty)
    }
    return weakBoost + unseen + repeatPenalty + diffFit + Math.random() * 0.6
  }

  const sorted = [...pool].sort((a, b) => score(b) - score(a))
  const out: Question[] = []
  const usedSkills = new Set<string>()
  for (const q of sorted) {
    if (out.length >= count) break
    if (usedSkills.has(q.skill) && out.length < count - 1 && sorted.length > count) continue
    out.push(q)
    usedSkills.add(q.skill)
  }
  let i = 0
  while (out.length < count && i < sorted.length) {
    if (!out.includes(sorted[i])) out.push(sorted[i])
    i++
  }
  return out
}

/** خطاهای یک آزمون را از روی گزینه‌های اشتباه تشخیص می‌دهد. */
export function detectError(q: Question, given: number | string): { correct: boolean; errorLabel?: string } {
  if (q.type === 'چهارگزینه‌ای') {
    const idx = Number(given)
    if (idx === q.correct) return { correct: true }
    const mc = q.misconceptions?.find((m) => Number(m.answer) === idx)
    return { correct: false, errorLabel: mc?.label ?? 'انتخاب گزینهٔ نادرست' }
  }
  const norm = (s: string) =>
    s
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[،,\s]/g, '')
      .replace(/٫/g, '.')
      .toLowerCase()
  const ok = norm(String(given)) === norm(String(q.correct))
  return { correct: ok, errorLabel: ok ? undefined : q.misconceptions?.[0]?.label ?? 'پاسخ عددی نادرست' }
}

export function chapterMastery(answers: AnswerRecord[]) {
  return chapters.map((c) => {
    const rel = answers.filter((a) => c.topics.some((t) => t.id === a.topicId))
    const correct = rel.filter((a) => a.correct).length
    return {
      chapterId: c.id,
      title: c.title,
      color: c.color,
      attempts: rel.length,
      correct,
      accuracy: rel.length ? (correct / rel.length) * 100 : 0,
    }
  })
}

/** روند پیشرفت روزانه بر اساس پاسخ‌ها */
export function progressTrend(answers: AnswerRecord[], days = 14) {
  const now = new Date()
  const out: { day: string; label: string; attempts: number; accuracy: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    const rel = answers.filter((a) => new Date(a.at).toISOString().slice(0, 10) === key)
    const correct = rel.filter((a) => a.correct).length
    out.push({
      day: key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      attempts: rel.length,
      accuracy: rel.length ? (correct / rel.length) * 100 : 0,
    })
  }
  return out
}

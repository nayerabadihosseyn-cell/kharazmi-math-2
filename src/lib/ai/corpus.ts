/**
 * پیکرهٔ سندی دستیار — همه از داده‌های واقعی خود سایت.
 *
 * هیچ متن دست‌نویس تزئینی این‌جا نیست: هر سند یا درس‌نامه، یا سؤال
 * بانک، یا برچسب خطای واقعی، یا ماژول رجیستری، یا محاسبه‌گر است.
 * اگر محتوای سایت عوض شود، پاسخ‌های دستیار هم همان‌قدر عوض می‌شوند.
 */

import { allTopics } from '../../data/curriculum'
import { questions } from '../../data/questions'
import { ERROR_TAGS, TOPIC_LABEL } from '../../data/types'
import type { Block, Topic } from '../../data/types'
import { MODULES } from '../../data/modules'
import { TABS } from '../../pages/Calculators'
import type { Doc } from './bm25'

/** حذف نشانهٔ فرمول؛ محتوای داخل آن می‌ماند. */
function stripDollars(s: string): string {
  return s.replace(/\$/g, ' ')
}

function blockText(b: Block): string {
  switch (b.kind) {
    case 'p':
      return stripDollars(b.text)
    case 'formula':
      return `${stripDollars(b.tex)} ${b.caption ? stripDollars(b.caption) : ''}`
    case 'list':
      return b.items.map(stripDollars).join(' ')
    case 'note':
      return `${b.title} ${stripDollars(b.text)}`
    case 'figure':
      return b.figure.alt ?? ''
  }
}

/** تکه‌های جداگانهٔ یک درس‌نامه: هر بخش، هر مثال حل‌شده و هر خطا. */
function topicParts(t: Topic): string[] {
  const parts: string[] = []
  for (const sec of t.sections) {
    const body = sec.blocks.map(blockText).filter(Boolean).join(' ')
    parts.push(`${sec.heading} ${body}`.trim())
  }
  for (const ex of t.examples) {
    const steps = ex.steps.map((s) => `${s.text} ${s.why ?? ''}`).join(' ')
    parts.push(`${ex.title} ${stripDollars(ex.problem)} ${steps} ${stripDollars(ex.answer)}`.trim())
  }
  for (const m of t.mistakes) {
    parts.push(`خطای رایج: ${stripDollars(m.wrong)} درست: ${stripDollars(m.right)} چرا: ${stripDollars(m.why)}`.trim())
  }
  return parts.filter(Boolean)
}

/** کلیدواژه‌های هر محاسبه‌گر، برای پاسخ به پرسش‌های حسابی. */
const CALC_KEYWORDS: Record<string, string> = {
  fraction: 'کسر ساده کردن مخرج جمع تفریق تقسیم کسرها',
  percent: 'درصد چند درصد از کل افزایش کاهش',
  linear: 'معادله خطی مجهول x ریشه حل کردن',
  radical: 'رادیکال جذر ساده کردن رادیکال',
  divisibility: 'بخش‌پذیری ضریب مضرب باقی‌مانده تقسیم پذیر',
}

function questionDoc(q: (typeof questions)[number]): Doc {
  const choices = q.choices.join(' ')
  const notes = q.wrongNotes.map((n) => n.note).join(' ')
  return {
    id: `q:${q.id}`,
    kind: 'question',
    title: stripDollars(q.prompt),
    text: `${stripDollars(q.prompt)} ${choices} ${stripDollars(q.solution)} ${stripDollars(notes)}`,
    to: '/bank',
    meta: `${TOPIC_LABEL[q.topic]} · ${q.difficulty}`,
    topic: q.topic,
    parts: [stripDollars(q.solution)],
  }
}

/** ساخت پیکره از داده‌های زندهٔ سایت. */
export function buildCorpus(): Doc[] {
  const docs: Doc[] = []

  for (const t of allTopics) {
    const parts = topicParts(t)
    docs.push({
      id: `lesson:${t.id}`,
      kind: 'lesson',
      title: t.title,
      text: [t.title, t.subtitle, ...t.goals.map(stripDollars), ...parts].join(' '),
      to: `/learn/${t.id}`,
      meta: TOPIC_LABEL[t.id as keyof typeof TOPIC_LABEL],
      parts,
      topic: t.id,
    })
  }

  for (const q of questions) docs.push(questionDoc(q))

  for (const [tag, spec] of Object.entries(ERROR_TAGS)) {
    docs.push({
      id: `err:${tag}`,
      kind: 'error',
      title: spec.label,
      text: `${spec.label} ${spec.hint} ${TOPIC_LABEL[spec.topic]}`,
      to: `/learn/${spec.topic}`,
      meta: TOPIC_LABEL[spec.topic],
      topic: spec.topic,
      parts: [spec.hint],
    })
  }

  for (const m of MODULES) {
    if (!m.to) continue
    docs.push({
      id: `mod:${m.slug}`,
      kind: 'module',
      title: m.title,
      text: `${m.title} ${m.summary} ${m.note ?? ''}`,
      to: m.to,
      meta: m.status,
    })
  }

  for (const t of TABS) {
    docs.push({
      id: `calc:${t.id}`,
      kind: 'calc',
      title: `محاسبه‌گر ${t.label}`,
      text: `محاسبه‌گر مرحله‌دار ${t.label} ${CALC_KEYWORDS[t.id] ?? ''}`,
      to: '/calculators',
      meta: t.label,
    })
  }

  return docs
}

export type CorpusStats = {
  total: number
  lessons: number
  questions: number
  errors: number
  modules: number
  calcs: number
}

/** شمارش اسناد، برای گزارش صادقانه به کاربر. */
export function statsOf(docs: Doc[]): CorpusStats {
  const c = (k: Doc['kind']) => docs.filter((d) => d.kind === k).length
  return {
    total: docs.length,
    lessons: c('lesson'),
    questions: c('question'),
    errors: c('error'),
    modules: c('module'),
    calcs: c('calc'),
  }
}

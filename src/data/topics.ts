/**
 * ─────────────────── فهرست واحد مبحث‌ها ───────────────────
 * مبحث‌ها از درس‌نامه می‌آیند، ولی ممکن است مبحثی سؤال داشته باشد
 * و هنوز درس‌نامه نداشته باشد (مثل «کاربردی»). این ماژول تنها
 * جایی است که آن دو منبع با هم جمع می‌شوند، تا هیچ صفحه‌ای
 * فهرست دستیِ خودش را نگه ندارد.
 * ───────────────────────────────────────────────────────────
 */

import { allTopics } from './curriculum'
import { questions } from './questions'
import { TOPIC_LABEL } from './types'
import type { TopicId } from './types'

/** مبحث‌هایی که درس‌نامه دارند، به ترتیب کتاب. */
export const curriculumTopicIds: TopicId[] = allTopics.map((t) => t.id as TopicId)

/** مبحث‌هایی که سؤال دارند (شامل مبحث‌های بی‌درس‌نامه). */
export const questionTopicIds: TopicId[] = (() => {
  const seen = new Set<TopicId>()
  const out: TopicId[] = []
  for (const id of curriculumTopicIds) {
    if (questions.some((q) => q.topic === id)) {
      seen.add(id)
      out.push(id)
    }
  }
  for (const q of questions) {
    if (!seen.has(q.topic)) {
      seen.add(q.topic)
      out.push(q.topic)
    }
  }
  return out
})()

/** گزینه‌های آمادهٔ انتخاب مبحث برای دفترچه و آزمون. */
export const topicOptions: { value: TopicId; label: string }[] = curriculumTopicIds.map((id) => ({
  value: id,
  label: TOPIC_LABEL[id],
}))

/**
 * مبحث درس‌نامه‌ای که برای مرور یک موضوع مناسب است.
 * «کاربردی» درس‌نامهٔ جدا ندارد؛ سؤال‌هایش ترکیبی از هر دو فصل‌اند،
 * و مقاله اصلی‌شان اصل شمول و عدم شمول است. تا وقتی درس‌نامهٔ
 * «کاربردی» نوشته نشده، لینک نباید بی‌صدا به مبحث بی‌ربط ببرد.
 */
export function lessonFor(topic: TopicId): TopicId | null {
  if (curriculumTopicIds.includes(topic)) return topic
  if (topic === 'applied') return 'inclusion-exclusion'
  return null
}

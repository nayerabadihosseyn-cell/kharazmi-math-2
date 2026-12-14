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

/* ─────────────────────── لینک درس‌نامه برای یک مبحث ─────────────────────── */

/**
 * آدرس صفحه‌ای که کاربر برای «مرور» یک مبحث باید باز کند.
 * تنها جایی که یک مبحث به درس‌نامه ترجمه می‌شود همین است؛ هیچ صفحه‌ای
 * نباید خودش نگاشت دستی مثل `topic === 'applied' ? 'sets-ops' : topic` داشته باشد.
 * `null` یعنی این مبحث درس‌نامه ندارد و لینک نباید نشان داده شود.
 */
export function lessonHref(topic: TopicId): string | null {
  const id = lessonFor(topic)
  return id ? `/learn/${id}` : null
}

/**
 * آیا این مبحث درس‌نامهٔ مستقل دارد؟ برای متن لینک هم لازم است:
 * «مرور مبحث کاربردی» باید بگوید در کدام درس‌نامه مرور می‌شود.
 */
export function hasOwnLesson(topic: TopicId): boolean {
  return curriculumTopicIds.includes(topic)
}

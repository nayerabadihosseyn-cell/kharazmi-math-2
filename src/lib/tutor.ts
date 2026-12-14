import { allTopics, findTopic } from '../data/curriculum'

/**
 * چت‌یار قاعده‌محور.
 * هیچ پاسخ ساختگی به‌عنوان «خروجی هوش مصنوعی» ارائه نمی‌شود؛ این موتور با قاعده و
 * دانش محلی کار می‌کند و صادقانه همین را اعلام می‌کند.
 * روش: سؤال راهنما و توضیح مرحله‌ای، نه پاسخ نهایی فوری.
 */

export type TutorMessage = { id: string; role: 'user' | 'tutor'; text: string; kind?: 'hint' | 'step' | 'refuse' | 'info' }

const KEYWORD_MAP: { keywords: string[]; topicId: string }[] = [
  { keywords: ['مجموعه', 'اجتماع', 'اشتراک', 'متمم', 'زیرمجموعه'], topicId: 'ch1-t2' },
  { keywords: ['شمول', 'ون', 'همه گیر'], topicId: 'ch1-t3' },
  { keywords: ['گویا', 'گنگ', 'اعشار', 'متناوب', 'کسر'], topicId: 'ch2-t1' },
  { keywords: ['رادیکال', 'ریشه', '√'], topicId: 'ch2-t2' },
  { keywords: ['استدلال', 'برهان', 'فرض', 'حکم'], topicId: 'ch3-t1' },
  { keywords: ['هم نهشت', 'هم‌نهشت', 'تشابه', 'مثلث'], topicId: 'ch3-t2' },
  { keywords: ['توان', 'قاعده توان'], topicId: 'ch4-t1' },
  { keywords: ['اتحاد', 'مربع دو جمله', 'تفاضل مربع', 'تجزیه'], topicId: 'ch5-t1' },
  { keywords: ['شیب', 'خط', 'معادله خط', 'y='], topicId: 'ch6-t1' },
  { keywords: ['دستگاه', 'دو معادله', 'حذف'], topicId: 'ch7-t1' },
  { keywords: ['حجم', 'مساحت', 'استوانه', 'مخروط', 'هرم'], topicId: 'ch8-t1' },
]

export function findTopicByText(text: string): string | null {
  const t = text.toLowerCase()
  for (const k of KEYWORD_MAP) if (k.keywords.some((w) => t.includes(w.toLowerCase()))) return k.topicId
  return null
}

/** آیا کاربر «جواب نهایی» خواسته یا «راهنما»؟ */
function wantsFinalAnswer(text: string): boolean {
  return /(جواب|پاسخ نهایی|حل کن|حلش کن|بگو چند|final|answer)/i.test(text)
}

export function tutorReply(text: string, opts: { allowFinal?: boolean } = {}): TutorMessage {
  const trimmed = text.trim()
  const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

  if (!trimmed) {
    return { id, role: 'tutor', text: 'سؤالت را بنویس تا با هم مرحله‌به‌مرحله پیش برویم.', kind: 'info' }
  }

  // محدودیت‌های شفاف
  const examContext = /(امتحان|آزمون|تکلیف|نمره)/i.test(trimmed)
  const asksForKey = /(جواب|پاسخ|حل|بده|بنویس)/i.test(trimmed)
  const cheating = /تقلب|جواب بقیه|پاسخنامه/i.test(trimmed) || (examContext && asksForKey && /(نهایی|رسمی|بقیه|همه|کامل)/i.test(trimmed))
  if (cheating) {
    return {
      id,
      role: 'tutor',
      text: 'برای امتحان یا تکلیفِ نمره‌دار، پاسخ نهایی نمی‌دهم؛ اما می‌توانم روش و اولین قدم را با هم مرور کنیم تا خودت به جواب برسی. بگو از کجا گیر کرده‌ای.',
      kind: 'refuse',
    }
  }

  const topicId = findTopicByText(trimmed)
  const topic = topicId ? findTopic(topicId) : null

  if (!topic) {
    const suggestion = allTopics
      .slice(0, 4)
      .map((t) => `«${t.title}»`)
      .join('، ')
    return {
      id,
      role: 'tutor',
      text: `در دانش محلی من برای این عبارت مبحث دقیقی پیدا نشد. می‌توانی مبحث را صریح بگویی (مثلاً ${suggestion}) یا از «درس‌نامه»ها شروع کنی.\n\nیادآوری: این چت‌یار در حالت آزمایشی و قاعده‌محور کار می‌کند، نه با مدل زبانی متصل.`,
      kind: 'info',
    }
  }

  const goalLine = topic.goals[0] ?? topic.summary

  if (wantsFinalAnswer(trimmed) && !opts.allowFinal) {
    return {
      id,
      role: 'tutor',
      text: `به‌جای پاسخ نهایی، بیا با هم بررسی‌اش کنیم — این‌طور در آزمون هم می‌توانی خودت حل کنی.

مبحث: ${topic.title}
هدف: ${goalLine}

اولین قدم چیست؟ از خودت بپرس:
۱) آنچه داده شده چیست؟ (فرض‌ها را بنویس)
۲) آنچه می‌خواهیم کدام است؟ (حکم)
۳) کدام قاعده یا اتحاد به ذهنت می‌آید؟

اگر خواستی، هر قدم را بگو و من همان‌جا راهنمایی می‌کنم.`,
      kind: 'hint',
    }
  }

  const points = topic.lesson.map((l) => `• ${l.heading}: ${l.body.split('.')[0]}.`).join('\n')
  return {
    id,
    role: 'tutor',
    text: `مبحث مرتبط: ${topic.title}

${points}

راهنمای قدم‌به‌قدم:
۱) صورت مسئله را با نماد بنویس.
۲) قاعدهٔ مربوط را انتخاب کن (${topic.skills[0] ?? 'مهارت اصلی مبحث'}).
۳) محاسبه را انجام بده و نتیجه را با جای‌گذاری بررسی کن.

اگر یک نمونهٔ حل‌شده ببینی سریع‌تر جا می‌افتد: /learn/${topic.id}`,
    kind: 'step',
  }
}

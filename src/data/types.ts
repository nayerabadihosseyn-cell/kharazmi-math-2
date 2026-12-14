/** ─────────────────────────────────────────────────────────────
 *  مدل محتوای درس‌نامه.
 *  هر متن می‌تواند شامل فرمول درون‌خطی با نشانهٔ $…$ باشد؛
 *  بخش‌های بین دو $ با کامپوننت Formula (ارقام لاتین، LTR) رندر می‌شوند.
 *  ───────────────────────────────────────────────────────────── */

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'formula'; tex: string; caption?: string }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'note'; tone: 'info' | 'warn' | 'tip'; title: string; text: string }

export type WorkedExample = {
  /** عنوان کوتاه مثال */
  title: string
  /** صورت مسئله */
  problem: string
  /** گام‌های حل؛ why توضیح می‌دهد چرا این گام درست است */
  steps: { text: string; why?: string }[]
  /** پاسخ نهایی */
  answer: string
}

export type CommonMistake = {
  /** کاری که دانش‌آموز معمولاً اشتباه می‌نویسد */
  wrong: string
  /** شکل درست */
  right: string
  /** دلیل خطا */
  why: string
}

export type SelfCheckItem = {
  id: string
  question: string
  choices: string[]
  correct: number
  explain: string
}

export type LessonSection = {
  heading: string
  blocks: Block[]
}

export type Topic = {
  id: string
  number: number
  title: string
  subtitle: string
  minutes: number
  /** آنچه بعد از این مبحث باید بتوانی انجام دهی */
  goals: string[]
  sections: LessonSection[]
  examples: WorkedExample[]
  mistakes: CommonMistake[]
  checks: SelfCheckItem[]
}

export type Chapter = {
  id: string
  number: number
  title: string
  subtitle: string
  /** وضعیت صادقانهٔ فصل */
  status: 'ready' | 'in-progress' | 'planned'
  statusNote: string
  topics: Topic[]
}

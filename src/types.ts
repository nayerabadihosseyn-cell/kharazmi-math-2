export type ChapterId = string

export type Topic = {
  id: string
  title: string
  chapterId: ChapterId
  level: 'پایه' | 'متوسط' | 'پیشرفته'
  summary: string
  /** اهداف یادگیری — از سرفصل رسمی الهام گرفته، نه متن کتاب */
  goals: string[]
  /** درس‌نامه */
  lesson: { heading: string; body: string }[]
  /** نمونهٔ حل‌شده */
  worked: { problem: string; steps: string[]; answer: string }[]
  /** فعالیت آزمایشگاهی مرتبط (id لَب) */
  labId?: string
  /** مهارت‌های قابل سنجش برای تحلیل آزمون */
  skills: string[]
  /** مدت پیشنهادی مطالعه به دقیقه */
  minutes: number
}

export type Chapter = {
  id: ChapterId
  order: number
  title: string
  color: string
  icon: string
  description: string
  topics: Topic[]
}

export type QuestionType = 'چهارگزینه‌ای' | 'پاسخ کوتاه' | 'درست/غلط'
export type Difficulty = 1 | 2 | 3 | 4

export type Question = {
  id: string
  topicId: string
  skill: string
  type: QuestionType
  difficulty: Difficulty
  prompt: string
  choices?: string[]
  /** اندیس گزینهٔ درست، یا متن پاسخ کوتاه */
  correct: number | string
  /** پاسخ تشریحی */
  solution: string[]
  /** خطاهای رایج — برای تحلیل تشخیصی */
  misconceptions?: { answer: string; label: string; remedyTopicId?: string }[]
  source: string
  tags?: string[]
}

export type AnswerRecord = {
  questionId: string
  topicId: string
  skill: string
  correct: boolean
  /** برچسب خطا در صورت نادرستی */
  errorLabel?: string
  at: number
  context: 'تمرین' | 'آزمون' | 'تشخیصی' | 'آزمون سراسری'
}

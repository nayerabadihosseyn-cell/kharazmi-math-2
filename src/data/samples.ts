/** پایه‌های تحصیلی که سامانه پوشش می‌دهد (فعلاً فقط نهم نوشته شده). */
export type GradeBand = 'نهم'

/**
 * ─────────────────── دادهٔ نمونه — با برچسب صریح ───────────────────
 * هر جا قابلیتی به سرویس پشتیبان نیاز دارد، صفحه با دادهٔ نمونه کار می‌کند
 * تا مسیر کاربر و رابط کاربری واقعی آزمایش شود. این داده‌ها ساختگی‌اند،
 * هیچ شخص واقعی نیستند و در همهٔ صفحه‌ها با نشان «دادهٔ نمونه» علامت
 * می‌خورند. هیچ‌جا نباید به‌عنوان دادهٔ واقعی یا فهرست کاربران واقعی
 * نمایش داده شوند.
 * ─────────────────────────────────────────────────────────────────────
 */

export const SAMPLE_NOTICE = 'دادهٔ نمونه — برای نمایش ساختار؛ هیچ شخص یا آمار واقعی نیست.'

/** ردیف‌های رتبه‌بندی نمونه؛ نام‌ها مستعار و ساختگی‌اند. */
export const SAMPLE_RANKS: { alias: string; grade: GradeBand; mastery: number; streak: number; school: string }[] = [
  { alias: 'ستارهٔ کوشا', grade: 'نهم', mastery: 86, streak: 12, school: 'مدرسهٔ نمونهٔ الف' },
  { alias: 'دقت‌کننده', grade: 'نهم', mastery: 81, streak: 9, school: 'مدرسهٔ نمونهٔ ب' },
  { alias: 'هندسه‌باز', grade: 'نهم', mastery: 78, streak: 15, school: 'مدرسهٔ نمونهٔ الف' },
  { alias: 'عددخوان', grade: 'نهم', mastery: 74, streak: 4, school: 'مدرسهٔ نمونهٔ ج' },
  { alias: 'کاشف', grade: 'نهم', mastery: 69, streak: 7, school: 'مدرسهٔ نمونهٔ ب' },
  { alias: 'تمرین‌کار', grade: 'نهم', mastery: 63, streak: 3, school: 'مدرسهٔ نمونهٔ ج' },
  { alias: 'صبح‌خوان', grade: 'نهم', mastery: 58, streak: 21, school: 'مدرسهٔ نمونهٔ الف' },
  { alias: 'قدم‌به‌قدم', grade: 'نهم', mastery: 51, streak: 2, school: 'مدرسهٔ نمونهٔ ب' },
]

/** کلاس‌های نمونه برای پنل مدرسه. */
export const SAMPLE_CLASSES: {
  name: string
  grade: GradeBand
  students: number
  avgMastery: number
  lastActivity: string
}[] = [
  { name: 'نهم ۱', grade: 'نهم', students: 28, avgMastery: 67, lastActivity: '۳ ساعت پیش' },
  { name: 'نهم ۲', grade: 'نهم', students: 26, avgMastery: 59, lastActivity: 'دیروز' },
  { name: 'نهم ۳', grade: 'نهم', students: 30, avgMastery: 72, lastActivity: '۵ ساعت پیش' },
]

/** گزارش‌های نمونهٔ صف بررسی محتوا. */
export const SAMPLE_REPORTS: {
  id: string
  kind: string
  target: string
  reason: string
  status: 'باز' | 'بررسی‌شده'
}[] = [
  {
    id: 'rep-1',
    kind: 'محتوای دانش‌آموزی',
    target: 'مقالهٔ «رادیکال در معماری»',
    reason: 'منبع ذکر نشده',
    status: 'باز',
  },
  { id: 'rep-2', kind: 'ویدئو', target: 'ویدئوی هم‌نهشتی', reason: 'کیفیت پایین صدا', status: 'بررسی‌شده' },
  { id: 'rep-3', kind: 'گزارش کاربر', target: 'پیام تیم', reason: 'لحن نامناسب', status: 'باز' },
]

/** ردیف‌های نمونهٔ حساب‌های مدیریتی — عمداً بدون هیچ رمز یا کلید. */
export const SAMPLE_USERS: { alias: string; role: string; status: 'فعال' | 'محدود'; lastSeen: string }[] = [
  { alias: 'دانش‌آموز ۰۱', role: 'دانش‌آموز', status: 'فعال', lastSeen: '۱۰ دقیقه پیش' },
  { alias: 'دانش‌آموز ۰۲', role: 'دانش‌آموز', status: 'محدود', lastSeen: '۳ روز پیش' },
  { alias: 'معلم ۰۱', role: 'معلم', status: 'فعال', lastSeen: '۲ ساعت پیش' },
  { alias: 'مدرسه ۰۱', role: 'مسئول مدرسه', status: 'فعال', lastSeen: 'دیروز' },
  { alias: 'ناظر ۰۱', role: 'ناظر محتوا', status: 'فعال', lastSeen: 'امروز' },
]

/** چالش‌های مشترک بین‌المللی: قالب آماده، بدون ادعای همکار واقعی. */
export const SAMPLE_CHALLENGES: {
  id: string
  title: string
  partner: string
  status: 'آمادهٔ اجرای آزمایشی' | 'بدون شریک'
  lang: string
  note: string
}[] = [
  {
    id: 'intl-1',
    title: 'هم‌نهشتی در معماری محلی',
    partner: '—',
    status: 'بدون شریک',
    lang: 'فارسی / انگلیسی',
    note: 'قالب چالش آماده است؛ هیچ مدرسهٔ خارجی همکاری نکرده و هیچ ادعایی درباره‌اش نمی‌شود.',
  },
  {
    id: 'intl-2',
    title: 'الگوهای عددی در هنر',
    partner: '—',
    status: 'آمادهٔ اجرای آزمایشی',
    lang: 'فارسی / انگلیسی',
    note: 'برای اجرا باید یک معلم دیگر در کشور دوم داشته باشیم؛ تا آن روز فقط پیش‌نویس است.',
  },
]

/** آزمون‌های مرجع نمونه. */
export const SAMPLE_REFERENCE_EXAMS: {
  id: string
  title: string
  year: string
  source: string
  license: string
  topics: string
}[] = [
  {
    id: 'ref-1',
    title: 'آزمون نوبت اول ریاضی نهم — نمونه',
    year: '۱۴۰۴',
    source: 'بانک داخلی (پیش‌نویس)',
    license: 'نیازمند تأیید مالک محتوا',
    topics: 'فصل ۱ تا ۳',
  },
  {
    id: 'ref-2',
    title: 'آزمون تمرینی هم‌نهشتی — نمونه',
    year: '۱۴۰۴',
    source: 'ساختهٔ همین پروژه',
    license: 'آزاد برای استفادهٔ آموزشی',
    topics: 'فصل ۳',
  },
]

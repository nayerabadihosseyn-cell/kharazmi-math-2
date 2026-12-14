/** ─────────────────────────────────────────────────────────────
 *  مدل محتوای درس‌نامه.
 *  هر متن می‌تواند شامل فرمول درون‌خطی با نشانهٔ $…$ باشد؛
 *  بخش‌های بین دو $ با کامپوننت Formula (ارقام لاتین، LTR) رندر می‌شوند.
 *  ───────────────────────────────────────────────────────────── */

/**
 * سطح دشواری محتوا. هر بخش درس‌نامه و هر پرسش خودآزمایی یک سطح دارد،
 * تا دانش‌آموز بداند از کجا شروع کند و کجا «فراتر از کتاب» است.
 *   basic    — پایه: همان چیزی که در امتحان می‌آید
 *   mid      — متوسط: تمرین همان مفهوم با یک قدم بیشتر
 *   advanced — پیشرفته: ترکیب دو مهارت یا نکته‌ای که در کتاب با «*» می‌آمد
 */
export type Level = 'basic' | 'mid' | 'advanced'

export const LEVEL_LABEL: Record<Level, string> = {
  basic: 'پایه',
  mid: 'متوسط',
  advanced: 'پیشرفته',
}

export const LEVEL_HINT: Record<Level, string> = {
  basic: 'همان چیزی که در امتحان می‌آید؛ اگر وقت کم داری از اینجا شروع کن.',
  mid: 'همان مفهوم با یک قدم بیشتر؛ اگر پایه را گرفتی، اینجا برو.',
  advanced: 'ترکیب دو مهارت یا نکتهٔ فراتر از تمرین‌های معمول کلاس.',
}

export const LEVELS: Level[] = ['basic', 'mid', 'advanced']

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
  /** سطح پرسش؛ پیش‌فرض «پایه» */
  level?: Level
}

export type LessonSection = {
  heading: string
  blocks: Block[]
  /** سطح بخش؛ اگر ننوشته شود «پایه» است. */
  level?: Level
}

export type Topic = {
  id: string
  number: number
  title: string
  subtitle: string
  minutes: number
  /** آنچه بعد از این مبحث باید بتوانی انجام دهی */
  goals: string[]
  /** فهرست بلوک‌هایی که سطح ندارند پیش‌فرض «پایه» می‌گیرند. */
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

/*
 * ───────────────────── بانک سؤال و تحلیل خطا ─────────────────────
 * هر گزینهٔ نادرست باید به یک خطای مشخص وصل باشد. برچسب
 * «حدس بدون مبنا» فقط برای وقتی است که واقعاً خطای مشخصی وجود
 * ندارد — و بازبینی خودکار (`scripts/audit.mjs`) نمی‌گذارد
 * تعدادش از سهم کوچکی بیشتر شود.
 * ──────────────────────────────────────────────────────────────────
 */

/**
 * شناسهٔ مبحث‌ها. ترتیب اهمیت ندارد — فهرست نمایشی در
 * `curriculum.ts` از همان ترتیب فصل‌ها و مبحث‌ها ساخته می‌شود،
 * تا با نوشتن مبحث تازه هیچ صفحه‌ای از قلم نیفتد.
 */
export type TopicId =
  | 'sets-intro'
  | 'sets-ops'
  | 'inclusion-exclusion'
  | 'applied'
  | 'real-irrational'
  | 'real-radicals'
  | 'real-absolute'

/**
 * خطاهای شناخته‌شده — دقیقاً همان خطاهایی که در درس‌نامهٔ هر مبحث
 * زیر عنوان «خطاهای رایج» آمده‌اند.
 */
export type ErrorTag =
  | 'confuse-empty-with-zero'
  | 'member-vs-subset'
  | 'duplicate-in-union'
  | 'subtraction-order'
  | 'no-subtraction-in-inclusion'
  | 'count-from-wrong-total'
  | 'universe-not-specified'
  | 'list-vs-condition'
  | 'swapped-intersection-union'
  | 'rational-not-repeating'
  | 'radical-add-wrong'
  | 'root-of-sum'
  | 'absolute-ignore-negative'
  | 'rationalize-numerator-only'
  | 'radical-simplify-wrong'
  | 'decimal-place-value'
  | 'double-counted-intersection'
  | 'notation-not-wrong'
  | 'no-error-just-guess'

export const ERROR_TAGS: Record<ErrorTag, { label: string; hint: string; topic: TopicId }> = {
  'confuse-empty-with-zero': {
    label: 'اشتباه «تهی» با «صفر»',
    hint: 'مجموعهٔ {0} یک عضو دارد؛ تهی هیچ عضو ندارد.',
    topic: 'sets-intro',
  },
  'member-vs-subset': {
    label: 'اشتباه عضویت با زیرمجموعه',
    hint: '3 ∈ A بین عضو و مجموعه است؛ {3} ⊆ A بین دو مجموعه.',
    topic: 'sets-ops',
  },
  'duplicate-in-union': {
    label: 'تکرار عضو در اجتماع',
    hint: 'در یک مجموعه هر عضو یک بار نوشته می‌شود.',
    topic: 'sets-ops',
  },
  'subtraction-order': {
    label: 'جابه‌جا کردن دو طرف تفاضل',
    hint: 'A − B با B − A یکی نیست.',
    topic: 'sets-ops',
  },
  'no-subtraction-in-inclusion': {
    label: 'جا انداختن تفریق اشتراک',
    hint: '|A ∪ B| = |A| + |B| − |A ∩ B|؛ اشتراک را کم کن.',
    topic: 'inclusion-exclusion',
  },
  'count-from-wrong-total': {
    label: 'کم‌کردن از تعداد اشتباه',
    hint: 'کسانی که هیچ‌کدام را ندارند از «کل جمعیت» کم می‌شوند، نه از یک گروه.',
    topic: 'inclusion-exclusion',
  },
  'universe-not-specified': {
    label: 'مشخص نکردن مجموعهٔ مرجع',
    hint: 'بدون گفتن «x از کدام مجموعه است»، مجموعه تعریف‌نشده می‌ماند.',
    topic: 'sets-intro',
  },
  'list-vs-condition': {
    label: 'اشتباه روش فهرست و روش شرط',
    hint: 'روش فهرست اعضا را می‌نویسد؛ روش شرط قاعده را.',
    topic: 'sets-intro',
  },
  'swapped-intersection-union': {
    label: 'جابه‌جا گرفتن اجتماع و اشتراک',
    hint: 'اشتراک فقط اعضای مشترک است؛ اجتماع همهٔ اعضای دو مجموعه.',
    topic: 'sets-ops',
  },
  'double-counted-intersection': {
    label: 'دوبار شمردن اعضای مشترک',
    hint: 'اعضای مشترک یک بار در هر مجموعه آمده‌اند؛ برای همین یک بار کم می‌شوند.',
    topic: 'inclusion-exclusion',
  },
  'notation-not-wrong': {
    label: 'ندیدن تفاوت {∅} با ∅',
    hint: '{∅} یک عضو دارد و آن عضو تهی است؛ ∅ هیچ عضو ندارد.',
    topic: 'sets-intro',
  },
  'rational-not-repeating': {
    label: 'اشتباه در گنگ و گویا',
    hint: 'کسرِ دو عدد صحیح همیشه یا ختم‌شونده است یا متناوب؛ اگر اعشار نه ختم شود نه تکرار شود، گنگ است.',
    topic: 'real-irrational',
  },
  'radical-add-wrong': {
    label: 'جمع کردن زیر رادیکال',
    hint: '√a + √b با √(a+b) برابر نیست؛ رادیکال‌ها فقط وقتی جمع می‌شوند که زیرشان یکی باشد.',
    topic: 'real-radicals',
  },
  'root-of-sum': {
    label: 'پخش کردن رادیکال روی جمع',
    hint: '√(a + b) = √a + √b نادرست است. این قاعده فقط برای ضرب و تقسیم درست است.',
    topic: 'real-radicals',
  },
  'absolute-ignore-negative': {
    label: 'انداختن قدر مطلق بدون شرط',
    hint: '|x| خروجی منفی ندارد؛ در معادله‌هایی مثل |x| = ۵ دو جواب هست، نه یکی.',
    topic: 'real-absolute',
  },
  'rationalize-numerator-only': {
    label: 'ضرب فقط در صورت',
    hint: 'برای گویاسازی باید صورت و مخرج هر دو در رادیکال ضرب شوند، وگرنه مقدار کسر عوض می‌شود.',
    topic: 'real-radicals',
  },
  'radical-simplify-wrong': {
    label: 'ساده‌سازی نادرست رادیکال',
    hint: 'عدد بیرون رادیکال، ریشهٔ مربع کامل است نه خودِ مربع کامل: √50 = 5√2، نه 25√2.',
    topic: 'real-radicals',
  },
  'decimal-place-value': {
    label: 'اشتباه در تبدیل اعشار به کسر',
    hint: '۱٫۲۵ یعنی ۱۲۵ صدم؛ هم ارزش مکانی رقم‌ها را بخوان و هم کسر را ساده کن.',
    topic: 'real-irrational',
  },
  /**
   * تنها برچسبی که خطای مشخصی را نشان نمی‌دهد. عمداً نگه داشته شده تا
   * اگر روزی گزینه‌ای واقعاً به هیچ خطایی وصل نبود، مجبور نباشیم خطای
   * ساختگی بسازیم — ولی شمارشش باید صفر بماند (بازبینی `scripts/audit.mjs`).
   */
  'no-error-just-guess': {
    label: 'حدس بدون مبنا',
    hint: 'این پاسخ به یک خطای مشخص وصل نیست؛ یعنی مبحث را باید دوباره بخوانی.',
    topic: 'applied',
  },
}

export type Question = {
  id: string
  topic: TopicId
  /** متن صورت سؤال؛ بخش‌های بین $…$ فرمول‌اند */
  prompt: string
  choices: string[]
  correct: number
  solution: string
  /** برای هر گزینهٔ نادرست: برچسب خطا و توضیح اختصاصی */
  wrongNotes: { tag: ErrorTag; note: string }[]
  difficulty: 'آسان' | 'متوسط' | 'سخت'
  /** سطح سؤال؛ اگر ننوشته شود «پایه» است. */
  level?: Level
}

export const TOPIC_LABEL: Record<TopicId, string> = {
  'sets-intro': 'معرفی مجموعه',
  'sets-ops': 'زیرمجموعه، اجتماع، اشتراک، تفاضل',
  'inclusion-exclusion': 'اصل شمول و عدم شمول',
  applied: 'کاربرد در مسئلهٔ کلامی',
  'real-irrational': 'عددهای گویا و گنگ',
  'real-radicals': 'محاسبه با رادیکال‌ها',
  'real-absolute': 'قدر مطلق و فاصله',
}

/**
 * ─────────────────── نقشهٔ سامانه: رجیستری همهٔ ماژول‌ها ───────────────────
 * این فایل تنها جایی است که «چه چیزی در سامانه هست، برای چه کسی، در چه
 * وضعیتی و کجاست» نوشته می‌شود. ناوبری، جست‌وجوی سراسری، صفحهٔ وضعیت و
 * راهنما همه از همین فهرست ساخته می‌شوند تا هیچ صفحه‌ای فهرست دستی و
 * کهنهٔ خودش را نگه ندارد.
 *
 * سه وضعیت، به‌ترتیب:
 *   live      — ساخته شده و همین حالا کار می‌کند (بدون سرور)
 *   local     — ساخته شده، ولی داده‌اش روی همین دستگاه است و بین دستگاه‌ها
 *               همگام نمی‌شود؛ یا داده‌اش «نمونه» است.
 *   needs     — جایگاهش آماده است ولی برای کار واقعی به سرویس پشتیبان
 *               (Supabase) یا همکار بیرونی نیاز دارد. هرگز «فعال» نشان
 *               داده نمی‌شود.
 *
 * قاعدهٔ ثابت: هیچ ماژولی از این فهرست حذف نمی‌شود؛ فقط وضعیتش عوض می‌شود.
 * ──────────────────────────────────────────────────────────────────────────
 */

import type { TopicId } from './types'

export type ModuleStatus = 'live' | 'local' | 'needs'

export const STATUS_LABEL: Record<ModuleStatus, { text: string; tone: 'ok' | 'info' | 'warn'; icon: string }> = {
  live: { text: 'فعال', tone: 'ok', icon: '✓' },
  local: { text: 'آزمایشی — روی همین دستگاه', tone: 'info', icon: '◐' },
  needs: { text: 'نیازمند اتصال پشتیبان', tone: 'warn', icon: '⚑' },
}

/** نقش‌های سامانه، همان‌طور که در سند آمده است. */
export type Role = 'visitor' | 'student' | 'teacher' | 'school' | 'parent' | 'moderator' | 'admin' | 'superadmin'

export const ROLE_LABEL: Record<Role, string> = {
  visitor: 'بازدیدکننده',
  student: 'دانش‌آموز',
  teacher: 'معلم',
  school: 'مسئول مدرسه',
  parent: 'والد',
  moderator: 'ناظر محتوا',
  admin: 'مدیر',
  superadmin: 'مدیر اصلی',
}

/** گروه‌بندی برای صفحهٔ نقشه و جست‌وجو. */
export type ModuleGroup =
  'learn' | 'practice' | 'tools' | 'content' | 'community' | 'school' | 'account' | 'admin' | 'support'

export const GROUP_LABEL: Record<ModuleGroup, string> = {
  learn: 'یادگیری و آزمایشگاه',
  practice: 'تمرین، آزمون و سنجش',
  tools: 'ابزارهای کاربردی',
  content: 'محتوا و منابع',
  community: 'جامعه و رقابت',
  school: 'مدرسه و خانواده',
  account: 'حساب و هویت',
  admin: 'مدیریت و نظارت',
  support: 'حمایت و رشد',
}

export type ModuleSpec = {
  /** شمارهٔ ایده در سند کاربر؛ ۴۱ عمداً «تعریف‌نشده» است. */
  idea: number
  slug: string
  title: string
  /** یک جملهٔ روشن: این ماژول چه کاری برای کاربر می‌کند */
  summary: string
  group: ModuleGroup
  status: ModuleStatus
  /** مسیر واقعی؛ اگر نباشد، ماژول جایگاه دارد ولی صفحه ندارد */
  to?: string
  /** نقش‌هایی که اجازهٔ دیدن دارند */
  roles: Role[]
  /** برای وضعیت‌های local و needs: چه چیزی کم است */
  note?: string
  /** مبحث‌های مرتبط، برای پیوند «مبحث ← ابزار» */
  topics?: TopicId[]
}

/**
 * ۴۵ ماژول، به ترتیب شمارهٔ سند. هیچ شماره‌ای جا نمی‌افتد؛
 * شمارهٔ ۴۱ با توضیح صریح «در سند تعریف نشده» ثبت شده تا سکوت نباشد.
 */
export const MODULES: ModuleSpec[] = [
  {
    idea: 1,
    slug: 'learn',
    title: 'آموزش، تمرین و تسلط‌سنجی ریاضی نهم',
    summary: 'درس‌نامهٔ سه‌سطحی هر مبحث، نمونهٔ حل‌شده، خطاهای رایج و خودآزمایی.',
    group: 'learn',
    status: 'live',
    to: '/learn',
    roles: ['visitor', 'student', 'teacher', 'parent'],
  },
  {
    idea: 2,
    slug: 'geometry-lab',
    title: 'استودیوی هندسه و محیط هندسی تعاملی',
    summary: 'بوم تمام‌صفحه با پنل جبر، نوار ابزار و شبکهٔ شطرنجی پویا؛ رسم با ماوس یا دستور، اشیای وابسته و شکل معتبر.',
    group: 'learn',
    status: 'live',
    to: '/lab/studio',
    roles: ['student', 'teacher', 'visitor'],
    topics: ['geo-congruence', 'geo-proof', 'geo-similarity', 'geo-problem-solving'],
    note: 'دستورها با مفسر قاعده‌محور اجرا می‌شوند (بدون eval). راهنمای هوش مصنوعی نیازمند اتصال سرور AI است.',
  },
  {
    idea: 3,
    slug: 'free-stack',
    title: 'پروژهٔ رایگان و متن‌باز',
    summary: 'سایت بدون سرور و بدون کلید محرمانه کار می‌کند؛ همهٔ وابستگی‌ها آزادند.',
    group: 'support',
    status: 'live',
    to: '/about',
    roles: ['visitor'],
    note: 'نسخهٔ پشتیبان اختیاری (Supabase) سهمیهٔ رایگان محدود دارد؛ هزینهٔ صفر تضمین‌شده نیست.',
  },
  {
    idea: 4,
    slug: 'virtual-lab',
    title: 'آزمایشگاه مجازی ریاضی',
    summary: 'فعالیت‌های تعاملی با تغییر پارامتر و مشاهدهٔ اثر آن روی مجموعه، رادیکال و هندسه.',
    group: 'learn',
    status: 'live',
    to: '/lab',
    roles: ['student', 'teacher', 'visitor'],
    topics: ['sets-ops', 'real-radicals', 'geo-congruence'],
  },
  {
    idea: 5,
    slug: 'ai-tutor',
    title: 'چت‌یار و دستیار هوشمند ریاضی',
    summary:
      'یار راهنما با سرنخ قدم‌به‌قدم، و دستیار هوشمند با بازیابی BM25 و طبقه‌بند نیت Naive Bayes روی کل محتوای سایت — و در صورت تمایل، اتصال اختیاری به مدل زبانی با کلید خودت.',
    group: 'learn',
    status: 'live',
    to: '/assistant',
    roles: ['student', 'teacher', 'visitor'],
    note: 'بدون کلید، پاسخ از هستهٔ آفلاین همان دستگاه می‌آید؛ با کلید خودت، درخواست مستقیم از مرورگر به شرکت مدل می‌رود و کلید فقط روی دستگاه کاربر ذخیره است — نه در سرور سایت.',
  },
  {
    idea: 6,
    slug: 'exam-builder',
    title: 'سؤال‌ساز و آزمون‌ساز هوشمند',
    summary: 'انتخاب مبحث، سطح و تعداد، با پاسخ تشریحی و برچسب خطا برای هر گزینه.',
    group: 'practice',
    status: 'live',
    to: '/exam',
    roles: ['student', 'teacher'],
  },
  {
    idea: 7,
    slug: 'levels',
    title: 'آموزش سه‌سطحی تا سطح سمپاد',
    summary: 'هر مبحث از پایه تا پیشرفته، با بخش‌های فراتر از کتاب و تمرین تیزهوشان.',
    group: 'learn',
    status: 'live',
    to: '/learn',
    roles: ['student', 'teacher'],
  },
  {
    idea: 8,
    slug: 'videos',
    title: 'ویدئوهای آموزشی معلمان (آپارات)',
    summary: 'فهرست ویدئو با نام سازنده و منبع؛ پخش از صفحهٔ رسمی سازنده.',
    group: 'content',
    status: 'local',
    to: '/videos',
    roles: ['student', 'teacher', 'visitor'],
    note: 'دادهٔ فهرست نمونه است. هر ردیف باید پیش از انتشار با اجازهٔ سازنده و پیوند واقعی تأیید شود.',
  },
  {
    idea: 9,
    slug: 'factoids',
    title: '«آیا می‌دانید؟»',
    summary: 'دانستنی‌های کوتاه و معتبر دربارهٔ ریاضی، با منبع و بازبینی.',
    group: 'content',
    status: 'live',
    to: '/magazine',
    roles: ['visitor', 'student', 'teacher'],
  },
  {
    idea: 10,
    slug: 'progress',
    title: 'پنل پیشرفت دانش‌آموز',
    summary: 'تسلط هر مبحث، پرتکرارترین خطا و پیشنهاد قدم بعدی.',
    group: 'practice',
    status: 'live',
    to: '/progress',
    roles: ['student', 'parent', 'teacher'],
  },
  {
    idea: 11,
    slug: 'school-panel',
    title: 'پنل مدرسه',
    summary: 'پیگیری وضعیت کلاس‌ها، دانش‌آموزان مجاز و ارسال اطلاعیه.',
    group: 'school',
    status: 'needs',
    to: '/school',
    roles: ['school', 'admin'],
    note: 'نمایش با دادهٔ نمونه؛ برای دادهٔ واقعی به ورود امن و سیاست دسترسی نیاز دارد.',
  },
  {
    idea: 12,
    slug: 'leaderboard',
    title: 'رتبه‌بندی مدرسه، منطقه و کشور',
    summary: 'امتیاز بر پایهٔ تسلط و پیشرفت، نه فقط سرعت؛ با توضیح فرمول.',
    group: 'community',
    status: 'needs',
    to: '/community',
    roles: ['student', 'school', 'visitor'],
    note: 'رتبه‌بندی واقعی نیازمند دادهٔ کارآمد سرور است؛ الان فقط شبیه‌سازی با دادهٔ نمونه است.',
  },
  {
    idea: 13,
    slug: 'biweekly-olympiad',
    title: 'آزمون سراسری دوهفته‌یک‌بار',
    summary: 'زمان‌بندی، مبحث مشخص و بازخورد پس از آزمون.',
    group: 'practice',
    status: 'needs',
    to: '/community',
    roles: ['student', 'teacher', 'admin'],
    note: 'زمان‌بندی سراسری به سرور زمان‌بند نیاز دارد؛ در نسخهٔ فعلی فقط زمان آزمون محلی است.',
  },
  {
    idea: 14,
    slug: 'error-analysis',
    title: 'تحلیل خطا و پیشنهاد آموزش مرتبط',
    summary: 'از پاسخ‌های آزمون، برچسب خطا و مبحث ضعیف را می‌سازد و قدم بعد را پیشنهاد می‌دهد.',
    group: 'practice',
    status: 'live',
    to: '/progress',
    roles: ['student', 'teacher', 'parent'],
  },
  {
    idea: 15,
    slug: 'question-bank',
    title: 'بانک سؤال دسته‌بندی‌شده',
    summary: 'سؤال‌ها بر اساس فصل، مبحث، سطح، دشواری و برچسب خطا.',
    group: 'practice',
    status: 'live',
    to: '/bank',
    roles: ['student', 'teacher'],
  },
  {
    idea: 16,
    slug: 'articles',
    title: 'مرکز مقاله',
    summary: 'مقاله‌های دانش‌آموزی و معلمی با وضعیت بررسی و منبع.',
    group: 'content',
    status: 'local',
    to: '/submit',
    roles: ['student', 'teacher', 'moderator'],
    note: 'ارسال روی همین دستگاه ذخیره می‌شود؛ مسیر بررسی انسانی هست، ولی صف مشترک نیازمند پشتیبان است.',
  },
  {
    idea: 17,
    slug: 'league',
    title: 'لیگ مرحله‌ای دانش‌آموزان',
    summary: 'پیشرفت در لیگ با امتیاز تسلط و پیوستگی، با توضیح دقیق قاعده.',
    group: 'community',
    status: 'local',
    to: '/games',
    roles: ['student', 'visitor'],
    note: 'لیگ فعلی محلی است؛ رتبه‌بندی بین دانش‌آموزان نیازمند سرور است.',
  },
  {
    idea: 18,
    slug: 'international',
    title: 'چالش مشترک با دانش‌آموزان کشورهای دیگر',
    summary: 'چالش‌های ریاضی مشترک با راهنمای چندزبانه.',
    group: 'community',
    status: 'needs',
    to: '/community',
    roles: ['student', 'teacher'],
    note: 'هیچ شریک بین‌المللی واقعی وجود ندارد. چارچوب اجرای آزمایشی آماده است و هیچ همکاری واقعی ادعا نمی‌شود.',
  },
  {
    idea: 19,
    slug: 'profile',
    title: 'حساب کاربری و پروفایل عمومی',
    summary: 'نام مستعار، نشان‌ها و دستاوردها؛ انتشار عمومی اختیاری.',
    group: 'account',
    status: 'needs',
    to: '/account',
    roles: ['student', 'teacher', 'parent'],
    note: 'هویت و نشست امن نیازمند سرویس پشتیبان است. در نسخهٔ فعلی فقط پروفایل محلی با نام مستعار.',
  },
  {
    idea: 20,
    slug: 'messaging',
    title: 'پیام‌رسان آموزشی با نظارت',
    summary: 'پرسش‌وپاسخ درسی با گزارش تخلف و بدون پیام خصوصی بی‌نظارت.',
    group: 'community',
    status: 'needs',
    to: '/community',
    roles: ['student', 'teacher', 'moderator'],
    note: 'گفت‌وگوی واقعی نیازمند سرور و سابقهٔ نظارت است؛ عمداً پیام خصوصی ساخته نشده.',
  },
  {
    idea: 21,
    slug: 'teams',
    title: 'تیم‌های درسی چهارنفره',
    summary: 'ساخت تیم و فعالیت گروهی با نقش‌های روشن.',
    group: 'community',
    status: 'needs',
    to: '/community',
    roles: ['student', 'teacher'],
    note: 'تیم مشترک بدون سرور معنا ندارد؛ ساختار داده و صفحهٔ توضیح آماده است.',
  },
  {
    idea: 22,
    slug: 'student-contribute',
    title: 'ارسال آموزش توسط دانش‌آموز',
    summary: 'ویدئو، اسلاید یا توضیح نوشتاری، با بررسی معلم پیش از انتشار.',
    group: 'content',
    status: 'local',
    to: '/submit',
    roles: ['student', 'teacher'],
    note: 'فرم و صف بررسی محلی است؛ انتشار عمومی نیازمند سرور و تأیید انسانی.',
  },
  {
    idea: 23,
    slug: 'teacher-contribute',
    title: 'تولید و انتشار آموزش توسط معلمان',
    summary: 'ارسال محتوا، بررسی کیفیت و معرفی آثار برگزیده.',
    group: 'content',
    status: 'local',
    to: '/submit',
    roles: ['teacher', 'moderator'],
    note: 'ثبت و بررسی در نسخهٔ فعلی محلی است.',
  },
  {
    idea: 24,
    slug: 'student-content-privacy',
    title: 'انتشار محتوای دانش‌آموزان با حفظ حریم',
    summary: 'انتشار پس از بررسی علمی، با نام مستعار و حذف داده‌های شناسایی‌کننده.',
    group: 'content',
    status: 'local',
    to: '/submit',
    roles: ['student', 'moderator'],
    note: 'قواعد حریم خصوصی در فرم اجرا می‌شود؛ صف بررسی مشترک نیازمند پشتیبان است.',
  },
  {
    idea: 25,
    slug: 'admin',
    title: 'پنل مدیریت و گزارش حسابرسی',
    summary: 'مدیریت کاربران، محتوا، گزارش‌ها، نقش‌ها و اعلان‌ها با ثبت همهٔ اقدام‌ها.',
    group: 'admin',
    status: 'needs',
    to: '/admin',
    roles: ['admin', 'superadmin'],
    note: 'پنل نمایشی با دادهٔ نمونه است؛ هیچ رمز یا کلیدی در آن نشان داده نمی‌شود. مقادیر حساس هرگز نمایش داده نمی‌شوند.',
  },
  {
    idea: 26,
    slug: 'reference-exams',
    title: 'مخزن آزمون‌های مرجع',
    summary: 'آزمون‌های منتشرشده با منبع، سال، مبحث و پاسخ تشریحی.',
    group: 'content',
    status: 'local',
    to: '/bank',
    roles: ['student', 'teacher'],
    note: 'فقط آزمون‌هایی ثبت می‌شوند که مجوز انتشار دارند؛ فهرست فعلی نمونه است.',
  },
  {
    idea: 27,
    slug: 'history',
    title: 'تاریخ ریاضیات',
    summary: 'خط زمانی، زندگی‌نامهٔ ریاضی‌دانان و دستاوردهای ایران و جهان با منبع.',
    group: 'content',
    status: 'live',
    to: '/magazine',
    roles: ['visitor', 'student', 'teacher'],
  },
  {
    idea: 28,
    slug: 'library',
    title: 'کتابخانهٔ کتاب‌های مجاز',
    summary: 'فهرست کتاب و کتاب صوتی مجاز و مرتبط، با وضعیت مجوز.',
    group: 'content',
    status: 'local',
    to: '/library',
    roles: ['visitor', 'student', 'teacher'],
    note: 'هیچ فایل دارای حق نشر بارگذاری نشده؛ برای هر ردیف مجوز یا پیوند رسمی ثبت می‌شود.',
  },
  {
    idea: 29,
    slug: 'monthly',
    title: 'ماه‌نامهٔ ریاضی',
    summary: 'شمارهٔ ماهانه با معما، مقاله، روش آموزش و آثار منتخب.',
    group: 'content',
    status: 'local',
    to: '/magazine',
    roles: ['visitor', 'student', 'teacher'],
    note: 'شمارهٔ نمونه با محتوای واقعیِ خودِ سایت ساخته شده؛ شماره‌های بعدی نیازمند ویرایش انسانی است.',
  },
  {
    idea: 30,
    slug: 'parent',
    title: 'پنل والدین',
    summary: 'مشاهدهٔ پیشرفت فرزند تأییدشده و پیشنهاد آموزشی.',
    group: 'school',
    status: 'needs',
    to: '/school',
    roles: ['parent'],
    note: 'اتصال والد به فرزند نیازمند تأیید هویت و سرور است؛ صفحانمایشی با دادهٔ نمونه کار می‌کند.',
  },
  {
    idea: 31,
    slug: 'wellbeing',
    title: 'انگیزه، اضطراب امتحان و برنامه‌ریزی',
    summary: 'راهنمای مطالعه و سلامت روان با یادآوری صریح «تشخیص و درمان نیست».',
    group: 'support',
    status: 'live',
    to: '/study',
    roles: ['student', 'parent', 'teacher'],
  },
  {
    idea: 32,
    slug: 'career',
    title: 'راهنمای انتخاب رشته و مسیر ریاضی‌فیزیک',
    summary: 'درس‌ها، مهارت‌ها و مسیرهای تحصیلی و شغلی، با تأکید بر مشورت با مشاور.',
    group: 'support',
    status: 'live',
    to: '/career',
    roles: ['student', 'parent'],
  },
  {
    idea: 33,
    slug: 'study-timer',
    title: 'ابزار مطالعه: تایمر، استراحت و پیگیری زمان',
    summary: 'تایمر پومودورو با ثبت جلسه‌های مطالعه روی همین دستگاه.',
    group: 'tools',
    status: 'live',
    to: '/study',
    roles: ['student'],
  },
  {
    idea: 34,
    slug: 'official-books',
    title: 'مخزن کتاب‌های رسمی درسی',
    summary: 'فهرست کتاب‌های درسی با سال چاپ و پیوند رسمی.',
    group: 'content',
    status: 'local',
    to: '/library',
    roles: ['visitor', 'student', 'teacher'],
    note: 'فایل کتاب بارگذاری نشده؛ فقط پیوند رسمی ثبت می‌شود و پیش از انتشار باید بازبینی شود.',
  },
  {
    idea: 35,
    slug: 'book-exercises',
    title: 'راهنمای تمرین‌های کتاب',
    summary: 'راهنمای حل، تمرین‌های مشابه و پیوند به درس‌نامهٔ همان مبحث.',
    group: 'learn',
    status: 'local',
    to: '/learn',
    roles: ['student', 'teacher'],
    note: 'راهنمای حل برای مبحث‌های نوشته‌شده هست؛ تمرین‌های صفحه‌به‌صفحهٔ کتاب به بازبینی معلم نیاز دارد.',
  },
  {
    idea: 36,
    slug: 'elite-club',
    title: 'باشگاه نخبگان ریاضی',
    summary: 'مسئله‌های پیشرفته و چالش گروهی برای سطح سمپاد.',
    group: 'community',
    status: 'local',
    to: '/games',
    roles: ['student'],
    note: 'مسئله‌های سطح پیشرفته از بانک سؤال خودِ سایت می‌آید؛ چالش گروهی نیازمند سرور است.',
  },
  {
    idea: 37,
    slug: 'certificate',
    title: 'گواهی دیجیتال مهارت',
    summary: 'گواهی با معیار روشن و کد اعتبارسنجی قابل بازبینی.',
    group: 'practice',
    status: 'local',
    to: '/progress',
    roles: ['student'],
    note: 'گواهی غیررسمی است و اعتبار رسمی ندارد؛ صدورش محلی و بر پایهٔ معیار تسلط است.',
  },
  {
    idea: 38,
    slug: 'planner',
    title: 'برنامه‌ریز هوشمند درسی',
    summary: 'برنامهٔ هفتگی بر اساس هدف، زمان آزاد و مبحث‌های ضعیف.',
    group: 'tools',
    status: 'live',
    to: '/planner',
    roles: ['student', 'parent'],
  },
  {
    idea: 39,
    slug: 'games',
    title: 'بازی‌های آموزشی تعاملی',
    summary: 'بازی‌های کوتاه برای تمرین ذهنی و تثبیت مفهوم.',
    group: 'community',
    status: 'live',
    to: '/games',
    roles: ['student', 'visitor'],
  },
  {
    idea: 40,
    slug: 'calendar',
    title: 'تقویم درسی و عمومی',
    summary: 'تکلیف، آزمون، رویداد و یادآور، با پیوند به آزمون‌های سایت.',
    group: 'tools',
    status: 'live',
    to: '/planner',
    roles: ['student', 'teacher'],
  },
  {
    idea: 41,
    slug: 'undefined-idea',
    title: 'ایدهٔ شمارهٔ ۴۱ — در سند تعریف نشده',
    summary: 'شمارهٔ ۴۱ در فهرست ایده‌های شما تعریف نشده بود؛ عمداً خالی و ثبت‌شده مانده است.',
    group: 'admin',
    status: 'needs',
    roles: ['superadmin'],
    note: 'برای این شماره محتوایی اختراع نشده؛ هر زمان کاربر توضیح بدهد، همین‌جا ماژول واقعی می‌شود.',
  },
  {
    idea: 42,
    slug: 'notifications',
    title: 'اعلان‌ها و یادآوری‌ها',
    summary: 'اعلان معلم، مدرسه و مدیر مجاز، و یادآوری تقویم و آزمون.',
    group: 'school',
    status: 'live',
    to: '/planner',
    roles: ['student', 'teacher', 'school'],
    note: 'اعلان محلی ساخته شده؛ ارسال از طرف معلم به سایر دستگاه‌ها نیازمند پشتیبان است.',
  },
  {
    idea: 43,
    slug: 'calculators',
    title: 'محاسبه‌گرهای مرحله‌دار',
    summary: 'کسر، درصد، معادلهٔ خطی، رادیکال و بخش‌پذیری، با مراحل و مفهوم.',
    group: 'tools',
    status: 'live',
    to: '/calculators',
    roles: ['visitor', 'student', 'teacher', 'parent'],
  },
  {
    idea: 44,
    slug: 'pdf-reader',
    title: 'پی‌دی‌اف‌خوان آموزشی',
    summary: 'هایلایت، یادداشت، رسم و نشانک روی فایل PDF محلی.',
    group: 'tools',
    status: 'local',
    to: '/reader',
    roles: ['student', 'teacher'],
    note: 'فایل را خودت انتخاب می‌کنی و هیچ‌جا بارگذاری نمی‌شود؛ حاشیه‌نویسی روی همین دستگاه می‌ماند.',
  },
  {
    idea: 45,
    slug: 'notebook',
    title: 'دفترچهٔ نکته‌نویسی',
    summary: 'نکته با دسته‌بندی، جست‌وجو، ویرایش، آفلاین و پشتیبان JSON.',
    group: 'tools',
    status: 'live',
    to: '/notes',
    roles: ['student', 'teacher'],
    note: 'همگام‌سازی امن بین دستگاه‌ها نیازمند حساب و پشتیبان است.',
  },
]

/** ماژول‌های یک گروه، به ترتیب شمارهٔ سند. */
export function modulesByGroup(group: ModuleGroup): ModuleSpec[] {
  return MODULES.filter((m) => m.group === group).sort((a, b) => a.idea - b.idea)
}

/** جست‌وجوی ساده روی عنوان، خلاصه و نقش. */
export function searchModules(query: string): ModuleSpec[] {
  const q = query.trim()
  if (!q) return []
  return MODULES.filter((m) => `${m.title} ${m.summary} ${m.note ?? ''}`.includes(q))
}

/** شمارش وضعیت‌ها، برای صفحهٔ وضعیت و نشان‌های ناوبری. */
export function statusCounts(): Record<ModuleStatus, number> {
  return MODULES.reduce(
    (acc, m) => {
      acc[m.status]++
      return acc
    },
    { live: 0, local: 0, needs: 0 } as Record<ModuleStatus, number>,
  )
}

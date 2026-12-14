import type { ErrorTag, Figure, Question, TopicId } from './types'

/**
 * ─────────────────── بانک سؤال فصل ۳ — هندسه ───────────────────
 * ۴۵ سؤال در سه سطح برای پنج مبحث فصل استدلال و اثبات:
 *
 *   • استدلال، مثال نقض، عکس گزاره            (۱۰)
 *   • فرض و حکم، زاویهٔ داخلی و خارجی          (۱۰)
 *   • هم‌نهشتی مثلث‌ها و حالت‌های معتبر          (۱۰)
 *   • حل مسئله: خط کمکی، میانه، دایره          ( ۸)
 *   • تشابه، نسبت محیط و مساحت، تالس           ( ۷)
 *
 * هر سؤال یک گزینهٔ درست و سه گزینهٔ نادرست دارد و هر گزینهٔ نادرست
 * دقیقاً یک برچسب خطای واقعی می‌گیرد. گزینه‌ها با فیلد `options` نوشته
 * می‌شوند تا برچسب هر گزینه کنار خودش باشد و شمارش دستی از بین برود.
 * ─────────────────────────────────────────────────────────────────
 */

type Draft = {
  id: string
  topic: TopicId
  prompt: string
  /** شکل اختیاری صورت سؤال */
  figure?: Figure
  /** گزینه‌ها به ترتیب؛ اولین گزینهٔ بدون `tag` پاسخ درست است. */
  options: { text: string; tag?: ErrorTag; note?: string }[]
  correct: number
  solution: string
  difficulty: Question['difficulty']
  level: 'basic' | 'mid' | 'advanced'
}

const RAW: Draft[] = []

function q(d: Draft) {
  RAW.push(d)
}

/* ═══════════════ ۱) استدلال و مثال نقض ═══════════════ */

q({
  id: 'q-g1-01',
  topic: 'geo-reasoning',
  prompt: 'برای رد یک ادعای کلی، کدام چیز کافی است؟',
  options: [
    { text: 'یک مثال نقض' },
    {
      text: 'یک مثال درست',
      tag: 'counterexample-missing',
      note: 'مثال درست فقط یک حالت را تأیید می‌کند؛ ادعا دربارهٔ همهٔ حالت‌هاست.',
    },
    { text: 'دو مثال درست', tag: 'counterexample-missing', note: 'هر تعداد مثال درست، ادعای کلی را ثابت نمی‌کند.' },
    {
      text: 'هیچ چیز؛ ادعای کلی را نمی‌شود رد کرد',
      tag: 'counterexample-missing',
      note: 'رد کردن با یک حالت ناسازگار انجام می‌شود.',
    },
  ],
  correct: 0,
  solution: 'یک حالت که شرط‌های ادعا را دارد ولی نتیجه‌اش برقرار نیست، ادعا را رد می‌کند.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g1-02',
  topic: 'geo-reasoning',
  prompt: 'ادعا: «مجموع هر دو عدد اول، عددی اول است.» وضعیت این ادعا چیست؟',
  options: [
    { text: 'نادرست است؛ $3 + 5 = 8$ مثال نقض است.' },
    {
      text: 'درست است؛ $2 + 3 = 5$. ',
      tag: 'counterexample-missing',
      note: 'این فقط یک حالت است؛ برای اثبات ادعای کلی کافی نیست.',
    },
    {
      text: 'درست است؛ $2 + 5 = 7$.',
      tag: 'counterexample-missing',
      note: 'باز هم یک حالت. مثال درست، ادعای کلی را اثبات نمی‌کند.',
    },
    {
      text: 'نه درست است نه نادرست.',
      tag: 'counterexample-missing',
      note: 'هر گزارهٔ ریاضی دربارهٔ اعداد، یا درست است یا نادرست.',
    },
  ],
  correct: 0,
  solution: '۳ و ۵ هر دو اول‌اند ولی مجموعشان ۸ است که اول نیست. پس ادعا نادرست است.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g1-03',
  topic: 'geo-reasoning',
  prompt: 'کدام جمله با مثال نقض رد می‌شود؟',
  options: [
    { text: 'اگر عددی بر ۲ بخش‌پذیر باشد، بر ۴ هم بخش‌پذیر است.' },
    { text: 'مجموع دو عدد زوج، زوج است.', tag: 'counterexample-missing', note: 'این جمله درست است و مثال نقض ندارد.' },
    {
      text: 'هر عددی که بر ۹ بخش‌پذیر باشد، بر ۳ هم بخش‌پذیر است.',
      tag: 'counterexample-missing',
      note: 'این هم درست است؛ چون ۹ خودش مضرب ۳ است.',
    },
    { text: 'مربع هر عدد فرد، فرد است.', tag: 'counterexample-missing', note: 'درست است: فرد × فرد همیشه فرد می‌شود.' },
  ],
  correct: 0,
  solution: 'عدد ۶ بر ۲ بخش‌پذیر است ولی بر ۴ نه؛ پس مثال نقض دارد.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g1-04',
  topic: 'geo-reasoning',
  prompt: 'عکس جملهٔ «اگر عددی بر ۶ بخش‌پذیر باشد، بر ۳ هم بخش‌پذیر است» کدام است؟',
  options: [
    { text: 'اگر عددی بر ۳ بخش‌پذیر باشد، بر ۶ هم بخش‌پذیر است.' },
    {
      text: 'اگر عددی بر ۶ بخش‌پذیر باشد، بر ۳ بخش‌پذیر نیست.',
      tag: 'converse-confusion',
      note: 'این نقیض نتیجه است، نه عکس گزاره.',
    },
    {
      text: 'اگر عددی بر ۳ بخش‌پذیر نباشد، بر ۶ هم بخش‌پذیر نیست.',
      tag: 'converse-confusion',
      note: 'این نقیض هر دو بخش است؛ عکس نیست.',
    },
    {
      text: 'اگر عددی بر ۶ بخش‌پذیر نباشد، بر ۳ هم نیست.',
      tag: 'converse-confusion',
      note: 'این هم عکس نیست؛ جهت را برعکس کرده و هر دو را نفی کرده.',
    },
  ],
  correct: 0,
  solution: 'عکس یعنی جای شرط و نتیجه عوض شود؛ همین جملهٔ اول است. (و نادرست است: ۹ مثال نقض است.)',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g1-05',
  topic: 'geo-reasoning',
  prompt: 'ادعا: «در هر مثلث، ارتفاع‌ها داخل مثلث همدیگر را می‌بینند.» کدام گزینه درست است؟',
  options: [
    { text: 'ادعا نادرست است؛ مثلثی با یک زاویهٔ باز مثال نقض است.' },
    {
      text: 'ادعا درست است؛ در مثلث متساوی‌الاضلاع ارتفاع‌ها داخل همدیگر را می‌بینند.',
      tag: 'counterexample-missing',
      note: 'یک حالت درست، ادعای کلی را اثبات نمی‌کند.',
    },
    {
      text: 'ادعا را نمی‌شود بررسی کرد.',
      tag: 'counterexample-missing',
      note: 'ادعا دربارهٔ مثلث‌ها روشن است و مثال نقض دارد.',
    },
    {
      text: 'ادعا نادرست است؛ مربع مثال نقض است.',
      tag: 'counterexample-missing',
      note: 'مربع مثلث نیست، پس شرط ادعا را ندارد و مثال نقض نمی‌شود.',
    },
  ],
  correct: 0,
  solution:
    'در مثلثی با یک زاویهٔ باز (بزرگ‌تر از ۹۰ درجه)، ارتفاع‌ها بیرون مثلث همدیگر را می‌بینند؛ پس ادعا نادرست است.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g1-06',
  topic: 'geo-reasoning',
  prompt: '«مربع هر عدد صحیح یا مضرب ۴ است یا یکی بیشتر از مضرب ۴.» بهترین دلیل درستی این جمله کدام است؟',
  options: [
    { text: 'چون هر عدد صحیح زوج یا فرد است و هر دو حالت بررسی شده.' },
    {
      text: 'چون برای ۱۰ عدد اول درست بود.',
      tag: 'counterexample-missing',
      note: 'چند مثال هیچ‌وقت ادعای کلی را اثبات نمی‌کند.',
    },
    {
      text: 'چون مثال نقضی پیدا نشد.',
      tag: 'counterexample-missing',
      note: 'نپیدا کردن مثال نقض اثبات نیست؛ ممکن است هنوز پیدا نشده باشد.',
    },
    {
      text: 'چون در کتاب نوشته شده.',
      tag: 'proof-assumes-goal',
      note: 'مرجع بودن کتاب دلیل ریاضی نیست؛ دلیل، پوشش همهٔ حالت‌هاست.',
    },
  ],
  correct: 0,
  solution: 'دو حالت زوج و فرد همهٔ عددهای صحیح را می‌پوشانند: $(2k)² = 4k²$ و $(2k+1)² = 4k²+4k+1$.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g1-07',
  topic: 'geo-reasoning',
  prompt: '«هر عددی که بر ۳ بخش‌پذیر است، بر ۹ هم بخش‌پذیر است.» کدام گزینه درست است؟',
  options: [
    { text: 'نادرست است؛ ۶ مثال نقض است.' },
    {
      text: 'درست است؛ چون ۹ و ۳ هر دو مضرب ۳‌اند.',
      tag: 'converse-confusion',
      note: 'این استدلال جهت را جابه‌جا کرده؛ از ۹ به ۳ درست است، نه برعکس.',
    },
    {
      text: 'درست است؛ چون ۱۸ بر هر دو بخش‌پذیر است.',
      tag: 'counterexample-missing',
      note: 'یک مثال درست، ادعای کلی را اثبات نمی‌کند.',
    },
    {
      text: 'برای هیچ عددی برقرار نیست؛ ۱۸ نه بر ۳ و نه بر ۹ بخش‌پذیر است.',
      tag: 'converse-confusion',
      note: '۱۸ بر هر دو بخش‌پذیر است؛ پس این گزینه خودش نادرست است.',
    },
  ],
  correct: 0,
  solution: '۶ بر ۳ بخش‌پذیر است ولی بر ۹ نه؛ پس ادعا نادرست است.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g1-08',
  topic: 'geo-reasoning',
  prompt: 'در یک استدلال، «فرض» چیست؟',
  options: [
    { text: 'اطلاعاتی که مسئله داده و مجازیم از آن استفاده کنیم.' },
    { text: 'چیزی که باید ثابت شود.', tag: 'proof-assumes-goal', note: 'این تعریف «حکم» است، نه فرض.' },
    { text: 'نتیجهٔ نهایی مسئله.', tag: 'proof-assumes-goal', note: 'نتیجه چیزی است که در پایان به آن می‌رسیم.' },
    {
      text: 'هر جملهٔ درستی که به ذهنمان برسد.',
      tag: 'proof-assumes-goal',
      note: 'استفاده از جملهٔ اثبات‌نشده، اثبات را بی‌اعتبار می‌کند.',
    },
  ],
  correct: 0,
  solution: 'فرض، داده‌های مسئله است؛ حکم، خواستهٔ مسئله.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g1-09',
  topic: 'geo-reasoning',
  prompt: 'ادعا: «اگر دو زاویه مکمل باشند، هر دو تندند.» کدام گزینه درست است؟',
  options: [
    { text: 'نادرست است؛ دو زاویهٔ ۹۰ و ۹۰ مکمل‌اند و تند نیستند.' },
    {
      text: 'درست است؛ چون مجموعشان ۱۸۰ است.',
      tag: 'counterexample-missing',
      note: 'جمع ۱۸۰ بودن، تند بودن هر کدام را نتیجه نمی‌دهد.',
    },
    {
      text: 'درست است؛ هر زاویهٔ مکمل کمتر از ۹۰ است.',
      tag: 'converse-confusion',
      note: 'این خودش همان ادعای نادرست است، دوباره تکرار شده.',
    },
    {
      text: 'نه درست است نه نادرست.',
      tag: 'counterexample-missing',
      note: 'گزاره دربارهٔ زاویه‌ها روشن است و می‌شود درباره‌اش داوری کرد.',
    },
  ],
  correct: 0,
  solution: 'دو زاویهٔ ۹۰ درجه مکمل‌اند (جمعشان ۱۸۰) ولی هیچ‌کدام تند نیستند؛ پس مثال نقض دارند.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g1-10',
  topic: 'geo-reasoning',
  prompt: 'برای اثبات یک ادعای کلی، کدام روش معتبر است؟',
  options: [
    { text: 'پوشش همهٔ حالت‌های ممکن با استدلال.' },
    {
      text: 'بررسی چند نمونهٔ تصادفی.',
      tag: 'counterexample-missing',
      note: 'نمونه‌های تصادفی، حالت‌های دیگر را پوشش نمی‌دهند.',
    },
    {
      text: 'اندازه‌گیری با خط‌کش و نقاله روی یک شکل.',
      tag: 'counterexample-missing',
      note: 'اندازه‌گیری تقریبی است و همهٔ حالت‌ها را در بر نمی‌گیرد.',
    },
    { text: 'نبود مثال نقض در کتاب.', tag: 'counterexample-missing', note: 'نبود مثال نقض در یک کتاب، اثبات نیست.' },
  ],
  correct: 0,
  solution: 'اثبات یعنی همهٔ حالت‌های ممکن پوشش داده شوند، یا زنجیرهٔ دلیل از فرض تا حکم ساخته شود.',
  difficulty: 'آسان',
  level: 'basic',
})

/* ═══════════════ ۲) آشنایی با اثبات ═══════════════ */

q({
  id: 'q-g2-01',
  topic: 'geo-proof',
  prompt: 'مجموع زاویه‌های داخلی هر مثلث چند درجه است؟',
  options: [
    { text: '۱۸۰' },
    { text: '۳۶۰', tag: 'exterior-angle-wrong', note: '۳۶۰ مجموع زاویه‌های چهارضلعی است، نه مثلث.' },
    { text: '۹۰', tag: 'exterior-angle-wrong', note: '۹۰ اندازهٔ زاویهٔ قائمه است، نه مجموع سه زاویه.' },
    {
      text: 'به شکل مثلث بستگی دارد',
      tag: 'exterior-angle-wrong',
      note: 'برای هر مثلثی، مستقل از شکل، مجموع ۱۸۰ است.',
    },
  ],
  correct: 0,
  solution: 'این یکی از قضیه‌های پایهٔ هندسه است و برای هر مثلثی برقرار است.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g2-02',
  topic: 'geo-proof',
  prompt: 'زاویه‌های داخلی مثلثی ۵۰ و ۶۰ درجه‌اند. زاویهٔ داخلی سوم چند درجه است؟',
  options: [
    { text: '۷۰' },
    { text: '۱۱۰', tag: 'exterior-angle-wrong', note: '۱۱۰ جمع دو زاویهٔ داده‌شده است، نه زاویهٔ سوم.' },
    { text: '۱۳۰', tag: 'exterior-angle-wrong', note: '۱۳۰ زاویهٔ خارجی است، نه داخلی.' },
    { text: '۹۰', tag: 'exterior-angle-wrong', note: 'هیچ دلیلی برای قائمه بودن زاویهٔ سوم نیست.' },
  ],
  correct: 0,
  solution: '$180 − 50 − 60 = 70$.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g2-03',
  figure: {
    alt: 'مثلثی با دو زاویهٔ داخلی ۴۰ و ۷۵ درجه و زاویهٔ خارجی در رأس سوم.',
    shapes: [
      { kind: 'segment', from: { x: 60, y: 60 }, to: { x: 260, y: 60 } },
      { kind: 'segment', from: { x: 260, y: 60 }, to: { x: 110, y: 180 } },
      { kind: 'segment', from: { x: 110, y: 180 }, to: { x: 60, y: 60 } },
      { kind: 'label', at: { x: 60, y: 60 }, dx: -10, dy: 14, text: 'A' },
      { kind: 'label', at: { x: 260, y: 60 }, dx: 10, dy: 14, text: 'B' },
      { kind: 'label', at: { x: 110, y: 180 }, dy: 16, text: 'C' },
      { kind: 'label', at: { x: 120, y: 72 }, dx: 14, dy: 10, text: '40°' },
      { kind: 'label', at: { x: 236, y: 74 }, dx: -10, dy: 12, text: '75°' },
    ],
  },
  topic: 'geo-proof',
  prompt: 'در مثلثی زاویه‌های داخلی ۴۰ و ۷۵ درجه‌اند. زاویهٔ خارجی در رأس سوم چند درجه است؟',
  options: [
    { text: '۱۱۵' },
    { text: '۶۵', tag: 'exterior-angle-wrong', note: '۶۵ زاویهٔ داخلی سوم است، نه خارجی.' },
    {
      text: '۱۰۵',
      tag: 'exterior-angle-wrong',
      note: 'این عدد از رابطهٔ درست در نمی‌آید؛ ۱۸۰−۷۵=۱۰۵ زاویهٔ مجاور ۷۵ نیست.',
    },
    { text: '۲۴۵', tag: 'exterior-angle-wrong', note: 'زاویهٔ خارجی مثلث هرگز از ۱۸۰ بیشتر نمی‌شود.' },
  ],
  correct: 0,
  solution: 'زاویهٔ سوم $180−40−75 = 65$؛ خارجی $180−65 = 115$ (همچنین $40+75$).',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g2-04',
  topic: 'geo-proof',
  prompt: 'زاویهٔ خارجی یک مثلث با کدام مجموع برابر است؟',
  options: [
    { text: 'دو زاویهٔ داخلی غیرمجاور' },
    { text: 'زاویهٔ داخلی مجاورش', tag: 'exterior-angle-wrong', note: 'خارجی با مجاورش مکمل است، برابر نیست.' },
    { text: 'هر سه زاویهٔ داخلی', tag: 'exterior-angle-wrong', note: 'این مجموع ۱۸۰ است؛ زاویهٔ خارجی معمولاً کمتر است.' },
    {
      text: 'هیچ‌کدام؛ زاویهٔ خارجی مستقل است',
      tag: 'exterior-angle-wrong',
      note: 'خارجی از دو زاویهٔ داخلی دیگر کاملاً تعیین می‌شود.',
    },
  ],
  correct: 0,
  solution: 'به این قضیه «زاویهٔ خارجی» می‌گوییم: $C′ = A + B$.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g2-05',
  topic: 'geo-proof',
  prompt: 'در اثبات، اگر در گام سوم از خود حکم استفاده شود، چه اتفاقی می‌افتد؟',
  options: [
    { text: 'اثبات بی‌اعتبار می‌شود؛ حکم اثبات‌نشده فرض گرفته شده.' },
    {
      text: 'اثبات کوتاه‌تر و درست‌تر می‌شود.',
      tag: 'proof-assumes-goal',
      note: 'استفاده از حکم، دور در استدلال است و هیچ چیز را ثابت نمی‌کند.',
    },
    {
      text: 'مشکلی نیست، چون حکم درست است.',
      tag: 'proof-assumes-goal',
      note: 'درست بودن حکم چیزی است که باید ثابت شود، نه فرض شود.',
    },
    {
      text: 'فقط ترتیب گام‌ها به هم می‌ریزد.',
      tag: 'proof-assumes-goal',
      note: 'مسئله ترتیب نیست؛ خود استدلال دوری می‌شود.',
    },
  ],
  correct: 0,
  solution: 'استفاده از حکم در اثبات، استدلال دوری است و اعتبار ندارد.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g2-06',
  topic: 'geo-proof',
  prompt: 'دو خط یکدیگر را قطع کرده‌اند. زاویه‌های روبه‌روی هم چه رابطه‌ای دارند؟',
  options: [
    { text: 'برابرند (متقابل به رأس)' },
    { text: 'مکمل‌اند', tag: 'exterior-angle-wrong', note: 'زاویه‌های مجاور روی یک خط مکمل‌اند، نه روبه‌روها.' },
    { text: 'مجموعشان ۹۰ است', tag: 'exterior-angle-wrong', note: 'این فقط وقتی درست است که خطوط عمود باشند.' },
    { text: 'هیچ رابطهٔ ثابتی ندارند', tag: 'exterior-angle-wrong', note: 'همیشه برابرند، مستقل از زاویهٔ برخورد.' },
  ],
  correct: 0,
  solution: 'هر دو زاویه با زاویهٔ مجاور خود مکمل‌اند؛ پس برابر می‌شوند.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g2-07',
  topic: 'geo-proof',
  prompt: '«دو زاویهٔ تند یک مثلث، مجموعشان کمتر از ۱۸۰ درجه است.» کدام روش اثبات مناسب‌تر است؟',
  options: [
    { text: 'برهان خلف: فرض کنیم مجموعشان دست‌کم ۱۸۰ باشد و به تناقض برسیم.' },
    {
      text: 'اندازه‌گیری چند مثلث با نقاله.',
      tag: 'counterexample-missing',
      note: 'اندازه‌گیری همهٔ مثلث‌ها را پوشش نمی‌دهد.',
    },
    {
      text: 'گفتن اینکه واضح است.',
      tag: 'proof-assumes-goal',
      note: '«واضح است» دلیل نیست؛ هر ادعا زنجیرهٔ دلیل می‌خواهد.',
    },
    {
      text: 'بررسی مثلث قائم‌الزاویه.',
      tag: 'counterexample-missing',
      note: 'یک حالت خاص، ادعای کلی را ثابت نمی‌کند.',
    },
  ],
  correct: 0,
  solution: 'اگر مجموع دو زاویهٔ تند دست‌کم ۱۸۰ باشد، زاویهٔ سوم باید صفر یا منفی شود؛ تناقض.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g2-08',
  topic: 'geo-proof',
  prompt: 'در مثلث $ABC$، $AB = AC$ و $AD$ نیمساز زاویهٔ $A$ است. برای اثبات $BD = DC$ کدام گام لازم نیست؟',
  options: [
    { text: 'برابری $∠B$ و $∠C$' },
    {
      text: 'ضلع $AD$ مشترک است.',
      tag: 'proof-assumes-goal',
      note: 'این گام لازم است؛ یک ضلع از حالت ض‌ز‌ض را می‌دهد.',
    },
    { text: '$AB = AC$ (فرض)', tag: 'proof-assumes-goal', note: 'این گام لازم است؛ ضلع دیگر را می‌دهد.' },
    {
      text: '$∠BAD = ∠DAC$ چون نیمساز است',
      tag: 'proof-assumes-goal',
      note: 'این گام لازم است؛ زاویهٔ بین دو ضلع را می‌دهد.',
    },
  ],
  correct: 0,
  solution: 'با ض‌ز‌ض کار تمام است؛ برابری زاویه‌های B و C نتیجهٔ هم‌نهشتی است، نه فرض لازم.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g2-09',
  topic: 'geo-proof',
  prompt: 'زاویهٔ خارجی در رأس $C$ برابر ۱۲۰ درجه و زاویهٔ داخلی $A$ برابر ۵۰ درجه است. زاویهٔ داخلی $B$ چند درجه است؟',
  options: [
    { text: '۷۰' },
    { text: '۶۰', tag: 'exterior-angle-wrong', note: '۱۸۰−۱۲۰=۶۰ زاویهٔ داخلی C است، نه B.' },
    { text: '۱۳۰', tag: 'exterior-angle-wrong', note: 'این جمع ۱۲۰ و ۱۰ است؛ رابطهٔ زاویهٔ خارجی رعایت نشده.' },
    { text: '۵۰', tag: 'exterior-angle-wrong', note: 'هیچ دلیلی برای برابر بودن B و A نیست.' },
  ],
  correct: 0,
  solution: 'زاویهٔ خارجی برابر مجموع دو زاویهٔ غیرمجاور است: $120 = 50 + B$ پس $B = 70$.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g2-10',
  topic: 'geo-proof',
  prompt: 'در یک اثبات هندسی، هر گام باید پشتوانهٔ چه چیزی را داشته باشد؟',
  options: [
    { text: 'فرض، قضیهٔ قبلی، یا نتیجهٔ گام پیشین' },
    { text: 'شهود و تجربهٔ شخصی', tag: 'proof-assumes-goal', note: 'شهود دلیل ریاضی نیست.' },
    { text: 'شکل رسم‌شده', tag: 'proof-assumes-goal', note: 'شکل می‌تواند گمراه کند؛ دلیل باید متنی و منطقی باشد.' },
    { text: 'نظر هم‌کلاسی‌ها', tag: 'proof-assumes-goal', note: 'توافق جمعی دلیل ریاضی نیست.' },
  ],
  correct: 0,
  solution: 'هر گام باید به چیزی که قبلاً پذیرفته شده وصل باشد؛ در غیر این صورت اثبات نیست.',
  difficulty: 'آسان',
  level: 'basic',
})

/* ═══════════════ ۳) هم‌نهشتی مثلث‌ها ═══════════════ */

q({
  id: 'q-g3-01',
  topic: 'geo-congruence',
  prompt: 'کدام حالت، هم‌نهشتی دو مثلث را تضمین می‌کند؟',
  options: [
    { text: 'دو ضلع و زاویهٔ بین آن دو (ض‌ز‌ض)' },
    {
      text: 'سه زاویهٔ برابر (ز‌ز‌ز)',
      tag: 'aaa-is-not-congruence',
      note: 'سه زاویه فقط شباهت می‌دهد؛ اندازه می‌تواند فرق کند.',
    },
    {
      text: 'دو ضلع و زاویهٔ روبه‌روی یکی از آن‌ها',
      tag: 'sas-angle-not-between',
      note: 'زاویه باید بین دو ضلع باشد، نه روبه‌روی یکی.',
    },
    { text: 'یک ضلع و یک زاویه', tag: 'ssa-not-valid', note: 'یک ضلع و یک زاویه برای تعیین شکل مثلث کافی نیست.' },
  ],
  correct: 0,
  solution: 'ض‌ز‌ض یکی از سه حالت اصلی است؛ گزینه‌های دیگر یا حالت معتبر نیستند یا ناقص‌اند.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g3-02',
  topic: 'geo-congruence',
  prompt: 'دو مثلث با زاویه‌های ۳۰، ۶۰ و ۹۰ درجه داریم؛ یکی کوچک و یکی بزرگ. چه رابطه‌ای دارند؟',
  options: [
    { text: 'متشابه‌اند، ولی هم‌نهشت نیستند.' },
    { text: 'هم‌نهشت‌اند.', tag: 'aaa-is-not-congruence', note: 'زاویه‌های برابر اندازه را تعیین نمی‌کند.' },
    { text: 'هیچ رابطه‌ای ندارند.', tag: 'aaa-is-not-congruence', note: 'زاویه‌های برابر یعنی متشابه‌اند.' },
    {
      text: 'هم‌نهشت‌اند چون هر دو قائم‌الزاویه‌اند.',
      tag: 'aaa-is-not-congruence',
      note: 'قائم‌الزاویه بودن به‌تنهایی هم‌نهشتی نمی‌دهد.',
    },
  ],
  correct: 0,
  solution: 'زاویه‌های برابر → تشابه. برای هم‌نهشتی باید حداقل یک طول هم برابر باشد.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g3-03',
  topic: 'geo-congruence',
  prompt: 'در دو مثلث قائم‌الزاویه، وتر و یک زاویهٔ تند برابرند. با کدام حالت هم‌نهشت‌اند؟',
  options: [
    { text: 'وتر و زاویهٔ تند (و‌ز)' },
    { text: 'وتر و ضلع (و‌ض)', tag: 'sas-angle-not-between', note: 'اینجا ضلع برابر نداریم؛ زاویهٔ تند داده شده.' },
    { text: 'سه زاویه (ز‌ز‌ز)', tag: 'aaa-is-not-congruence', note: 'این حالت هم‌نهشتی نیست.' },
    { text: 'دو ضلع و زاویهٔ روبه‌رو (ض‌ض‌ز)', tag: 'ssa-not-valid', note: 'این حالت به‌طور کلی معتبر نیست.' },
  ],
  correct: 0,
  solution: 'حالت و‌ز مخصوص مثلث قائم‌الزاویه است: وتر و یک زاویهٔ تند.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g3-04',
  topic: 'geo-congruence',
  prompt: 'اگر $△ABC ≅ △PQR$، کدام برابری درست است؟',
  options: [
    { text: '∠A = ∠P' },
    { text: 'AB = QR', tag: 'congruence-order-wrong', note: 'ترتیب می‌گوید AB با PQ متناظر است، نه QR.' },
    { text: 'BC = PQ', tag: 'congruence-order-wrong', note: 'BC با QR متناظر است.' },
    { text: '∠C = ∠Q', tag: 'congruence-order-wrong', note: 'C با R متناظر است.' },
  ],
  correct: 0,
  solution: 'ترتیب رأس‌ها: A↔P، B↔Q، C↔R. پس ∠A = ∠P.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g3-05',
  topic: 'geo-congruence',
  prompt: 'دو مثلث $ABD$ و $ACD$ ضلع $AD$ را مشترک دارند، $AB = AC$ و $∠BAD = ∠CAD$. با کدام حالت هم‌نهشت‌اند؟',
  options: [
    { text: 'ض‌ز‌ض' },
    {
      text: 'ض‌ض‌ض',
      tag: 'sas-angle-not-between',
      note: 'فقط دو ضلع برابر داریم (AB=AC و AD مشترک)؛ ضلع سوم برابر بودنش را نمی‌دانیم.',
    },
    { text: 'ز‌ض‌ز', tag: 'sas-angle-not-between', note: 'یک زاویه و دو ضلع داریم، نه دو زاویه.' },
    { text: 'و‌ض', tag: 'sas-angle-not-between', note: 'مثلث قائم‌الزاویه بودن ثابت نشده.' },
  ],
  correct: 0,
  solution: 'دو ضلع (AB=AC، AD مشترک) و زاویهٔ بینشان در رأس A؛ پس ض‌ز‌ض.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g3-06',
  topic: 'geo-congruence',
  prompt: 'چرا «دو ضلع و زاویهٔ روبه‌روی یکی از آن‌ها» حالت هم‌نهشتی نیست؟',
  options: [
    { text: 'چون می‌تواند دو مثلث متفاوت بسازد.' },
    {
      text: 'چون اندازه‌گیری زاویه سخت است.',
      tag: 'ssa-not-valid',
      note: 'سختی اندازه‌گیری ربطی به اعتبار ریاضی حالت ندارد.',
    },
    { text: 'چون زاویه همیشه ۹۰ است.', tag: 'ssa-not-valid', note: 'چنین شرطی وجود ندارد.' },
    {
      text: 'چون در این حالت ضلع‌ها برابر نمی‌شوند.',
      tag: 'ssa-not-valid',
      note: 'ضلع‌ها برابرند؛ مسئله یکتایی شکل است.',
    },
  ],
  correct: 0,
  solution: 'با دو ضلع و زاویهٔ غیربین، دو مثلث مختلف ممکن است؛ پس حالت معتبر نیست.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g3-07',
  topic: 'geo-congruence',
  prompt: 'دو مثلث قائم‌الزاویه وتر برابر و یک ضلع قائمهٔ برابر دارند. با کدام حالت هم‌نهشت‌اند؟',
  options: [
    { text: 'و‌ض' },
    {
      text: 'ز‌ض‌ز',
      tag: 'sas-angle-not-between',
      note: 'دو زاویهٔ برابر در دست نداریم؛ یک زاویهٔ قائمه و ضلع‌ها داریم.',
    },
    { text: 'ز‌ز‌ز', tag: 'aaa-is-not-congruence', note: 'این حالت هم‌نهشتی نیست، فقط شباهت.' },
    {
      text: 'ز‌ض‌ز با همان زاویهٔ ۹۰ درجه',
      tag: 'ssa-not-valid',
      note: 'برای ز‌ض‌ز دو زاویهٔ برابر لازم است؛ اینجا فقط زاویهٔ ۹۰ درجه را داریم.',
    },
  ],
  correct: 0,
  solution: 'حالت وتر و ضلع (و‌ض) مخصوص مثلث قائم‌الزاویه است.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g3-08',
  topic: 'geo-congruence',
  prompt: 'اگر دو مثلث هم‌نهشت باشند، کدام جمله درست است؟',
  options: [
    { text: 'همهٔ اجزای متناظرشان برابر است.' },
    {
      text: 'فقط زاویه‌هایشان برابر است.',
      tag: 'congruence-order-wrong',
      note: 'هم‌نهشتی هم ضلع‌ها و هم زاویه‌ها را برابر می‌کند.',
    },
    {
      text: 'فقط مساوی بودن مساحتشان نتیجه می‌شود.',
      tag: 'congruence-order-wrong',
      note: 'مساحت برابر نتیجهٔ ضعیف‌تری است؛ هم‌نهشتی بیشتر می‌دهد.',
    },
    {
      text: 'هیچ نتیجه‌ای دربارهٔ ضلع‌ها نمی‌دهد.',
      tag: 'congruence-order-wrong',
      note: 'تعریف هم‌نهشتی برابری همهٔ اجزای متناظر است.',
    },
  ],
  correct: 0,
  solution: 'هم‌نهشتی یعنی تمام اجزای متناظر برابر؛ همین منبع بیشتر نتیجه‌گیری‌هاست.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g3-09',
  topic: 'geo-congruence',
  prompt: 'در مثلث $ABC$، $AB = AC$ و $∠B = 70°$. زاویهٔ $A$ چند درجه است؟',
  options: [
    { text: '۴۰' },
    { text: '۷۰', tag: 'converse-confusion', note: 'زاویه‌های B و C برابرند؛ A سومین زاویه است.' },
    { text: '۱۱۰', tag: 'converse-confusion', note: '۱۱۰ زاویهٔ خارجی در A است.' },
    { text: '۵۵', tag: 'converse-confusion', note: '۵۵ از نصف‌کردن ۱۱۰ درمی‌آید، ولی زاویه‌ها را نصف نمی‌کنیم.' },
  ],
  correct: 0,
  solution: '$∠C = ∠B = 70°$ (متساوی‌الساقین)، پس $∠A = 180 − 140 = 40$.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g3-10',
  topic: 'geo-congruence',
  prompt: 'برای نوشتن هم‌نهشتی دو مثلث، ترتیب حرف‌ها چه اهمیتی دارد؟',
  options: [
    { text: 'رأس‌های متناظر باید به همان ترتیب بیایند تا نتیجه‌گیری درست باشد.' },
    {
      text: 'هیچ اهمیتی ندارد؛ هر ترتیبی درست است.',
      tag: 'congruence-order-wrong',
      note: 'ترتیب نامناسب، برابری اجزای بی‌ربط را نتیجه می‌دهد.',
    },
    { text: 'فقط حرف اول مهم است.', tag: 'congruence-order-wrong', note: 'هر سه جفت باید متناظر باشند.' },
    {
      text: 'ترتیب فقط برای زیبایی نوشتار است.',
      tag: 'congruence-order-wrong',
      note: 'ترتیب، اطلاعات ریاضی حمل می‌کند.',
    },
  ],
  correct: 0,
  solution: 'ترتیب، نگاشت رأس‌ها را تعیین می‌کند و از آن، برابری ضلع‌ها و زاویه‌های متناظر می‌آید.',
  difficulty: 'متوسط',
  level: 'mid',
})

/* ═══════════════ ۴) حل مسئله در هندسه ═══════════════ */

q({
  id: 'q-g4-01',
  topic: 'geo-problem-solving',
  prompt: 'در دایره‌ای به مرکز $O$، نقطه‌های $A$ و $B$ روی دایره‌اند. رابطهٔ $OA$ و $OB$ چیست؟',
  options: [
    { text: '$OA = OB$' },
    { text: '$OA > OB$', tag: 'ratio-not-similarity', note: 'هر دو شعاع یک دایره‌اند و همیشه برابرند.' },
    { text: '$OA < OB$', tag: 'ratio-not-similarity', note: 'شعاع‌های یک دایره طول یکسان دارند.' },
    {
      text: 'بستگی به جای A و B دارد',
      tag: 'ratio-not-similarity',
      note: 'جای نقطه روی دایره، فاصله از مرکز را عوض نمی‌کند.',
    },
  ],
  correct: 0,
  solution: 'هر دو شعاع همان دایره‌اند؛ پس برابرند و مثلث OAB متساوی‌الساقین است.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g4-02',
  topic: 'geo-problem-solving',
  prompt: 'در مثلث $ABC$، $AD$ میانهٔ وارد بر ضلع $BC$ است. کدام برابری از این فرض می‌آید؟',
  options: [
    { text: '$BD = DC$' },
    { text: '$AB = AC$', tag: 'converse-confusion', note: 'میانه بودن، متساوی‌الساقین بودن را نتیجه نمی‌دهد.' },
    { text: '$∠B = ∠C$', tag: 'converse-confusion', note: 'این نتیجهٔ متساوی‌الساقین است، نه میانه.' },
    { text: '$AD = BC$', tag: 'converse-confusion', note: 'میانه طول مشخصی نسبت به ضلع ندارد.' },
  ],
  correct: 0,
  solution: 'میانه ضلع مقابل را نصف می‌کند؛ همین تنها نتیجهٔ مستقیم است.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g4-03',
  topic: 'geo-problem-solving',
  prompt: 'برای اثبات «خطی که از مرکز دایره بر وتر عمود شود، وتر را نصف می‌کند»، کدام حالت هم‌نهشتی به کار می‌رود؟',
  options: [
    { text: 'وتر و یک ضلع (و‌ض)' },
    {
      text: 'ض‌ض‌ض',
      tag: 'sas-angle-not-between',
      note: 'ضلع سوم (نصف وتر) همان چیزی است که باید اثبات شود؛ نمی‌توان از آن استفاده کرد.',
    },
    { text: 'ز‌ض‌ز', tag: 'sas-angle-not-between', note: 'دو زاویهٔ برابر در دست نداریم.' },
    { text: 'ز‌ز‌ز', tag: 'aaa-is-not-congruence', note: 'این حالت هم‌نهشتی نیست.' },
  ],
  correct: 0,
  solution: 'دو مثلث قائم‌الزاویه‌اند، وترشان شعاع برابر است و یک ضلع مشترک دارند؛ حالت و‌ض.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g4-04',
  topic: 'geo-problem-solving',
  prompt: 'اگر در مثلث $ABC$، $AD$ هم میانه و هم ارتفاع باشد، چه نتیجه‌ای می‌گیریم؟',
  options: [
    { text: '$AB = AC$' },
    {
      text: 'مثلث متساوی‌الاضلاع است.',
      tag: 'converse-confusion',
      note: 'از میانه و ارتفاع فقط دو ضلع برابر می‌شود، نه سه ضلع.',
    },
    { text: '$∠A = 90°$', tag: 'converse-confusion', note: 'هیچ دلیلی برای قائمه بودن A نیست.' },
    {
      text: 'هیچ نتیجه‌ای نمی‌شود گرفت.',
      tag: 'converse-confusion',
      note: 'هم‌نهشتی دو مثلث ABD و ACD نتیجهٔ روشنی می‌دهد.',
    },
  ],
  correct: 0,
  solution: '$BD = DC$ (میانه)، $∠ADB = ∠ADC = 90°$ (ارتفاع) و $AD$ مشترک → ض‌ز‌ض → $AB = AC$.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g4-05',
  topic: 'geo-problem-solving',
  prompt: 'در مثلث متساوی‌الساقین $AB = AC$، میانهٔ $AM$ وارد بر قاعده است. کدام جمله اثبات‌شدنی است؟',
  options: [
    { text: '$AM$ بر $BC$ عمود است.' },
    { text: 'مثلث متساوی‌الاضلاع است.', tag: 'converse-confusion', note: 'برابری دو ضلع، سومی را برابر نمی‌کند.' },
    { text: '$∠B = 2∠C$', tag: 'converse-confusion', note: 'در متساوی‌الساقین ∠B و ∠C برابرند، نه دو برابر.' },
    { text: '$AM = BC$', tag: 'converse-confusion', note: 'نسبت میانه به قاعده ثابت نیست.' },
  ],
  correct: 0,
  solution: 'دو مثلث ABM و ACM با ض‌ض‌ض هم‌نهشت‌اند؛ زاویه‌های کنار M برابر و مکمل‌اند، پس هر یک ۹۰ درجه.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g4-06',
  topic: 'geo-problem-solving',
  prompt: 'برای حل یک مسئلهٔ هندسی، اولین کار مناسب کدام است؟',
  options: [
    { text: 'علامت زدن فرض‌ها روی شکل.' },
    { text: 'نوشتن جواب حدسی.', tag: 'proof-assumes-goal', note: 'حدس بدون دلیل، حل نیست.' },
    {
      text: 'رسم خط کمکی دلخواه.',
      tag: 'proof-assumes-goal',
      note: 'خط کمکی باید از داده‌ها یا از ساختار مسئله بیاید.',
    },
    {
      text: 'جست‌وجوی جواب در اینترنت.',
      tag: 'proof-assumes-goal',
      note: 'این کار استدلال نمی‌سازد و در آزمون هم ممکن نیست.',
    },
  ],
  correct: 0,
  solution: 'اول داده‌ها را ببین: تیک برای ضلع‌های برابر، کمان برای زاویه‌های برابر. بعد سراغ حکم برو.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g4-07',
  figure: {
    alt: 'دو مثلث ABD و CBD که ضلع BD را مشترک دارند، با AB=CB و AD=CD.',
    shapes: [
      { kind: 'segment', from: { x: 160, y: 40 }, to: { x: 60, y: 110 } },
      { kind: 'segment', from: { x: 60, y: 110 }, to: { x: 160, y: 180 } },
      { kind: 'segment', from: { x: 160, y: 180 }, to: { x: 160, y: 40 }, dashed: true, tone: 'accent' },
      { kind: 'segment', from: { x: 160, y: 40 }, to: { x: 260, y: 110 } },
      { kind: 'segment', from: { x: 260, y: 110 }, to: { x: 160, y: 180 } },
      { kind: 'tick', from: { x: 160, y: 40 }, to: { x: 60, y: 110 }, count: 1 },
      { kind: 'tick', from: { x: 160, y: 40 }, to: { x: 260, y: 110 }, count: 1 },
      { kind: 'tick', from: { x: 60, y: 110 }, to: { x: 160, y: 180 }, count: 2 },
      { kind: 'tick', from: { x: 260, y: 110 }, to: { x: 160, y: 180 }, count: 2 },
      { kind: 'label', at: { x: 160, y: 40 }, dy: -8, text: 'B' },
      { kind: 'label', at: { x: 60, y: 110 }, dx: -12, text: 'A' },
      { kind: 'label', at: { x: 260, y: 110 }, dx: 12, text: 'C' },
      { kind: 'label', at: { x: 160, y: 180 }, dy: 16, text: 'D' },
    ],
  },
  topic: 'geo-problem-solving',
  prompt: 'دو مثلث $ABD$ و $CBD$ ضلع $BD$ را مشترک دارند و $AB = CB$ و $AD = CD$. کدام نتیجه درست است؟',
  options: [
    { text: '$∠A = ∠C$' },
    { text: '$∠A = ∠B$', tag: 'congruence-order-wrong', note: 'A و B متناظر نیستند؛ A با C متناظر است.' },
    { text: '$AD = BD$', tag: 'congruence-order-wrong', note: 'از هم‌نهشتی چنین برابری درنمی‌آید.' },
    {
      text: 'هیچ نتیجه‌ای نمی‌شود گرفت.',
      tag: 'congruence-order-wrong',
      note: 'سه ضلع برابرند؛ هم‌نهشتی نتیجه می‌شود.',
    },
  ],
  correct: 0,
  solution: 'با ض‌ض‌ض، دو مثلث هم‌نهشت‌اند؛ در ترتیب ABD و CBD، رأس A با C متناظر است، پس ∠A = ∠C.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g4-08',
  figure: {
    alt: 'دایره به مرکز O و وتر AB؛ پاره‌خط OH بر وتر عمود است و H وسط وتر است.',
    shapes: [
      { kind: 'circle', center: { x: 160, y: 105 }, radius: 85 },
      { kind: 'segment', from: { x: 90, y: 150 }, to: { x: 230, y: 150 } },
      { kind: 'segment', from: { x: 160, y: 105 }, to: { x: 160, y: 150 }, dashed: true, tone: 'accent' },
      { kind: 'segment', from: { x: 160, y: 105 }, to: { x: 230, y: 150 }, dashed: true, tone: 'muted' },
      { kind: 'right-angle', at: { x: 160, y: 150 }, arm1: { x: 160, y: 105 }, arm2: { x: 90, y: 150 } },
      { kind: 'label', at: { x: 160, y: 105 }, dx: -12, text: 'O' },
      { kind: 'label', at: { x: 90, y: 150 }, dx: -10, text: 'A' },
      { kind: 'label', at: { x: 230, y: 150 }, dx: 10, text: 'B' },
      { kind: 'label', at: { x: 160, y: 150 }, dx: 12, dy: 14, text: 'H' },
    ],
  },
  topic: 'geo-problem-solving',
  prompt: 'در دایره‌ای به مرکز $O$، پاره‌خط $OH$ بر وتر $AB$ عمود است. اگر شعاع ۱۳ و $OH = ۵$ باشد، طول $AH$ چند است؟',
  options: [
    { text: '۱۲' },
    { text: '۸', tag: 'ratio-not-similarity', note: '۸ از ۱۳−۵ می‌آید؛ ولی این‌جا رابطهٔ فیثاغورس است نه تفریق.' },
    { text: '۱۸', tag: 'ratio-not-similarity', note: 'جمع شعاع و فاصله، طول نیم‌وتر نیست.' },
    { text: '۲۴', tag: 'ratio-not-similarity', note: '۲۴ طول کل وتر است، نه نیمهٔ آن.' },
  ],
  correct: 0,
  solution: 'مثلث $OHA$ قائم‌الزاویه است: $AH = √{13² − 5²} = √{169 − 25} = √{144} = 12$.',
  difficulty: 'سخت',
  level: 'advanced',
})

/* ═══════════════ ۵) شکل‌های متشابه ═══════════════ */

q({
  id: 'q-g5-01',
  topic: 'geo-similarity',
  prompt: 'دو شکل متشابه با نسبت اضلاع ۲. نسبت محیط‌ها چقدر است؟',
  options: [
    { text: '۲' },
    { text: '۴', tag: 'ratio-not-similarity', note: '۴ نسبت مساحت‌هاست، نه محیط‌ها.' },
    { text: '۸', tag: 'ratio-not-similarity', note: '۸ از توان سوم نسبت می‌آید و این‌جا کاربرد ندارد.' },
    { text: '۱', tag: 'ratio-not-similarity', note: 'نسبت ۱ یعنی هم‌نهشتی، که این‌جا برقرار نیست.' },
  ],
  correct: 0,
  solution: 'محیط یک بعدی است؛ با همان نسبت اضلاع تغییر می‌کند.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g5-02',
  topic: 'geo-similarity',
  prompt: 'دو شکل متشابه با نسبت اضلاع ۳. نسبت مساحت‌ها چقدر است؟',
  options: [
    { text: '۹' },
    { text: '۳', tag: 'ratio-not-similarity', note: '۳ نسبت طول‌هاست، نه مساحت.' },
    { text: '۶', tag: 'ratio-not-similarity', note: '۶ از ۲×۳ درمی‌آید؛ رابطهٔ درست توان دوم است.' },
    { text: '۲۷', tag: 'ratio-not-similarity', note: '۲۷ نسبت حجم‌هاست، نه مساحت.' },
  ],
  correct: 0,
  solution: 'مساحت دو بعدی است: $3² = 9$.',
  difficulty: 'آسان',
  level: 'basic',
})

q({
  id: 'q-g5-03',
  topic: 'geo-similarity',
  prompt: 'کدام جمله همیشه درست است؟',
  options: [
    { text: 'هر دو شکل هم‌نهشت، متشابه‌اند.' },
    { text: 'هر دو شکل متشابه، هم‌نهشت‌اند.', tag: 'ratio-not-similarity', note: 'تشابه با نسبت ۲ هم‌نهشتی نیست.' },
    { text: 'تشابه یعنی مساحت‌ها برابرند.', tag: 'ratio-not-similarity', note: 'مساحت‌های برابر لزوماً هم‌شکل نیستند.' },
    {
      text: 'هم‌نهشتی ربطی به تشابه ندارد.',
      tag: 'ratio-not-similarity',
      note: 'هم‌نهشتی حالت خاص تشابه با نسبت ۱ است.',
    },
  ],
  correct: 0,
  solution: 'هم‌نهشتی یعنی زاویه‌ها برابر و نسبت اضلاع ۱؛ پس شرط تشابه را دارد.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g5-04',
  topic: 'geo-similarity',
  prompt: 'خطی موازی قاعده در نیمهٔ ارتفاع مثلث رسم شده است. مساحت مثلث کوچک چه کسری از مساحت اصلی است؟',
  options: [
    { text: '$1/4$' },
    { text: '$1/2$', tag: 'ratio-not-similarity', note: 'نسبت طول ۱/۲ است، ولی مساحت با مربع آن تغییر می‌کند.' },
    { text: '$1/3$', tag: 'ratio-not-similarity', note: 'این کسر از رابطهٔ تشابه درنمی‌آید.' },
    { text: '$1/8$', tag: 'ratio-not-similarity', note: '۱/۸ از توان سوم می‌آید که این‌جا معنا ندارد.' },
  ],
  correct: 0,
  solution: 'نسبت تشابه $1/2$ است؛ نسبت مساحت $(1/2)² = 1/4$.',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g5-05',
  topic: 'geo-similarity',
  prompt: 'دو مثلث متشابه‌اند و نسبت اضلاع ۳ است. اگر محیط کوچک ۱۲ باشد، محیط بزرگ چند است؟',
  options: [
    { text: '۳۶' },
    { text: '۱۰۸', tag: 'ratio-not-similarity', note: '۱۰۸ از $12 × 9$ درآمده؛ ۹ نسبت مساحت است.' },
    { text: '۲۴', tag: 'ratio-not-similarity', note: '۲۴ از نسبت دیگری درآمده، نه ۳.' },
    { text: '۱۲', tag: 'ratio-not-similarity', note: 'محیط‌ها با نسبت ۱ برابر نیستند.' },
  ],
  correct: 0,
  solution: 'محیط با نسبت اضلاع تغییر می‌کند: $12 × 3 = 36$.',
  difficulty: 'سخت',
  level: 'advanced',
})

q({
  id: 'q-g5-06',
  topic: 'geo-similarity',
  prompt: 'دو مثلث با دو زاویهٔ برابر چه رابطه‌ای دارند؟',
  options: [
    { text: 'متشابه‌اند.' },
    { text: 'هم‌نهشت‌اند.', tag: 'aaa-is-not-congruence', note: 'برابری زاویه‌ها اندازه را تعیین نمی‌کند.' },
    { text: 'هیچ رابطه‌ای ندارند.', tag: 'aaa-is-not-congruence', note: 'زاویه‌های برابر یعنی متشابه‌اند.' },
    { text: 'مساحت‌هایشان برابر است.', tag: 'ratio-not-similarity', note: 'مساحت در تشابه با مربع نسبت تغییر می‌کند.' },
  ],
  correct: 0,
  solution: 'دو زاویهٔ برابر کافی است؛ زاویهٔ سوم هم خودکار برابر می‌شود (جمع ۱۸۰).',
  difficulty: 'متوسط',
  level: 'mid',
})

q({
  id: 'q-g5-07',
  topic: 'geo-similarity',
  prompt: 'دو مثلث متشابه‌اند و نسبت اضلاع ۱/۲. اگر مساحت بزرگ ۸۰ باشد، مساحت کوچک چند است؟',
  options: [
    { text: '۲۰' },
    { text: '۴۰', tag: 'ratio-not-similarity', note: '۴۰ از نسبت ۱/۲ درآمده، ولی مساحت با مربع نسبت تغییر می‌کند.' },
    { text: '۱۰', tag: 'ratio-not-similarity', note: '۱۰ از نسبت ۱/۸ درآمده که مربوط به حجم است.' },
    { text: '۱۶۰', tag: 'ratio-not-similarity', note: 'کوچک نمی‌تواند بزرگ‌تر از بزرگ باشد.' },
  ],
  correct: 0,
  solution: 'نسبت مساحت‌ها $(1/2)² = 1/4$؛ پس $80 × 1/4 = 20$.',
  difficulty: 'سخت',
  level: 'advanced',
})

/* ═══════════════ خروجی ═══════════════ */

export const geometryQuestions: Question[] = RAW.map((d) => {
  const choices = d.options.map((o) => o.text)
  const wrongNotes = d.options
    .map((o, i) => ({ i, o }))
    .filter(({ i }) => i !== d.correct)
    .map(({ o }) => ({ tag: o.tag ?? 'no-error-just-guess', note: o.note ?? '' }))
  return {
    id: d.id,
    topic: d.topic,
    prompt: d.prompt,
    choices,
    correct: d.correct,
    solution: d.solution,
    wrongNotes,
    difficulty: d.difficulty,
    level: d.level,
    figure: d.figure,
  }
})

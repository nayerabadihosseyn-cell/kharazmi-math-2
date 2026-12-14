import type { Question, TopicId } from './types'

/**
 * ─────────────────── سؤال‌های سطح متوسط و پیشرفته ───────────────────
 * درس‌نامه از یک سطح به سه سطح رفت؛ این فایل همان کار را برای تمرین
 * می‌کند تا سطح فقط چیزی برای خواندن نباشد.
 *
 * هر سؤال مثل بقیهٔ بانک است: هر گزینهٔ نادرست یک برچسب خطای واقعی
 * دارد و توضیحی که می‌گوید چرا آن گزینه غلط است.
 *
 * سطح‌ها:
 *   mid      — همان مفهوم، با یک گام محاسباتی یا یک پیچ در صورت سؤال
 *   advanced — ترکیب دو مهارت، یا حالتی که فقط با استدلال درست حل می‌شود
 *
 * هیچ سؤالی بدون بازبینی حساب اضافه نشده است.
 * ──────────────────────────────────────────────────────────────────
 */

type Draft = {
  id: string
  topic: TopicId
  prompt: string
  choices: string[]
  correct: number
  solution: string
  /** به ترتیب گزینه‌های نادرست */
  wrong: { tag: Question['wrongNotes'][number]['tag']; note: string }[]
  difficulty: Question['difficulty']
  level: 'mid' | 'advanced'
}

const RAW: Draft[] = [
  /* ═══════════ معرفی مجموعه ═══════════ */
  {
    id: 'q-s1-09',
    topic: 'sets-intro',
    prompt: 'مجموعهٔ ${ x ∈ N | 3 ≤ x < 8 }$ با روش فهرست کدام است؟',
    choices: ['${3, 4, 5, 6, 7}$', '${4, 5, 6, 7}$', '${3, 4, 5, 6, 7, 8}$', '${3, 5, 7}$'],
    correct: 0,
    solution: 'شرط $3 ≤ x$ شامل ۳ و شرط $x < 8$ به معنی «تا ۷» است. پس ۳، ۴، ۵، ۶ و ۷.',
    wrong: [
      { tag: 'list-vs-condition', note: '۳ هم در شرط صدق می‌کند؛ علامت ≤ یعنی خود ۳ هم عضو است.' },
      { tag: 'list-vs-condition', note: '۸ در شرط صدق نمی‌کند؛ ‎x < 8‎ به معنی حذف ۸ است.' },
      { tag: 'list-vs-condition', note: 'شرط در این سؤال «فرد بودن» نیست؛ همهٔ عددهای طبیعی بازه عضو هستند.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },
  {
    id: 'q-s1-10',
    topic: 'sets-intro',
    prompt: 'مجموعهٔ ${ a, b, c, d }$ چند زیرمجموعه با دقیقاً دو عضو دارد؟',
    choices: ['۴', '۶', '۸', '۱۶'],
    correct: 1,
    solution: 'باید دو عضو از چهار عضو را انتخاب کنیم: ab، ac، ad، bc، bd، cd — شش زیرمجموعه.',
    wrong: [
      { tag: 'member-vs-subset', note: '۴ تعداد انتخاب‌های یک‌عضوی است، نه دو عضوی.' },
      { tag: 'member-vs-subset', note: '۸ تعداد همهٔ انتخاب‌های سه‌عضوی و یک‌عضوی با هم است.' },
      { tag: 'member-vs-subset', note: '۱۶ تعداد همهٔ زیرمجموعه‌ها است (‎۲⁴‎)، نه فقط دو عضوی‌ها.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },

  /* ═══════════ عملیات روی مجموعه‌ها ═══════════ */
  {
    id: 'q-s2-09',
    topic: 'sets-ops',
    prompt: 'با $A = {1, 2, 3}$ و $B = {2, 3, 4}$ و $C = {3, 4, 5}$، حاصل $(A ∪ B) ∩ C$ کدام است؟',
    choices: ['${3, 4}$', '${1, 2, 3, 4, 5}$', '${3}$', '${4, 5}$'],
    correct: 0,
    solution: 'اول اجتماع: $A ∪ B = {1, 2, 3, 4}$. بعد اشتراک با C: عضوهای ۳ و ۴ در C هم هستند.',
    wrong: [
      { tag: 'swapped-intersection-union', note: 'این اجتماع همهٔ سه مجموعه است؛ پرانتز یعنی اول اجتماع، بعد اشتراک.' },
      { tag: 'swapped-intersection-union', note: 'این اشتراک هر سه مجموعه است؛ آنچه پرسیده شده عمل دوتایی است.' },
      {
        tag: 'swapped-intersection-union',
        note: '۴ و ۵ در A نیستند؛ فقط عضوهایی وارد می‌شوند که در اجتماع A و B باشند.',
      },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },
  {
    id: 'q-s2-10',
    topic: 'sets-ops',
    prompt: 'اگر $A ⊆ B$ باشد، کدام رابطه همیشه درست است؟',
    choices: ['$A ∪ B = B$', '$A ∩ B = B$', '$A − B = A$', '$A = B$'],
    correct: 0,
    solution: 'وقتی همهٔ اعضای A در B هستند، اجتماعشان چیزی به B اضافه نمی‌کند: $A ∪ B = B$.',
    wrong: [
      { tag: 'swapped-intersection-union', note: 'اشتراک می‌شود $A$، نه $B$؛ زیرمجموعه کوچک‌تر است.' },
      { tag: 'subtraction-order', note: 'اگر عضوی از A بیرون B نباشد، تفاضل تهی می‌شود، نه A.' },
      { tag: 'member-vs-subset', note: 'زیرمجموعه بودن با برابر بودن یکی نیست؛ A می‌تواند کوچک‌تر باشد.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },

  /* ═══════════ اصل شمول ═══════════ */
  {
    id: 'q-s3-09',
    topic: 'inclusion-exclusion',
    prompt: 'اگر $|A| = 14$ ، $|B| = 11$ و $|A ∪ B| = 20$ باشد، $|A ∩ B|$ چند است؟',
    choices: ['۵', '۲۵', '۶', '۹'],
    correct: 0,
    solution: '$|A ∩ B| = 14 + 11 − 20 = 5$.',
    wrong: [
      { tag: 'no-subtraction-in-inclusion', note: '۲۵ جمع دو مجموعه است؛ اجتماع هم داده شده و باید کم شود.' },
      { tag: 'no-subtraction-in-inclusion', note: '۶ از ۲۰−۱۴ درمی‌آید و به رابطهٔ درست وصل نیست.' },
      { tag: 'count-from-wrong-total', note: '۹ از ۲۰−۱۱ درمی‌آید، جای کم‌کردن از جمع.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },
  {
    id: 'q-s3-10',
    topic: 'inclusion-exclusion',
    prompt: 'در کلاسی ۴۰ نفرند؛ ۲۵ نفر ورزش می‌کنند، ۲۰ نفر موسیقی و ۱۰ نفر هیچ‌کدام. چند نفر هر دو را انجام می‌دهند؟',
    choices: ['۱۵', '۵', '۱۰', '۴۵'],
    correct: 0,
    solution: 'اول «دست‌کم یکی» را حساب می‌کنیم: $40 − 10 = 30$. بعد $|A ∩ B| = 25 + 20 − 30 = 15$.',
    wrong: [
      {
        tag: 'count-from-wrong-total',
        note: '۵ از کم‌کردن ۱۰ به‌جای ۳۰ درمی‌آید؛ ۱۰ تعداد کسانی است که هیچ‌کدام را ندارند.',
      },
      { tag: 'no-subtraction-in-inclusion', note: '۱۰ دادهٔ صورت سؤال است، نه اشتراک.' },
      { tag: 'no-subtraction-in-inclusion', note: '۴۵ جمع ساده است و از ۴۰ نفر کلاس بیشتر می‌شود — نشانهٔ خطا.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },

  /* ═══════════ گویا و گنگ ═══════════ */
  {
    id: 'q-r1-10',
    topic: 'real-irrational',
    prompt: '$0.8overline{3}$ برابر کدام کسر است؟',
    choices: ['$5/6$', '$8/3$', '$83/100$', '$5/9$'],
    correct: 0,
    solution:
      '۰٫۸۳۳۳… را به دو بخش بشکن: $0.8 + 0.0333…$‎. اولی $4/5$ است و دومی $1/30$ (چون $0.0333… = 1/30$). حاصل $4/5 + 1/30 = 24/30 + 1/30 = 25/30 = 5/6$.',
    wrong: [
      { tag: 'decimal-place-value', note: '$8/3 ≈ 2.67$ است، نه یک عدد کوچک‌تر از ۱.' },
      { tag: 'decimal-place-value', note: '$83/100 = 0.83$ است و رقم تکرارشوندهٔ سوم به بعد را ندارد.' },
      { tag: 'rational-not-repeating', note: '$5/9 = 0.555…$ است؛ رقم تکرارشونده ۳ است نه ۵.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },
  {
    id: 'q-r1-11',
    topic: 'real-irrational',
    prompt: 'کدام عدد بین ۲ و ۳ است؟',
    choices: ['$√5$', '$√{12}$', '$√{4}$', '$√{16}$'],
    correct: 0,
    solution:
      '$√4 = 2$ و $√9 = 3$، پس هر عددی که زیر رادیکالش بین ۴ و ۹ باشد، ریشه‌اش بین ۲ و ۳ است. ۵ در این بازه است.',
    wrong: [
      { tag: 'rational-not-repeating', note: '$√{12} > √9 = 3$ است، پس از ۳ بزرگ‌تر است.' },
      { tag: 'rational-not-repeating', note: '$√4$ دقیقاً ۲ است؛ «بین ۲ و ۳» یعنی به هر دو سر نزدیک نباشد.' },
      { tag: 'rational-not-repeating', note: '$√{16} = 4$ است، بیرون بازه.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },

  /* ═══════════ رادیکال ═══════════ */
  {
    id: 'q-r2-10',
    topic: 'real-radicals',
    prompt: '$√{18} + √{8} − √{2}$ چند است؟',
    choices: ['$4√2$', '$√{24}$', '$5√2$', '$3√2$'],
    correct: 0,
    solution: '$√{18} = 3√2$ و $√8 = 2√2$؛ پس $3 + 2 − 1 = 4$ و حاصل $4√2$.',
    wrong: [
      { tag: 'root-of-sum', note: 'رادیکال روی جمع و تفریق پخش نمی‌شود؛ $√(18+8−2) = √{24}$ پاسخ نیست.' },
      { tag: 'radical-add-wrong', note: 'ضریب $√2$ را جا انداخته‌اید؛ خودش هم یک $1√2$ است.' },
      { tag: 'radical-add-wrong', note: 'تفریق را جمع گرفته‌اید: $3 + 2 + 1 = 6$، نه ۳.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },
  {
    id: 'q-r2-11',
    topic: 'real-radicals',
    prompt: '$1/(√3 + 1)$ گویاسازی‌شده کدام است؟',
    choices: ['$(√3 − 1)/2$', '$√3 − 1$', '$(√3 + 1)/2$', '$1/(√3 − 1)$'],
    correct: 0,
    solution: 'ضرب در مزدوج: $(√3 − 1)/((√3+1)(√3−1)) = (√3 − 1)/(3 − 1) = (√3 − 1)/2$.',
    wrong: [
      { tag: 'rationalize-numerator-only', note: 'مخرج $(3−1) = 2$ است؛ حذف آن مقدار کسر را عوض می‌کند.' },
      { tag: 'rationalize-numerator-only', note: 'علامت وسط مزدوج باید عوض شود؛ جمع را نگه داشته‌اید.' },
      { tag: 'rationalize-numerator-only', note: 'این با عبارت اصلی برابر نیست؛ فقط علامت مخرج را عوض کرده‌اید.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },

  /* ═══════════ قدر مطلق ═══════════ */
  {
    id: 'q-r3-09',
    topic: 'real-absolute',
    prompt: 'حل معادلهٔ $|2x − 1| = 7$ کدام است؟',
    choices: ['$x = 4$ یا $x = −3$', '$x = 4$ فقط', '$x = 3$ یا $x = −4$', '$x = 6$ یا $x = −8$'],
    correct: 0,
    solution: 'دو حالت: $2x − 1 = 7$ پس $x = 4$؛ یا $2x − 1 = −7$ پس $x = −3$.',
    wrong: [
      { tag: 'absolute-ignore-negative', note: 'حالت منفی را جا انداخته‌اید؛ $|2(−3) − 1| = 7$ هم درست است.' },
      { tag: 'absolute-ignore-negative', note: 'علامت‌ها جابه‌جا شده‌اند؛ بازبینی: $|2(3) − 1| = 5$، نه ۷.' },
      { tag: 'absolute-ignore-negative', note: 'جواب‌ها را قبل از تقسیم بر ۲ نوشته‌اید؛ $2x = 8$ یعنی $x = 4$.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },
  {
    id: 'q-r3-10',
    topic: 'real-absolute',
    prompt: 'چند عدد صحیح در شرط $|x| ≤ 3$ صدق می‌کند؟',
    choices: ['۷', '۶', '۳', 'بی‌شمار'],
    correct: 0,
    solution: 'شرط یعنی فاصله از صفر حداکثر ۳ است: ‎−3, −2, −1, 0, 1, 2, 3‎ — هفت عدد.',
    wrong: [
      { tag: 'absolute-ignore-negative', note: 'فقط جواب‌های مثبت را شمرده‌اید؛ منفی‌ها هم در شرط صدق می‌کنند.' },
      { tag: 'absolute-ignore-negative', note: 'صفر را جا انداخته‌اید؛ ‎|0| = 0 ≤ 3‎ پس عضو است.' },
      { tag: 'absolute-ignore-negative', note: 'شرط کراندار است، پس تعداد متناهی است.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },

  /* ═══════════ کاربردی ═══════════ */
  {
    id: 'q-ra-05',
    topic: 'applied',
    prompt: 'یک زمین مستطیل به ابعاد ۶ و ۸ متر را با قطرش به دو مثلث تقسیم می‌کنیم. طول قطر کدام است؟',
    choices: ['$10$ متر', '$14$ متر', '$√{28}$ متر', '$48$ متر'],
    correct: 0,
    solution: 'قطر وتر مثلث قائم‌الزاویه است: $√{6² + 8²} = √{36 + 64} = √{100} = 10$.',
    wrong: [
      { tag: 'root-of-sum', note: '۶ و ۸ باید اول مربع شوند؛ جمع خودشان ۱۴ است نه قطر.' },
      {
        tag: 'radical-simplify-wrong',
        note: '$√{28}$ از جمع ۶ و ۸ و بعد رادیکال درآمده؛ ریشهٔ جمع با جمع ریشه‌ها یکی نیست.',
      },
      { tag: 'radical-simplify-wrong', note: '۴۸ مساحت زمین است، نه طول قطر.' },
    ],
    difficulty: 'متوسط',
    level: 'mid',
  },
  {
    id: 'q-ra-06',
    topic: 'applied',
    prompt: 'در نظرسنجی از ۵۰ نفر، ۳۲ نفر چای و ۲۸ نفر قهوه می‌نوشند. دست‌کم چند نفر هر دو را می‌نوشند؟',
    choices: ['۱۰', '۰', '۲۰', '۶۰'],
    correct: 0,
    solution: 'در بدترین حالت، اجتماع همهٔ ۵۰ نفر است: $|A ∩ B| = 32 + 28 − 50 = 10$. پس دست‌کم ۱۰ نفر.',
    wrong: [
      { tag: 'double-counted-intersection', note: 'صفر فقط وقتی ممکن است که ۶۰ نفر باشند؛ این‌جا فقط ۵۰ نفرند.' },
      { tag: 'count-from-wrong-total', note: '۲۰ از ۵۰−۳۰ درآمده و به داده‌ها وصل نیست.' },
      { tag: 'no-subtraction-in-inclusion', note: '۶۰ جمع ساده است و از کل ۵۰ نفر بیشتر می‌شود — ناممکن.' },
    ],
    difficulty: 'سخت',
    level: 'advanced',
  },
]

/** سؤال‌های سطح‌دار، آماده برای پیوستن به بانک اصلی. */
export const extraQuestions: Question[] = RAW.map((d) => ({
  id: d.id,
  topic: d.topic,
  prompt: d.prompt,
  choices: d.choices,
  correct: d.correct,
  solution: d.solution,
  wrongNotes: d.wrong,
  difficulty: d.difficulty,
  level: d.level,
}))

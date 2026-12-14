/**
 * پردازش زبان طبیعی فارسی — لایهٔ اول «دستیار هوشمند».
 *
 * همه چیز روی همین دستگاه اجرا می‌شود، بدون هیچ وابستگی تازه:
 *   ۱) نرمال‌سازی: ي→ی، ك→ک، ارقام عربی/فارسی→لاتین، حذف اعراب و نیم‌فاصله.
 *   ۲) توکن‌سازی: جدا کردن واژه‌ها و نشانه‌های ریاضی (∈، ∪، +، …).
 *   ۳) حذف واژه‌های ایستا و پسوندکَنی سبک برای فارسی.
 *
 * قاعدهٔ صداقت: همین چند قاعدهٔ زبانی‌اند؛ هیچ مدل بزرگی در کار نیست.
 */

/** واژه‌های ایستا که در بازیابی معنا نمی‌سازند. */
const STOPWORDS = new Set([
  'و',
  'در',
  'به',
  'از',
  'با',
  'که',
  'این',
  'آن',
  'آنها',
  'برای',
  'است',
  'هست',
  'هستند',
  'نیست',
  'یا',
  'ولی',
  'اما',
  'هر',
  'خود',
  'می',
  'شد',
  'شده',
  'شود',
  'شوند',
  'کن',
  'کند',
  'کنید',
  'کنند',
  'باید',
  'دارد',
  'دارم',
  'دارند',
  'باشد',
  'من',
  'تو',
  'ما',
  'شما',
  'او',
  'ایشان',
  'یک',
  'یکی',
  'ها',
  'های',
  'تر',
  'ترین',
  'خیلی',
  'هم',
  'همه',
  'همین',
  'همان',
  'بعد',
  'قبل',
  'وقتی',
  'مثل',
  'مثلا',
  'چون',
  'اگر',
  'پس',
  'بله',
  'what',
  'is',
  'the',
  'to',
  'of',
  'in',
  'a',
  'an',
])

/** ارقام عربی/فارسی به لاتین، تا «۲» و «2» یک توکن شوند. */
function digitsToLatin(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

/** یکدست‌سازی متن خام کاربر (بدون توکن‌سازی). */
export function normalize(input: string): string {
  let s = input.toLowerCase()
  s = digitsToLatin(s)
  s = s.replace(/[يىئ]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
  s = s.replace(/[أإٱ]/g, 'ا').replace(/ؤ/g, 'و')
  // حذف اعراب، تشدید و کشیده
  s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  // نیم‌فاصله و فاصلهٔ نامرئی → فاصلهٔ معمولی
  s = s.replace(/[\u200C\u200D\u00A0]/g, ' ')
  return s
}

/** پسوندکَنی سبک فارسی — فقط وقتی واژه بلندتر می‌ماند. */
function stem(token: string): string {
  if (!/^[\u0600-\u06FF]+$/.test(token) || token.length < 4) return token
  const suffixes = ['ترین', 'های', 'شان', 'مان', 'تان', 'تر', 'ها']
  for (const s of suffixes) {
    if (token.length - s.length >= 3 && token.endsWith(s)) return token.slice(0, token.length - s.length)
  }
  return token
}

export type TokenizeOptions = {
  /** واژه‌های ایستا نگه داشته شوند؟ (طبقه‌بند نیت به آن‌ها نیاز دارد) */
  keepStopwords?: boolean
  /** پسوندکَنی انجام شود؟ (پیش‌فرض true برای بازیابی) */
  stem?: boolean
}

/** شکستن متن به توکن‌های نرمال‌شده؛ نشانه‌های ریاضی هم توکن‌اند. */
export function tokenize(input: string, opts: TokenizeOptions = {}): string[] {
  const { keepStopwords = false, stem: doStem = true } = opts
  const s = normalize(input)
  const raw = s.split(/[^0-9a-z\u0600-\u06FF+\-*/=<>\^%∈∉⊆∪∩±]+/).filter(Boolean)
  const out: string[] = []
  for (let t of raw) {
    if (t.length < 1) continue
    const isWord = /^[\u0600-\u06FF]+$/.test(t)
    if (isWord) {
      if (!keepStopwords && STOPWORDS.has(t)) continue
      if (doStem) t = stem(t)
      if (!keepStopwords && STOPWORDS.has(t)) continue
    } else if (t.length > 3 && !/^[0-9]+$/.test(t)) {
      // نشانهٔ مرکب نامعتبر (مثل http) — نگه نمی‌داریم
      continue
    }
    out.push(t)
  }
  return out
}

/** مجموعهٔ توکن‌ها، برای محاسبهٔ هم‌پوشانی. */
export function tokensToSet(tokens: string[]): Set<string> {
  return new Set(tokens)
}

/** هم‌پوشانی دو مجموعهٔ توکن (تعداد توکن‌های مشترک). */
export function overlapCount(tokens: string[], set: Set<string>): number {
  let n = 0
  for (const t of tokens) if (set.has(t)) n++
  return n
}

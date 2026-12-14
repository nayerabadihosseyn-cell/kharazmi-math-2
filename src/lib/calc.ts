/**
 * ─────────────────── محاسبه‌گرهای مرحله‌دار — T-106 ───────────────────
 * هدف این ماژول «جواب دادن» نیست؛ «نشان‌دادن راه» است.
 * هر محاسبه‌گر یک آرایهٔ گام برمی‌گرداند که هر گام هم متن دارد
 * و هم دلیل. اگر ورودی نامعتبر باشد، خطای روشن برمی‌گردد، نه NaN.
 * ────────────────────────────────────────────────────────────────────────
 */

export type Step = { title: string; detail: string; result?: string }

/*
 * توجه: در متن گام‌ها، هر عبارت ریاضی بین دو `$` نوشته می‌شود
 * (مثل `$x = -4$`) تا با قلم تک‌عرض و جهت مستقل رندر شود؛
 * وگرنه عبارت‌های لاتین در متن راست‌به‌چپ جابه‌جا دیده می‌شوند.
 */

export type CalcResult = {
  ok: boolean
  /** پیام خطای قابل‌فهم برای دانش‌آموز */
  error?: string
  steps: Step[]
  /** جواب نهایی به شکل ریاضی */
  answer?: string
}

/** ارقام فارسی/عربی → لاتین، و یکسان‌سازی نویسه‌های فارسی. */
export function normalizeInput(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[ىي]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/٫|،/g, '.')
    .replace(/\u200c/g, ' ')
    .trim()
}

/* ───────────────────────── ابزار ریاضی ───────────────────────── */

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) {
    ;[a, b] = [b, a % b]
  }
  return a || 1
}

/** عدد را با کسر ساده می‌کند: ۲٫۵ → «۵/۲» */
export function toFraction(x: number, maxDen = 10_000): { n: number; d: number } | null {
  if (!Number.isFinite(x)) return null
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  let bestN = 0
  let bestD = 1
  let bestErr = Infinity
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(ax * d)
    const err = Math.abs(ax - n / d)
    if (err < bestErr - 1e-12) {
      bestErr = err
      bestN = n
      bestD = d
      if (err < 1e-12) break
    }
  }
  if (bestErr > 1e-9) return null
  const g = gcd(bestN, bestD)
  return { n: sign * (bestN / g), d: bestD / g }
}

function frac(n: number, d: number): string {
  const g = gcd(n, d)
  const nn = n / g
  const dd = d / g
  return dd === 1 ? String(nn) : `${nn}/${dd}`
}

/** تجزیهٔ رادیکال: √72 → 6√2 */
function simplifyRadical(radicand: number): { outside: number; inside: number } {
  let outside = 1
  let inside = radicand
  for (let f = 2; f * f <= inside; f++) {
    while (inside % (f * f) === 0) {
      inside /= f * f
      outside *= f
    }
  }
  return { outside, inside }
}

/* ═══════════════════════ ۱. کسرها ═══════════════════════ */

export function calcFraction(a: string, b: string, c: string, d: string, op: '+' | '−' | '×' | '÷'): CalcResult {
  const na = Number(normalizeInput(a))
  const nb = Number(normalizeInput(b))
  const nc = Number(normalizeInput(c))
  const nd = Number(normalizeInput(d))

  if ([na, nb, nc, nd].some((v) => Number.isNaN(v))) {
    return { ok: false, error: 'همهٔ چهار خانه باید عدد باشند. می‌توانی ارقام فارسی هم بنویسی.', steps: [] }
  }
  if (nb === 0 || nd === 0) {
    return { ok: false, error: 'مخرج نمی‌تواند صفر باشد؛ تقسیم بر صفر تعریف نشده است.', steps: [] }
  }
  if (![na, nb, nc, nd].every(Number.isInteger)) {
    return { ok: false, error: 'صورت و مخرج باید عدد صحیح باشند. برای اعشاری، آن را اول به کسر تبدیل کن.', steps: [] }
  }

  const steps: Step[] = []
  steps.push({
    title: 'خواندن ورودی',
    detail: `کسر اول: $${na}/${nb}$ و کسر دوم: $${nc}/${nd}$. عمل: ${op}`,
  })

  let rn = 0
  let rd = 1

  if (op === '+' || op === '−') {
    const common = (nb * nd) / gcd(nb, nd)
    steps.push({
      title: 'مخرج مشترک',
      detail: `کوچک‌ترین مخرج مشترک $${nb}$ و $${nd}$ برابر $${common}$ است.`,
      result: `${common}`,
    })
    const ka = common / nb
    const kc = common / nd
    steps.push({
      title: 'هم‌اندازه کردن کسرها',
      detail: `کسر اول را در $${ka}$ و کسر دوم را در $${kc}$ ضرب می‌کنیم: $${na * ka}/${common}$ و $${nc * kc}/${common}$.`,
      result: `${na * ka}/${common}  و  ${nc * kc}/${common}`,
    })
    rn = op === '+' ? na * ka + nc * kc : na * ka - nc * kc
    rd = common
    steps.push({
      title: op === '+' ? 'جمع صورت‌ها' : 'تفریق صورت‌ها',
      detail: `مخرج مشترک را نگه می‌داریم و صورت‌ها را ${op === '+' ? 'جمع' : 'کم'} می‌کنیم: $${na * ka} ${op} ${nc * kc} = ${rn}$.`,
      result: `${rn}/${rd}`,
    })
  } else if (op === '×') {
    rn = na * nc
    rd = nb * nd
    steps.push({
      title: 'ضرب صورت در صورت و مخرج در مخرج',
      detail: `صورت‌ها: $${na} × ${nc} = ${rn}$ و مخرج‌ها: $${nb} × ${nd} = ${rd}$.`,
      result: `${rn}/${rd}`,
    })
  } else {
    if (nc === 0) {
      return { ok: false, error: 'تقسیم بر کسری که صورتش صفر است تعریف نشده است.', steps }
    }
    rn = na * nd
    rd = nb * nc
    steps.push({
      title: 'وارون کردن کسر دوم و ضرب',
      detail: `تقسیم بر $${nc}/${nd}$ یعنی ضرب در $${nd}/${nc}$. پس $${na}/${nb} × ${nd}/${nc} = ${rn}/${rd}$.`,
      result: `${rn}/${rd}`,
    })
  }

  if (rn === 0) {
    steps.push({ title: 'ساده‌کردن', detail: 'صورت صفر است، پس کل کسر صفر می‌شود.', result: '0' })
    return { ok: true, steps, answer: '0' }
  }

  const g = gcd(rn, rd)
  if (g !== 1) {
    steps.push({
      title: 'ساده‌کردن کسر',
      detail: `صورت و مخرج هر دو بر $${g}$ بخش‌پذیرند؛ هر دو را بر $${g}$ تقسیم می‌کنیم.`,
      result: frac(rn, rd),
    })
  } else {
    steps.push({ title: 'ساده‌کردن کسر', detail: 'صورت و مخرج هیچ مقسوم‌علیه مشترکی جز ۱ ندارند؛ کسر ساده است.' })
  }

  const answer = frac(rn, rd)
  const dec = rn / rd
  if (!Number.isInteger(dec)) {
    steps.push({
      title: 'نمایش اعشاری',
      detail: 'برای مقایسه با ماشین‌حساب، همان کسر را به اعشاری تبدیل می‌کنیم.',
      result: dec.toFixed(4).replace(/0+$/, '').replace(/\.$/, ''),
    })
  }
  return { ok: true, steps, answer }
}

/* ═══════════════════════ ۲. درصد ═══════════════════════ */

export function calcPercent(a: string, b: string, mode: 'of' | 'what-percent' | 'change'): CalcResult {
  const x = Number(normalizeInput(a))
  const y = Number(normalizeInput(b))
  if (Number.isNaN(x) || Number.isNaN(y)) {
    return { ok: false, error: 'هر دو خانه باید عدد باشند.', steps: [] }
  }
  const steps: Step[] = []

  if (mode === 'of') {
    steps.push({ title: 'ترجمهٔ مسئله', detail: `$${x}٪$ از $${y}$ یعنی $${x} ÷ 100$ ضربدر $${y}$.` })
    const r = (x / 100) * y
    steps.push({
      title: 'تقسیم بر ۱۰۰',
      detail: `درصد را بر ۱۰۰ تقسیم می‌کنیم: $${x} ÷ 100 = ${x / 100}$.`,
      result: `${x / 100}`,
    })
    steps.push({ title: 'ضرب', detail: `$${x / 100} × ${y} = ${r}$.`, result: `${r}` })
    return { ok: true, steps, answer: formatNum(r) }
  }

  if (mode === 'what-percent') {
    if (y === 0) return { ok: false, error: 'مقدار کل نمی‌تواند صفر باشد.', steps }
    steps.push({ title: 'نوشتن نسبت', detail: `$${x}$ از $${y}$ چه کسری است؟ $${x}/${y}$.` })
    const ratio = x / y
    steps.push({
      title: 'تبدیل کسر به اعشاری',
      detail: `$${x} ÷ ${y} = ${formatNum(ratio)}$.`,
      result: formatNum(ratio),
    })
    const p = ratio * 100
    steps.push({
      title: 'ضرب در ۱۰۰',
      detail: `$${formatNum(ratio)} × 100 = ${formatNum(p)}$؛ پس $${formatNum(p)}٪$.`,
      result: `${formatNum(p)}٪`,
    })
    return { ok: true, steps, answer: `${formatNum(p)}٪` }
  }

  // تغییر درصدی
  if (x === 0) return { ok: false, error: 'مقدار اولیه نمی‌تواند صفر باشد؛ درصد تغییر تعریف نمی‌شود.', steps }
  steps.push({ title: 'مقدار تغییر', detail: `اختلاف دو مقدار: $${y} − ${x} = ${y - x}$.`, result: `${y - x}` })
  const change = ((y - x) / Math.abs(x)) * 100
  steps.push({
    title: 'تقسیم بر مقدار اولیه',
    detail: `تغییر را بر مقدار اولیه تقسیم می‌کنیم: $${y - x} ÷ ${x} = ${formatNum((y - x) / x)}$.`,
  })
  steps.push({
    title: 'ضرب در ۱۰۰',
    detail: `نتیجه را در ۱۰۰ ضرب می‌کنیم تا درصد به دست آید: $${formatNum(change)}٪$.`,
    result: `${formatNum(change)}٪`,
  })
  steps.push({
    title: change > 0 ? 'تفسیر: افزایش' : change < 0 ? 'تفسیر: کاهش' : 'تفسیر: بدون تغییر',
    detail:
      change > 0
        ? `مقدار از ${x} به ${y} زیاد شده است، یعنی ${formatNum(Math.abs(change))}٪ افزایش.`
        : change < 0
          ? `مقدار از ${x} به ${y} کم شده است، یعنی ${formatNum(Math.abs(change))}٪ کاهش.`
          : 'مقدار تغییری نکرده است.',
  })
  return { ok: true, steps, answer: `${formatNum(change)}٪` }
}

/** عدد را برای نمایش کوتاه می‌کند — بدون دنبالهٔ اعشاری بی‌پایان در متن گام‌ها. */
function formatNum(x: number): string {
  if (!Number.isFinite(x)) return '—'
  const rounded = Math.round(x * 1000) / 1000
  return String(rounded)
}

/* ═══════════════════════ ۳. معادلهٔ خطی ═══════════════════════ */

/**
 * حل ax + b = cx + d به‌صورت گام‌به‌گام.
 * ورودی‌ها ضرایب‌اند، نه عبارت — تا تجزیهٔ متن لازم نشود و خطا ندهد.
 */
export function calcLinear(a: string, b: string, c: string, d: string): CalcResult {
  const A = Number(normalizeInput(a))
  const B = Number(normalizeInput(b))
  const C = Number(normalizeInput(c))
  const D = Number(normalizeInput(d))
  if ([A, B, C, D].some((v) => Number.isNaN(v))) {
    return { ok: false, error: 'هر چهار ضریب باید عدد باشند (می‌توانند منفی یا صفر باشند).', steps: [] }
  }
  const steps: Step[] = []
  steps.push({
    title: 'نوشتن معادله',
    detail: `معادله: $${A}x + ${B} = ${C}x + ${D}$`,
    result: `${A}x + ${B} = ${C}x + ${D}`,
  })

  const coef = A - C
  steps.push({
    title: 'آوردن جمله‌های x به یک طرف',
    detail: `از دو طرف $${C}x$ کم می‌کنیم: $(${A} − ${C})x + ${B} = ${D}$، یعنی $${coef}x + ${B} = ${D}$.`,
    result: `${coef}x + ${B} = ${D}`,
  })

  const rhs = D - B
  steps.push({
    title: 'آوردن عددها به طرف دیگر',
    detail: `از دو طرف $${B}$ کم می‌کنیم: $${coef}x = ${D} − (${B}) = ${rhs}$.`,
    result: `${coef}x = ${rhs}`,
  })

  if (coef === 0) {
    if (rhs === 0) {
      steps.push({
        title: 'نتیجه: بی‌شمار جواب',
        detail: 'ضریب $x$ صفر شد و دو طرف برابر ماندند. هر عددی در معادله صدق می‌کند.',
      })
      return { ok: true, steps, answer: 'هر عدد حقیقی' }
    }
    steps.push({
      title: 'نتیجه: بدون جواب',
      detail: 'ضریب $x$ صفر شد و دو طرف نابرابر ماندند. هیچ عددی در معادله صدق نمی‌کند.',
    })
    return { ok: true, steps, answer: 'بدون جواب' }
  }

  const x = rhs / coef
  steps.push({
    title: 'تقسیم بر ضریب x',
    detail: `دو طرف را بر $${coef}$ تقسیم می‌کنیم: $x = ${rhs} ÷ ${coef} = ${formatNum(x)}$.`,
    result: `x = ${formatNum(x)}`,
  })

  const fr = toFraction(x)
  if (fr && fr.d !== 1) {
    steps.push({ title: 'نمایش کسری', detail: 'جواب را به‌صورت کسر ساده هم می‌نویسیم.', result: `x = ${fr.n}/${fr.d}` })
  }

  // بازبینی: جای‌گذاری جواب در معادله
  const left = A * x + B
  const right = C * x + D
  steps.push({
    title: 'بازبینی',
    detail: `جواب را در دو طرف می‌گذاریم: چپ $= ${formatNum(left)}$ و راست $= ${formatNum(right)}$. ${
      Math.abs(left - right) < 1e-9 ? 'دو طرف برابرند؛ جواب درست است.' : 'دو طرف برابر نیستند!'
    }`,
    result: `${formatNum(left)} = ${formatNum(right)}`,
  })

  return { ok: true, steps, answer: `x = ${formatNum(x)}${fr && fr.d !== 1 ? ` (${fr.n}/${fr.d})` : ''}` }
}

/* ═══════════════════════ ۴. رادیکال ═══════════════════════ */

export function calcRadical(input: string): CalcResult {
  const raw = normalizeInput(input).replace(/\s/g, '')
  if (!raw) return { ok: false, error: 'عددی زیر رادیکال بنویس.', steps: [] }

  // پشتیبانی از «72» یا «√72»
  const numStr = raw.replace(/^√/, '').replace(/^sqrt\(?|\)$/gi, '')
  const n = Number(numStr)
  if (Number.isNaN(n)) {
    return { ok: false, error: 'ورودی باید یک عدد باشد، مثلاً 72 یا √72.', steps: [] }
  }
  const steps: Step[] = []

  if (!Number.isInteger(n)) {
    steps.push({ title: 'ورودی اعشاری', detail: 'برای دقت بیشتر، عددرا صحیح وارد کن.' })
    const r = Math.sqrt(n)
    steps.push({ title: 'ریشه', detail: `$√${n} ≈ ${formatNum(r)}$.`, result: formatNum(r) })
    return { ok: true, steps, answer: `√${n} ≈ ${formatNum(r)}` }
  }
  if (n < 0) {
    return { ok: false, error: 'ریشهٔ دوم عدد منفی در عددهای حقیقی تعریف نشده است.', steps: [] }
  }
  if (n === 0) {
    steps.push({ title: 'صفر', detail: '$√0 = 0$، چون $0 × 0 = 0$.' })
    return { ok: true, steps, answer: '0' }
  }
  if (n === 1) {
    steps.push({ title: 'یک', detail: '$√1 = 1$، چون $1 × 1 = 1$.' })
    return { ok: true, steps, answer: '1' }
  }

  const { outside, inside } = simplifyRadical(n)

  if (inside === 1) {
    steps.push({
      title: 'مربع کامل',
      detail: `$${n}$ یک مربع کامل است: $${outside} × ${outside} = ${n}$.`,
      result: 'ریشهٔ دقیق',
    })
    steps.push({ title: 'ریشه', detail: `$√${n} = ${outside}$.`, result: `${outside}` })
    return { ok: true, steps, answer: `${outside}` }
  }

  // تجزیهٔ گام‌به‌گام: عامل‌های مربع کامل
  const factors: number[] = []
  let rest = n
  for (let f = 2; f * f <= rest; f++) {
    while (rest % (f * f) === 0) {
      factors.push(f)
      rest /= f * f
    }
  }
  steps.push({
    title: 'تجزیه به عامل‌های مربع کامل',
    detail: `${n} را می‌شکنیم؛ عامل‌های مربع‌کاملی که بیرون می‌آیند: ${
      factors.length ? factors.map((f) => `$${f}×${f}$`).join(' ، ') : 'هیچ'
    }.`,
    result: `${n} = ${n / (outside * outside)} × ${outside * outside}`,
  })
  steps.push({
    title: 'خارج کردن از رادیکال',
    detail: `هر عامل مربع کامل از رادیکال بیرون می‌آید: $√${n} = ${outside}√${inside}$.`,
    result: `${outside}√${inside}`,
  })
  const approx = Math.sqrt(n)
  steps.push({
    title: 'مقدار تقریبی',
    detail: `برای مقایسه، مقدار اعشاری را حساب می‌کنیم: $√${n} ≈ ${formatNum(approx)}$.`,
    result: formatNum(approx),
  })

  return { ok: true, steps, answer: `${outside}√${inside}` }
}

/* ═══════════════════════ ۵. بخش‌پذیری ═══════════════════════ */

export function calcDivisibility(input: string): CalcResult {
  const n = Number(normalizeInput(input))
  const steps: Step[] = []

  if (!Number.isFinite(n)) {
    return { ok: false, error: 'یک عدد صحیح وارد کن، مثل ۳۶ یا ۹۷.', steps: [] }
  }
  if (!Number.isInteger(n)) {
    return { ok: false, error: 'بخش‌پذیری فقط برای عددهای صحیح معنا دارد. مثلاً ۳٫۵ مقسوم‌علیه نیست.', steps: [] }
  }

  steps.push({
    title: 'تعریف',
    detail: `مقسوم‌علیه‌های $${n}$ عددهایی هستند که $${n}$ را بی‌باقی‌مانده تقسیم می‌کنند.`,
  })

  if (n === 0) {
    steps.push({
      title: 'تقسیم بر صفر',
      detail: 'تقسیم بر صفر تعریف نشده است؛ پس ۰ هیچ مقسوم‌علیهی ندارد.',
    })
    return { ok: true, steps, answer: 'تعریف‌نشده' }
  }

  const m = Math.abs(n)
  // فهرست کامل مقسوم‌علیه‌ها — بدون سقف مصنوعی، چون سقف باعث جواب غلط می‌شد.
  const divisors: number[] = []
  for (let i = 1; i * i <= m; i++) {
    if (m % i === 0) {
      divisors.push(i)
      if (i !== m / i) divisors.push(m / i)
    }
  }
  divisors.sort((a, b) => a - b)

  steps.push({
    title: 'جفت‌های ضرب',
    detail:
      divisors.length <= 12
        ? `هر مقسوم‌علیه را با جفتش می‌نویسیم: ${divisors
            .filter((d) => d * d <= m)
            .map((d) => `${d}×${m / d}`)
            .join(' ، ')}.`
        : `تعداد مقسوم‌علیه‌ها ${divisors.length} است؛ جفت‌های کوچک: ${divisors
            .filter((d) => d * d <= m)
            .slice(0, 6)
            .map((d) => `${d}×${m / d}`)
            .join(' ، ')} …`,
  })

  steps.push({
    title: 'فهرست کامل',
    detail: `همهٔ مقسوم‌علیه‌های ${m} (${divisors.length} عدد):`,
    result: divisors.join('، '),
  })

  // اول بودن را با شمارش مقسوم‌علیه‌ها می‌سنجیم، نه با سقف فهرست.
  const isPrime = divisors.length === 2
  steps.push({
    title: 'نتیجه',
    detail:
      m === 1
        ? '۱ نه اول است نه مرکب؛ تنها یک مقسوم‌علیه دارد.'
        : isPrime
          ? `${m} فقط دو مقسوم‌علیه دارد (۱ و خودش)، پس اول است.`
          : `${m} بیشتر از دو مقسوم‌علیه دارد، پس مرکب است.`,
  })

  return { ok: true, steps, answer: divisors.join('، ') }
}

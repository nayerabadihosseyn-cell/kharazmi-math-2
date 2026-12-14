/**
 * موتور ریاضی — بدون eval. تجزیه‌گر بازگشتی + حل‌کننده‌های مرحله‌به‌مرحله.
 * همهٔ خروجی‌ها به‌صورت «مرحله» برگردانده می‌شوند تا محاسبه‌گر آموزشی باشد، نه فقط جواب‌گو.
 */

export type Step = { title: string; detail: string; expr?: string }
export type CalcResult = { ok: boolean; answer: string; steps: Step[]; error?: string; concept?: string }

const ERR = (msg: string): CalcResult => ({ ok: false, answer: '—', steps: [], error: msg })

/* ------------------------------ تجزیه‌گر عبارت ----------------------------- */
type Node =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'op'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { t: 'neg'; a: Node }
  | { t: 'fn'; name: 'sqrt' | 'abs' | 'sin' | 'cos' | 'tan' | 'ln' | 'log'; a: Node }

function tokenize(src: string): string[] {
  const s = src
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[−–—]/g, '-')
    .replace(/[×✕]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[٬,]/g, '')
    .replace(/٫/g, '.')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')

  const out: string[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (/[0-9.]/.test(c)) {
      let j = i
      while (j < s.length && /[0-9.]/.test(s[j])) j++
      out.push(s.slice(i, j))
      i = j
      continue
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i
      while (j < s.length && /[a-zA-Z_0-9]/.test(s[j])) j++
      out.push(s.slice(i, j).toLowerCase())
      i = j
      continue
    }
    if ('+-*/^()'.includes(c)) {
      out.push(c)
      i++
      continue
    }
    throw new Error(`نماد ناشناخته: ${c}`)
  }
  return out
}

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E }

function parse(src: string): Node {
  const tokens = tokenize(src)
  let p = 0
  const peek = () => tokens[p]
  const eat = (t: string) => {
    if (tokens[p] === t) {
      p++
      return true
    }
    return false
  }

  const parseExpr = (): Node => {
    let left = parseTerm()
    while (peek() === '+' || peek() === '-') {
      const op = tokens[p++] as '+' | '-'
      left = { t: 'op', op, a: left, b: parseTerm() }
    }
    return left
  }

  const startsAtom = (t?: string) => t !== undefined && (/^[0-9.]/.test(t) || /^[a-zA-Z_]/.test(t) || t === '(')

  const parseTerm = (): Node => {
    let left = parseUnary()
    // ضرب ضمنی: 2x ، 3(x+1) ، x(x-1)
    while (peek() === '*' || peek() === '/' || startsAtom(peek())) {
      if (peek() === '*' || peek() === '/') {
        const op = tokens[p++] as '*' | '/'
        left = { t: 'op', op, a: left, b: parseUnary() }
      } else {
        left = { t: 'op', op: '*', a: left, b: parseUnary() }
      }
    }
    return left
  }

  const parseUnary = (): Node => {
    if (peek() === '-') {
      p++
      return { t: 'neg', a: parseUnary() }
    }
    if (peek() === '+') {
      p++
      return parseUnary()
    }
    return parsePower()
  }

  const parsePower = (): Node => {
    const base = parseAtom()
    if (peek() === '^') {
      p++
      return { t: 'op', op: '^', a: base, b: parseUnary() }
    }
    return base
  }

  const parseAtom = (): Node => {
    const tok = tokens[p]
    if (tok === undefined) throw new Error('عبارت ناقص است')
    if (tok === '(') {
      p++
      const inner = parseExpr()
      if (!eat(')')) throw new Error('پرانتز بسته نشده')
      return inner
    }
    if (tok === 'sqrt' || tok === 'abs' || tok === 'sin' || tok === 'cos' || tok === 'tan' || tok === 'ln' || tok === 'log') {
      p++
      let arg: Node
      if (peek() === '(') {
        p++
        arg = parseExpr()
        if (!eat(')')) throw new Error('پرانتز بسته نشده')
      } else {
        arg = parsePower()
      }
      return { t: 'fn', name: tok as 'sqrt', a: arg }
    }
    if (/^[0-9.]/.test(tok)) {
      p++
      const v = Number(tok)
      if (!Number.isFinite(v)) throw new Error('عدد نامعتبر')
      return { t: 'num', v }
    }
    if (/^[a-zA-Z_]/.test(tok)) {
      p++
      if (tok in CONSTS) return { t: 'num', v: CONSTS[tok] }
      return { t: 'var', name: tok }
    }
    throw new Error('عبارت نامعتبر')
  }

  const node = parseExpr()
  if (p !== tokens.length) throw new Error('بخش اضافی در عبارت')
  return node
}

function evalNode(n: Node, scope: Record<string, number> = {}): number {
  switch (n.t) {
    case 'num':
      return n.v
    case 'var':
      if (n.name in scope) return scope[n.name]
      throw new Error(`مقدار ${n.name} معلوم نیست`)
    case 'neg':
      return -evalNode(n.a, scope)
    case 'op': {
      const a = evalNode(n.a, scope)
      const b = evalNode(n.b, scope)
      switch (n.op) {
        case '+':
          return a + b
        case '-':
          return a - b
        case '*':
          return a * b
        case '/':
          if (b === 0) throw new Error('تقسیم بر صفر مجاز نیست')
          return a / b
        case '^':
          if (a < 0 && !Number.isInteger(b)) throw new Error('توان کسری عدد منفی تعریف نشده است')
          return Math.pow(a, b)
      }
      break
    }
    case 'fn': {
      const a = evalNode(n.a, scope)
      switch (n.name) {
        case 'sqrt':
          if (a < 0) throw new Error('ریشهٔ دوم عدد منفی حقیقی نیست')
          return Math.sqrt(a)
        case 'abs':
          return Math.abs(a)
        case 'sin':
          return Math.sin(a)
        case 'cos':
          return Math.cos(a)
        case 'tan':
          return Math.tan(a)
        case 'ln':
          if (a <= 0) throw new Error('لگاریتم برای عدد نامثبت تعریف نشده است')
          return Math.log(a)
        case 'log':
          if (a <= 0) throw new Error('لگاریتم برای عدد نامثبت تعریف نشده است')
          return Math.log10(a)
      }
    }
  }
  throw new Error('عبارت پشتیبانی نمی‌شود')
}

export function safeEval(src: string): { ok: true; value: number } | { ok: false; error: string } {
  try {
    return { ok: true, value: evalNode(parse(src)) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'خطا در محاسبه' }
  }
}

export const fmt = (n: number, digits = 6): string => {
  if (!Number.isFinite(n)) return 'تعریف‌نشده'
  if (Math.abs(n - Math.round(n)) < 1e-10) return String(Math.round(n))
  const r = Number(n.toFixed(digits))
  return String(r)
}

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return Math.abs(a * b) / gcd(a, b)
}

function primeFactors(n: number): [number, number][] {
  n = Math.abs(Math.round(n))
  const out: [number, number][] = []
  for (let d = 2; d * d <= n; d++) {
    let c = 0
    while (n % d === 0) {
      n /= d
      c++
    }
    if (c) out.push([d, c])
  }
  if (n > 1) out.push([n, 1])
  return out
}

/* ------------------------------ محاسبه‌گرها ------------------------------ */

export const calculators = {
  expression(input: string): CalcResult {
    const r = safeEval(input)
    if (!r.ok) return ERR(r.error)
    return {
      ok: true,
      answer: fmt(r.value),
      concept: 'ترتیب عملیات: پرانتز، توان، ضرب و تقسیم، جمع و تفریق.',
      steps: [
        { title: 'عبارت ورودی', detail: 'عبارت را با ترتیب عملیات ارزیابی می‌کنیم.', expr: input },
        { title: 'محاسبه', detail: 'توان و ریشه‌ها، سپس ضرب و تقسیم، و در پایان جمع و تفریق.', expr: `= ${fmt(r.value)}` },
      ],
    }
  },

  fractions(a: [number, number], b: [number, number], op: '+' | '-' | '×' | '÷'): CalcResult {
    const [p, q] = a
    const [r, s] = b
    if (q === 0 || s === 0) return ERR('مخرج نمی‌تواند صفر باشد')
    let num = 0
    let den = 1
    const steps: Step[] = []
    if (op === '+' || op === '-') {
      const L = lcm(q, s)
      const n1 = p * (L / q)
      const n2 = r * (L / s)
      num = op === '+' ? n1 + n2 : n1 - n2
      den = L
      steps.push({ title: 'مخرج مشترک', detail: `کوچک‌ترین مضرب مشترک مخرج‌ها ${L} است.`, expr: `${p}/${q} ${op} ${r}/${s} = (${n1} ${op} ${n2})/${L}` })
    } else if (op === '×') {
      num = p * r
      den = q * s
      steps.push({ title: 'ضرب متقاطع', detail: 'صورت در صورت و مخرج در مخرج ضرب می‌شود.', expr: `${p}×${r} / ${q}×${s}` })
    } else {
      if (r === 0) return ERR('تقسیم بر کسر صفر مجاز نیست')
      num = p * s
      den = q * r
      steps.push({ title: 'ضرب در معکوس', detail: 'تقسیم یعنی ضرب در معکوس کسر دوم.', expr: `${p}/${q} × ${s}/${r}` })
    }
    const g = gcd(num, den)
    steps.push({ title: 'ساده‌سازی', detail: `بزرگ‌ترین مقسوم‌علیه مشترک صورت و مخرج ${g} است.`, expr: `${num}/${den} → ${num / g}/${den / g}` })
    return {
      ok: true,
      answer: den / g === 1 ? String(num / g) : `${num / g}/${den / g}  ≈ ${fmt(num / den, 4)}`,
      steps,
      concept: 'کسرها را قبل از جمع و تفریق هم‌مخرج می‌کنیم.',
    }
  },

  linearEquation(src: string): CalcResult {
    // پشتیبانی از ax + b = c با ضرایب اعشاری/صحیح
    const norm = src
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[−–—]/g, '-')
      .replace(/[×]/g, '*')
      .replace(/\s+/g, '')
      .replace(/٫/g, '.')
    const m = norm.match(/^([+-]?\d*\.?\d*)?x([+-]\d*\.?\d+)?=([+-]?\d*\.?\d+)$/)
    if (!m) return ERR('قالب پشتیبانی‌شده: ax + b = c (مثلاً 3x+5=20)')
    const a = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1])
    const b = m[2] ? Number(m[2]) : 0
    const c = Number(m[3])
    if (a === 0) return b === c ? { ok: true, answer: 'بی‌شمار جواب', steps: [], concept: 'اتحاد' } : ERR('معادله جواب ندارد')
    return {
      ok: true,
      answer: `x = ${fmt((c - b) / a)}`,
      concept: 'برای یافتن x، ابتدا جملهٔ ثابت را به سمت دیگر می‌بریم و سپس بر ضریب x تقسیم می‌کنیم.',
      steps: [
        { title: 'معادله', detail: 'دو طرف تساوی باید متعادل بمانند.', expr: `${fmt(a)}x ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))} = ${fmt(c)}` },
        { title: 'جابه‌جایی جملهٔ ثابت', detail: 'از طرفین b را کم می‌کنیم.', expr: `${fmt(a)}x = ${fmt(c)} − (${fmt(b)}) = ${fmt(c - b)}` },
        { title: 'تقسیم بر ضریب', detail: 'دو طرف را بر a تقسیم می‌کنیم.', expr: `x = ${fmt(c - b)} ÷ ${fmt(a)}` },
      ],
    }
  },

  quadratic(A: number, B: number, C: number): CalcResult {
    if (A === 0) return calculators.linearEquation(`${B}x${C >= 0 ? '+' : '-'}${Math.abs(C)}=0`)
    const D = B * B - 4 * A * C
    const steps: Step[] = [
      { title: 'شناسایی ضرایب', detail: 'از فرم ax² + bx + c = 0 ضرایب را می‌خوانیم.', expr: `a=${A}، b=${B}، c=${C}` },
      { title: 'دلتا', detail: 'Δ = b² − 4ac', expr: `Δ = ${B}² − 4(${A})(${C}) = ${D}` },
    ]
    if (D < 0) {
      steps.push({ title: 'نتیجه', detail: 'چون Δ منفی است، در اعداد حقیقی ریشه ندارد.' })
      return { ok: true, answer: 'ریشهٔ حقیقی ندارد', steps, concept: 'دلتا تعیین می‌کند خط y = ax²+bx+c چند بار محور x را قطع می‌کند.' }
    }
    const s = Math.sqrt(D)
    const x1 = (-B + s) / (2 * A)
    const x2 = (-B - s) / (2 * A)
    steps.push({ title: 'فرمول ریشه‌ها', detail: 'x = (−b ± √Δ) / 2a', expr: `x₁ = ${fmt(x1)}، x₂ = ${fmt(x2)}` })
    steps.push({ title: 'محور تقارن', detail: 'رأس سهمی روی x = −b/2a است.', expr: `x = ${fmt(-B / (2 * A))}` })
    return {
      ok: true,
      answer: D === 0 ? `ریشهٔ مضاعف: x = ${fmt(x1)}` : `x₁ = ${fmt(x1)} ، x₂ = ${fmt(x2)}`,
      steps,
      concept: 'دلتا و قرینهٔ رأس، شکل سهمی را مشخص می‌کنند.',
    }
  },

  system(a1: number, b1: number, c1: number, a2: number, b2: number, c2: number): CalcResult {
    const det = a1 * b2 - a2 * b1
    const steps: Step[] = [
      { title: 'دستگاه', detail: 'دو معادلهٔ خطی با دو مجهول.', expr: `${a1}x + ${b1}y = ${c1}  |  ${a2}x + ${b2}y = ${c2}` },
      { title: 'دترمینان', detail: 'Δ = a₁b₂ − a₂b₁', expr: `Δ = ${a1}(${b2}) − ${a2}(${b1}) = ${det}` },
    ]
    if (Math.abs(det) < 1e-12) {
      const same = Math.abs(a1 * c2 - a2 * c1) < 1e-12 && Math.abs(b1 * c2 - b2 * c1) < 1e-12
      steps.push({ title: 'نتیجه', detail: same ? 'دو خط بر هم منطبق‌اند، پس بی‌شمار جواب وجود دارد.' : 'دو خط موازی‌اند، پس جوابی وجود ندارد.' })
      return { ok: true, answer: same ? 'بی‌شمار جواب' : 'جواب ندارد', steps, concept: 'شیب‌های برابر → موازی یا منطبق.' }
    }
    const dx = c1 * b2 - c2 * b1
    const dy = a1 * c2 - a2 * c1
    steps.push({ title: 'قاعدهٔ کرامر', detail: 'x = Δx/Δ و y = Δy/Δ', expr: `x = ${fmt(dx / det)}، y = ${fmt(dy / det)}` })
    return { ok: true, answer: `x = ${fmt(dx / det)} ، y = ${fmt(dy / det)}`, steps, concept: 'جواب یعنی نقطهٔ برخورد دو خط.' }
  },

  radicalSimplify(n: number): CalcResult {
    if (!Number.isInteger(n) || n < 0) return ERR('یک عدد طبیعی وارد کن')
    const factors = primeFactors(n)
    let outside = 1
    let inside = 1
    for (const [p, c] of factors) {
      outside *= Math.pow(p, Math.floor(c / 2))
      inside *= Math.pow(p, c % 2)
    }
    const steps: Step[] = [{ title: 'تجزیه به عوامل اول', detail: 'برای بیرون‌کشیدن عامل از رادیکال، جفت‌ها را جدا می‌کنیم.', expr: factors.map(([p, c]) => `${p}^${c}`).join(' × ') || '1' }]
    steps.push({ title: 'جدا کردن مربع کامل', detail: 'بزرگ‌ترین مربع کامل را بیرون می‌بریم.', expr: `√${n} = ${outside === 1 ? '' : outside}√${inside}` })
    return { ok: true, answer: inside === 1 ? String(outside) : `${outside === 1 ? '' : outside}√${inside}`, steps, concept: '√(a²b) = a√b' }
  },

  gcdLcm(a: number, b: number): CalcResult {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return ERR('دو عدد طبیعی مثبت وارد کن')
    const g = gcd(a, b)
    const l = lcm(a, b)
    const fa = primeFactors(a)
    const fb = primeFactors(b)
    return {
      ok: true,
      answer: `ب.م.م = ${g} ، ک.م.م = ${l}`,
      concept: 'ب.م.م بزرگ‌ترین عامل مشترک و ک.م.م کوچک‌ترین مضرب مشترک است. حاصل‌ضرب آن‌ها برابر حاصل‌ضرب دو عدد است.',
      steps: [
        { title: 'تجزیه', detail: 'هر عدد را به عوامل اول تجزیه می‌کنیم.', expr: `${a} = ${fa.map(([p, c]) => `${p}^${c}`).join('×')} ، ${b} = ${fb.map(([p, c]) => `${p}^${c}`).join('×')}` },
        { title: 'ب.م.م', detail: 'عوامل مشترک با کم‌ترین توان.', expr: `${g}` },
        { title: 'ک.م.م', detail: 'همهٔ عوامل با بیشترین توان.', expr: `${l}` },
      ],
    }
  },

  percent(part: number, whole: number): CalcResult {
    if (whole === 0) return ERR('مقدار کل نمی‌تواند صفر باشد')
    const p = (part / whole) * 100
    return {
      ok: true,
      answer: `${fmt(p, 2)}٪`,
      concept: 'درصد یعنی «از هر صد». نسبت part/whole را در ۱۰۰ ضرب می‌کنیم.',
      steps: [
        { title: 'نسبت', detail: 'بخش را بر کل تقسیم می‌کنیم.', expr: `${part} ÷ ${whole} = ${fmt(part / whole, 4)}` },
        { title: 'تبدیل به درصد', detail: 'در ۱۰۰ ضرب می‌کنیم.', expr: `× ۱۰۰ = ${fmt(p, 2)}٪` },
      ],
    }
  },

  area(kind: 'مستطیل' | 'دایره' | 'مثلث' | 'استوانه' | 'مخروط' | 'هرم', a: number, b: number): CalcResult {
    if (a <= 0 || b < 0) return ERR('اندازه‌ها باید مثبت باشند')
    switch (kind) {
      case 'مستطیل':
        return {
          ok: true,
          answer: `مساحت = ${fmt(a * b)} ، محیط = ${fmt(2 * (a + b))}`,
          concept: 'مساحت مستطیل طول×عرض و محیط مجموع چهار ضلع است.',
          steps: [{ title: 'مساحت', detail: 'a × b', expr: `${a} × ${b} = ${fmt(a * b)}` }, { title: 'محیط', detail: '۲(a+b)', expr: `${fmt(2 * (a + b))}` }],
        }
      case 'دایره':
        return {
          ok: true,
          answer: `مساحت = ${fmt(Math.PI * a * a, 2)} ≈ ${fmt(a * a)}π`,
          concept: 'مساحت دایره πr² و محیط ۲πr است.',
          steps: [{ title: 'πr²', detail: 'شعاع را در خودش و سپس در π ضرب می‌کنیم.', expr: `π × ${a}² = ${fmt(Math.PI * a * a, 2)}` }, { title: 'محیط', detail: '۲πr', expr: `${fmt(2 * Math.PI * a, 2)}` }],
        }
      case 'مثلث':
        return { ok: true, answer: `مساحت = ${fmt((a * b) / 2)}`, concept: 'مساحت مثلث نصف قاعده × ارتفاع است.', steps: [{ title: 'قاعده × ارتفاع ÷ ۲', detail: '', expr: `${a} × ${b} ÷ 2 = ${fmt((a * b) / 2)}` }] }
      case 'استوانه':
        return {
          ok: true,
          answer: `حجم = ${fmt(Math.PI * a * a * b, 2)} ، سطح جانبی = ${fmt(2 * Math.PI * a * b, 2)}`,
          concept: 'حجم استوانه πr²h و سطح جانبی ۲πrh است.',
          steps: [{ title: 'πr²h', detail: 'مساحت قاعده × ارتفاع', expr: `π×${a}²×${b} = ${fmt(Math.PI * a * a * b, 2)}` }],
        }
      case 'مخروط':
        return {
          ok: true,
          answer: `حجم = ${fmt((Math.PI * a * a * b) / 3, 2)}`,
          concept: 'حجم مخروط یک‌سوم استوانه‌ای با همان قاعده و ارتفاع است: ⅓πr²h',
          steps: [
            { title: 'استوانهٔ محیطی', detail: 'حجم استوانه را حساب می‌کنیم.', expr: `π×${a}²×${b} = ${fmt(Math.PI * a * a * b, 2)}` },
            { title: 'یک‌سوم', detail: 'مخروط دقیقاً یک‌سوم آن است.', expr: `${fmt((Math.PI * a * a * b) / 3, 2)}` },
          ],
        }
      case 'هرم':
        return { ok: true, answer: `حجم = ${fmt((a * b) / 3, 2)}`, concept: 'حجم هرم یک‌سوم مساحت قاعده × ارتفاع است.', steps: [{ title: '⅓ × S × h', detail: '', expr: `${a} × ${b} ÷ 3 = ${fmt((a * b) / 3, 2)}` }] }
    }
  },
}

/* --------------------------- ریشه یابی برای نمودار -------------------------- */
export function sample(fn: (x: number) => number, x0: number, x1: number, n = 220): { x: number; y: number }[] {
  const out = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const y = fn(x)
    if (Number.isFinite(y)) out.push({ x, y })
  }
  return out
}

export function compileFunction(src: string): ((x: number) => number) | null {
  try {
    const node = parse(src)
    const probe = evalNode(node, { x: 1 })
    if (typeof probe !== 'number') return null
    return (x: number) => {
      try {
        return evalNode(node, { x })
      } catch {
        return NaN
      }
    }
  } catch {
    return null
  }
}

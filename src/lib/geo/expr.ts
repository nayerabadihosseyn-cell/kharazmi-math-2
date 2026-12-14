/**
 * ─────────────────── تحلیل عبارت ریاضی ───────────────────
 * یک تجزیه‌گر نزولی-بازگشتی برای عبارت‌های ریاضی مدرسه:
 *
 *   + − × ÷ ^ ( ) ، تابع‌های مثلثاتی، رادیکال، لگاریتم، قدر مطلق
 *   π و e، ضرب ضمنی (2x، 3(x+1))، مقایسه‌ها (=، <، >، ≤، ≥)
 *
 * قاعدهٔ امنیتی مهم: هیچ `eval` و هیچ `Function(...)` در کار نیست.
 * عبارت به یک درخت تبدیل می‌شود و درخت با یک جدول متغیر ارزیابی می‌شود.
 * همین باعث می‌شود ورودی کاربر نتواند کد اجرا کند.
 * ─────────────────────────────────────────────────────
 */

export type Node =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'un'; op: '-' | '+'; a: Node }
  | { t: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { t: 'cmp'; op: '=' | '<' | '>' | '<=' | '>='; a: Node; b: Node }
  | { t: 'call'; fn: string; args: Node[] }

export type ParseError = { message: string; at: number }

const FUNCS: Record<string, (x: number) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  ln: Math.log,
  log: Math.log10,
  log10: Math.log10,
  log2: Math.log2,
  abs: Math.abs,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sign: Math.sign,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
}

const CONSTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
}

export const FUNC_NAMES = Object.keys(FUNCS).sort()

type Tok =
  | { k: 'num'; v: number; at: number }
  | { k: 'id'; v: string; at: number }
  | { k: 'op'; v: string; at: number }
  | { k: 'end'; at: number }

/** نویسه‌های ریاضی فارسی/عربی و نشانه‌های جایگزین را یکدست می‌کند. */
export function normalize(src: string): string {
  return src
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[×⋅·]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/[٫،]/g, '.')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[٪]/g, '%')
}

export function tokenize(src: string): { toks: Tok[]; error?: ParseError } {
  const s = normalize(src)
  const toks: Tok[] = []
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
      const raw = s.slice(i, j)
      const v = Number(raw)
      if (!Number.isFinite(v)) return { toks, error: { message: `عدد نامعتبر: ${raw}`, at: i } }
      toks.push({ k: 'num', v, at: i })
      i = j
      continue
    }
    if (/[a-zA-Z_π∞α-ωΑ-Ω]/.test(c)) {
      let j = i
      while (j < s.length && /[a-zA-Z_0-9π∞α-ωΑ-Ω]/.test(s[j])) j++
      toks.push({ k: 'id', v: s.slice(i, j), at: i })
      i = j
      continue
    }
    const two = s.slice(i, i + 2)
    if (two === '<=' || two === '>=' || two === '!=') {
      toks.push({ k: 'op', v: two === '!=' ? '≠' : two, at: i })
      i += 2
      continue
    }
    if ('+-*/^()=,<>|'.includes(c)) {
      toks.push({ k: 'op', v: c, at: i })
      i++
      continue
    }
    return { toks, error: { message: `نویسهٔ ناشناخته: «${c}»`, at: i } }
  }
  toks.push({ k: 'end', at: s.length })
  return { toks }
}

/**
 * تجزیهٔ عبارت. اگر خطا باشد، پیام فارسی با موقعیت برمی‌گردد.
 * در حالت `allowCompare=false` مقایسه پذیرفته نمی‌شود (برای شرط‌ها
 * گذاشته می‌شود روی true).
 */
export function parse(src: string): { node?: Node; error?: ParseError } {
  const { toks, error } = tokenize(src)
  if (error) return { error }
  let p = 0
  const peek = () => toks[p]
  const eat = (v: string) => {
    const t = toks[p]
    if (t.k === 'op' && t.v === v) {
      p++
      return true
    }
    return false
  }

  function cmp(): Node {
    const a = sum()
    const t = peek()
    if (t.k === 'op' && ['=', '<', '>', '<=', '>=', '≠'].includes(t.v)) {
      p++
      const b = sum()
      const op = t.v === '≠' ? '=' : (t.v as '=' | '<' | '>' | '<=' | '>=')
      return { t: 'cmp', op, a, b }
    }
    return a
  }
  function sum(): Node {
    let a = prod()
    for (;;) {
      const t = peek()
      if (t.k === 'op' && (t.v === '+' || t.v === '-')) {
        p++
        a = { t: 'bin', op: t.v, a, b: prod() }
      } else return a
    }
  }
  function prod(): Node {
    let a = signed()
    for (;;) {
      const t = peek()
      if (t.k === 'op' && (t.v === '*' || t.v === '/')) {
        p++
        a = { t: 'bin', op: t.v, a, b: signed() }
      } else if (t.k === 'num' || t.k === 'id' || (t.k === 'op' && t.v === '(')) {
        /* ضرب ضمنی: 2x، 3(x+1)، 2sin(x) */
        a = { t: 'bin', op: '*', a, b: signed() }
      } else return a
    }
  }
  function signed(): Node {
    const t = peek()
    if (t.k === 'op' && (t.v === '-' || t.v === '+')) {
      p++
      const a = signed()
      return t.v === '-' ? { t: 'un', op: '-', a } : a
    }
    return power()
  }
  function power(): Node {
    const a = atom()
    if (eat('^')) return { t: 'bin', op: '^', a, b: signed() }
    return a
  }
  function atom(): Node {
    const t = peek()
    if (t.k === 'num') {
      p++
      return { t: 'num', v: t.v }
    }
    if (t.k === 'id') {
      p++
      const name = t.v
      if (eat('(')) {
        const args: Node[] = []
        if (!eat(')')) {
          args.push(cmp())
          while (eat(',')) args.push(cmp())
          if (!eat(')')) throw new SyntaxErr('پرانتز بسته نشد', t.at)
        }
        const fnLower = name.toLowerCase()
        if (!(fnLower in FUNCS) && !['min', 'max', 'mod', 'atan2'].includes(fnLower)) {
          throw new SyntaxErr(`تابع «${name}» شناخته نمی‌شود`, t.at)
        }
        return { t: 'call', fn: fnLower, args }
      }
      const low = name.toLowerCase()
      if (low in CONSTS) return { t: 'num', v: CONSTS[low] }
      if (name in CONSTS) return { t: 'num', v: CONSTS[name] }
      return { t: 'var', name }
    }
    if (t.k === 'op' && t.v === '(') {
      p++
      const inner = cmp()
      if (!eat(')')) throw new SyntaxErr('پرانتز بسته نشد', t.at)
      return inner
    }
    if (t.k === 'op' && t.v === '|') {
      p++
      const inner = cmp()
      if (!eat('|')) throw new SyntaxErr('قدر مطلق بسته نشد', t.at)
      return { t: 'call', fn: 'abs', args: [inner] }
    }
    throw new SyntaxErr(t.k === 'end' ? 'عبارت ناتمام است' : `عبارت نامنتظر: «${'v' in t ? t.v : '?'}»`, t.at)
  }

  class SyntaxErr extends Error {
    at: number
    constructor(m: string, at: number) {
      super(m)
      this.at = at
    }
  }

  try {
    const node = cmp()
    if (peek().k !== 'end') return { error: { message: 'بخش اضافی در عبارت', at: peek().at } }
    return { node }
  } catch (e) {
    if (e instanceof SyntaxErr) return { error: { message: e.message, at: e.at } }
    return { error: { message: 'عبارت خوانده نشد', at: 0 } }
  }
}

/** ارزیابی درخت با جدول متغیرها. */
export function evaluate(node: Node, vars: Record<string, number>): number {
  switch (node.t) {
    case 'num':
      return node.v
    case 'var': {
      const v = vars[node.name]
      if (v === undefined) return NaN
      return v
    }
    case 'un':
      return node.op === '-' ? -evaluate(node.a, vars) : evaluate(node.a, vars)
    case 'bin': {
      const a = evaluate(node.a, vars)
      const b = evaluate(node.b, vars)
      switch (node.op) {
        case '+':
          return a + b
        case '-':
          return a - b
        case '*':
          return a * b
        case '/':
          return a / b
        case '^':
          return Math.pow(a, b)
      }
      return NaN
    }
    case 'cmp': {
      const a = evaluate(node.a, vars)
      const b = evaluate(node.b, vars)
      switch (node.op) {
        case '=':
          return Math.abs(a - b) < 1e-9 ? 1 : 0
        case '<':
          return a < b ? 1 : 0
        case '>':
          return a > b ? 1 : 0
        case '<=':
          return a <= b ? 1 : 0
        case '>=':
          return a >= b ? 1 : 0
      }
      return 0
    }
    case 'call': {
      const f = FUNCS[node.fn]
      if (!f) return NaN
      const args = node.args.map((a) => evaluate(a, vars))
      if (node.fn === 'min') return Math.min(...args)
      if (node.fn === 'max') return Math.max(...args)
      if (node.fn === 'mod') return args[0] % args[1]
      if (node.fn === 'atan2') return Math.atan2(args[0], args[1])
      return f(args[0])
    }
  }
}

/** متغیرهای آزاد یک عبارت (برای تشخیص تابع یک‌متغیره). */
export function freeVars(node: Node, out = new Set<string>()): Set<string> {
  switch (node.t) {
    case 'num':
      break
    case 'var':
      out.add(node.name)
      break
    case 'un':
      freeVars(node.a, out)
      break
    case 'bin':
    case 'cmp':
      freeVars(node.a, out)
      freeVars(node.b, out)
      break
    case 'call':
      node.args.forEach((a) => freeVars(a, out))
      break
  }
  return out
}

/** آیا عبارت یک تابع از x است؟ (برای نمودار) */
export function isFunctionOf(node: Node, x = 'x'): boolean {
  const vars = freeVars(node)
  return vars.size === 1 && vars.has(x)
}

/** متن فارسی-خوان عبارت برای نمایش در فهرست. */
export function pretty(src: string): string {
  return src.replace(/\*/g, '·').replace(/sqrt\(([^)]*)\)/g, '√($1)')
}

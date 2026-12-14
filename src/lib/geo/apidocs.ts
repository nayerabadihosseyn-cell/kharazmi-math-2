/**
 * ─────────────────── مرجع کد لایهٔ هندسه ───────────────────
 * این فایل خودِ کد را می‌خواند و از آن مستند می‌سازد؛ دستی نوشته نشده
 * تا هیچ‌وقت با کد واقعی ناهمخوان نشود.
 *
 * چرا خواندن کد به‌جای فهرست دستی؟
 *   فهرست دستی دو مشکل دارد: دیر یا زود کهنه می‌شود، و جزئیاتی مثل
 *   نوع آرگومان‌ها را نمی‌گوید. اینجا هر تابع خروجی‌گرفته‌شده همان
 *   امضای واقعی TypeScript را دارد و اگر تابعی حذف یا تغییر کند، صفحهٔ
 *   مرجع خودبه‌خود عوض می‌شود.
 *
 * این ماژول عمداً هیچ وابستگی‌ای به DOM، React یا vite ندارد؛ ورودی‌اش
 * «متن فایل» است، پس `scripts/geocheck.mjs` می‌تواند آن را روی کد
 * واقعی و روی نمونه‌های ساختگی بیازماید.
 * ────────────────────────────────────────────────────────────────
 */

/* ───────────────────── انواع داده ───────────────────── */

/** یک پارامتر تابع، همان‌طور که در امضا آمده است. */
export type ApiParam = {
  name: string
  type: string
  optional: boolean
  /** مقدار پیش‌فرض، اگر در امضا نوشته شده باشد */
  fallback?: string
  /** این پارامتر تابع است؟ (نوعش با `=>` آمده) */
  callback: boolean
}

/** دسته‌بندی خروجی‌ها. */
export type ApiKind = 'function' | 'const' | 'type' | 'class' | 'reexport'

/** یک نماد صادرشده با همهٔ آنچه برای استفاده لازم است. */
export type ApiExport = {
  name: string
  kind: ApiKind
  /** امضای تک‌خطی، بی‌بدنه */
  signature: string
  /** نام تابع‌گونه در امضا (برای تابع‌های `const f = () => …` هم پر می‌شود) */
  callable: boolean
  /** عنوان کوتاه از توضیح بالای کد */
  title: string
  /** یک‌خطی خلاصه */
  summary: string
  /** کل توضیح، چندپاراگراف */
  doc: string
  params: ApiParam[]
  returns?: string
  /** شمارهٔ خط در فایل، از یک */
  line: number
  /** آیا توضیح دارد؟ */
  documented: boolean
  /** برای ثابت‌ها: نوع اعلام‌شده */
  declaredType?: string
  /** برای ری‌اکسپورت حافظه‌دار: نام‌های هم‌نوع */
  group?: string[]
}

/** یک فایل از لایهٔ هندسه همراه با خروجی‌هایش. */
export type ApiModule = {
  /** نام کوتاه، مثل `scene.ts` */
  file: string
  /** مسیر کامل در مخزن */
  path: string
  /** عنوان بالای فایل */
  title: string
  /** توضیح بالای فایل */
  intro: string
  lines: number
  exports: ApiExport[]
  /** وابستگی‌های داخلی از روی `import`ها */
  imports: string[]
  /** نام فایل‌هایی که این ماژول را import می‌کنند (در همین لایه) */
  dependents: string[]
}

/** ورودی خام: نام فایل و متنش. */
export type ApiSourceFile = { file: string; path: string; source: string }

/** آمار کلی برای نوار بالای صفحه. */
export type ApiStats = {
  modules: number
  exports: number
  documented: number
  coverage: number
  lines: number
  functions: number
  types: number
  constants: number
  /** فایل‌هایی که بیشترین وابسته را دارند */
  hubs: { file: string; dependents: number }[]
}

/* ───────────────────── ابزار متن ───────────────────── */

const DOC_RULE = /^[─═\-—–\s*]+$/
const BANNER = /^[─═\-—–]{3,}\s*(.+?)\s*[─═\-—–]{3,}$/

/** آیا این خط فقط خط جداکنندهٔ بخش است؟ */
export function isRuleLine(line: string): boolean {
  const t = line.trim()
  return t.length > 0 && DOC_RULE.test(t)
}

/**
 * یکسان‌سازی متن فارسی برای جست‌وجو: ی/ک عربی، نیم‌فاصله و ارقام.
 * بدون این، «مي‌شود» و «می‌شود» دو چیز مختلف پیدا می‌شدند.
 */
export function foldFa(s: string): string {
  return s
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** برداشتن نشانه‌گذاری فارسی/لاتین از دو سر رشته. */
function trimPunct(s: string): string {
  return s.replace(/^[\s\-–—•*]+/, '').replace(/[\s]+$/, '')
}

/**
 * خواندن بلوک توضیحی بالای یک خط.
 *
 * هر دو شکل رایج پشتیبانی می‌شود: `/** … *\/` و `// …`.
 * اگر بالای خط فقط خط جداساز بخش باشد، توضیح حساب نمی‌شود.
 */
export function commentAbove(lines: string[], index: number): { text: string; start: number } | null {
  let j = index - 1
  while (j >= 0 && lines[j].trim() === '') j--
  if (j < 0) return null
  const last = lines[j].trim()

  if (last.endsWith('*/')) {
    let k = j
    while (k >= 0 && !lines[k].includes('/*')) k--
    if (k < 0) return null
    const raw = lines
      .slice(k, j + 1)
      .map((l, i, arr) => {
        let t = l
        if (i === 0) t = t.replace(/^\s*\/\*\*?/, '')
        if (i === arr.length - 1) t = t.replace(/\*\/\s*$/, '')
        return t.replace(/^\s*\*\s?/, '')
      })
      .join('\n')
    const cleaned = cleanDoc(raw)
    if (!cleaned.doc && !cleaned.title) return null
    return { text: raw, start: k + 1 }
  }

  if (last.startsWith('//')) {
    let k = j
    while (k >= 0 && lines[k].trim().startsWith('//')) k--
    const raw = lines
      .slice(k + 1, j + 1)
      .map((l) => l.replace(/^\s*\/\/\s?/, ''))
      .join('\n')
    const cleaned = cleanDoc(raw)
    if (!cleaned.doc && !cleaned.title) return null
    return { text: raw, start: k + 2 }
  }

  return null
}

/**
 * جدا کردن عنوان، خلاصه و متن از بلوک خام.
 *
 * قاعده‌ها:
 *   • خط‌های جداساز حذف می‌شوند؛
 *   • خطی که قالب «─── عنوان ───» دارد، عنوان می‌شود؛
 *   • نخستین بند غیرخالی، خلاصه است (تا ۱۴۰ نویسه).
 */
export function cleanDoc(raw: string): { title: string; summary: string; doc: string } {
  const lines = raw.split('\n').map((l) => l.replace(/\s+$/, ''))
  let title = ''
  const kept: string[] = []
  for (const l of lines) {
    const t = l.trim()
    if (!t) {
      kept.push('')
      continue
    }
    if (isRuleLine(t)) continue
    const b = BANNER.exec(t)
    if (b && !title) {
      title = trimPunct(b[1])
      continue
    }
    kept.push(trimPunct(t))
  }
  const doc = kept
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  const firstPara = doc.split('\n\n')[0].replace(/\n/g, ' ').trim()
  if (!title) {
    /* عنوان از نخستین جملهٔ کوتاه؛ `:` یا `.` پایان جمله است */
    const m = /^(.{4,80}?)(?:[.:؛]|$)/.exec(firstPara)
    title = m ? m[1].trim() : firstPara.slice(0, 60)
  }
  const sentence = /^(.*?[.؛۔])(?:\s|$)/.exec(firstPara)
  const summary = (sentence ? sentence[1] : firstPara).slice(0, 140).trim()
  return { title, summary, doc }
}

/** توضیح بالای فایل: عنوان و مقدمه. */
export function fileHeader(source: string): { title: string; intro: string } {
  const lines = source.split('\n')
  let first = 0
  while (first < lines.length && lines[first].trim() === '') first++
  const c = commentAbove(lines, first)
  if (!c) return { title: '', intro: '' }
  const d = cleanDoc(c.text)
  return { title: d.title, intro: d.doc }
}

/* ───────────────────── خواندن امضا ───────────────────── */

/** شمردن عمق پرانتز/آکولاد/کروشه تا پیدا کردن پایان سرآیند. */
function scanHead(chunk: string): string {
  let paren = 0
  let angle = 0
  let brace = 0
  let bracket = 0
  let seenParen = false
  for (let i = 0; i < chunk.length; i++) {
    const ch = chunk[i]
    if (ch === '(') {
      paren++
      seenParen = true
    } else if (ch === ')') paren--
    else if (ch === '<' && paren === 0 && brace === 0) angle++
    else if (ch === '>' && angle > 0 && chunk[i - 1] !== '=') angle--
    else if (ch === '{') {
      if (paren === 0 && angle === 0 && brace === 0 && bracket === 0) {
        /* آکولاد نوع (`{ a: number }`) یا آکولاد بدنه؟ اگر پیش از آن `:` در امضای تابع دیده شود و سرآیند کامل باشد، بدنه است */
        const head = chunk.slice(0, i)
        if (seenParen && closesParen(head)) return head
        if (!seenParen) return chunk.slice(0, i)
      }
      brace++
    } else if (ch === '}') brace--
    else if (ch === '[') bracket++
    else if (ch === ']') bracket--
    else if (ch === ';' && paren === 0 && brace === 0 && angle === 0) return chunk.slice(0, i)
    else if (ch === '\n' && paren === 0 && brace === 0 && angle === 0 && bracket === 0) {
      const line = chunk.slice(0, i)
      if (/\btype\s+\w+|\binterface\s+\w+/.test(line)) return line
      if (/^export\s+(const|let)\s+\w+\s*(:\s*[^=]+)?\s*=/.test(line)) {
        const eq = line.indexOf('=')
        const before = line.slice(0, eq)
        const rhs = line.slice(eq + 1).trim()
        /* ثابت عددی/رشته‌ای: همان تا `=` امضا است */
        if (!/^(async\s*)?\(/.test(rhs) && !/^<[^>]*>\s*\(/.test(rhs)) return before
        /* پیکانِ تک‌خطی: امضا تا انتهای بدن��‌اش روی همین خط تمام می‌شود */
        if (/=>/.test(line)) return line
        /* پیکانِ چندخطی: با بسته‌شدن پرانتز پارامترها و نوع بازگشت تمام است */
        if (closesParen(line)) {
          const arrowAt = line.indexOf('=>')
          if (arrowAt >= 0) return line.slice(0, arrowAt + 2)
        }
      }
    }
  }
  return chunk.replace(/\s*\{[\s\S]*$/, '').trim()
}

/** آیا پرانتزهای سرآیند تا این نقطه بسته شده‌اند؟ */
function closesParen(head: string): boolean {
  let depth = 0
  for (const ch of head) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
  }
  return depth === 0 && head.includes(')')
}

/**
 * نخستین پرانتز باز که پرانتزهای نام تابع نیست.
 * `const f = (a) => …` یک `(` پیش از `=` دارد؛ آن نباید پارامتر شمرده شود.
 */
function paramOpen(signature: string): number {
  const eq = signature.indexOf('=')
  const fn = /\bfunction\s+[A-Za-z_$][\w$]*\s*(<[^>]*>)?\s*\(/.exec(signature)
  if (fn) return fn.index + fn[0].length - 1
  if (eq >= 0) return signature.indexOf('(', eq)
  return signature.indexOf('(')
}

/** جدا کردن بدنهٔ پارامترها: پرانتز باز و بستهٔ سطح صفر. */
export function paramText(signature: string): string | null {
  const open = paramOpen(signature)
  if (open < 0) return null
  let depth = 0
  for (let i = open; i < signature.length; i++) {
    const ch = signature[i]
    if (ch === '(') depth++
    else if (ch === ')') {
      depth--
      if (depth === 0) return signature.slice(open + 1, i)
    }
  }
  return null
}

/** نوع بازگشتی از امضای تابع. */
export function returnType(signature: string): string | undefined {
  const p = paramText(signature)
  if (p === null) return undefined
  const open = paramOpen(signature)
  let depth = 0
  let close = -1
  for (let i = open; i < signature.length; i++) {
    if (signature[i] === '(') depth++
    else if (signature[i] === ')') {
      depth--
      if (depth === 0) {
        close = i
        break
      }
    }
  }
  if (close < 0) return undefined
  const rest = signature.slice(close + 1).trim()
  if (!rest.startsWith(':')) return undefined
  const t = rest.slice(1).split('=>')[0].trim()
  return t || undefined
}

/** شکستن پارامترها در ویرگول‌های سطح صفر. */
export function splitTopLevel(text: string, sep = ','): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '(' || ch === '<' || ch === '{' || ch === '[') depth++
    else if (ch === ')' || ch === '>' || ch === '}' || ch === ']') depth--
    if (ch === sep && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) out.push(cur)
  return out.map((s) => s.trim()).filter(Boolean)
}

/**
 * حدس نوع از روی مقدار پیش‌فرض؛ چون `a = 2` در TypeScript یعنی عدد.
 * این حدس فقط برای نمایش است و در نمونهٔ فراخوانی هم به کار می‌آید.
 */
export function inferType(value: string): string {
  const v = value.trim()
  if (/^'.*'$/.test(v) || /^".*"$/.test(v) || /^`/.test(v)) return 'string'
  if (/^(true|false)$/.test(v)) return 'boolean'
  if (/^-?\d+(\.\d+)?$/.test(v)) return 'number'
  if (/^\[.*\]$/.test(v)) return 'unknown[]'
  if (/^\{/.test(v)) return 'object'
  return 'نوع نتیجه‌گیری‌شده'
}

/** خواندن یک پارامتر. */
export function parseParam(text: string): ApiParam | null {
  const t = text.trim().replace(/^\.\.\./, '')
  if (!t) return null
  const m = /^([A-Za-z_$][\w$]*)\s*(\?)?\s*(?::\s*([\s\S]+?))?(?:\s*=\s*([\s\S]+))?$/.exec(t)
  if (!m) return null
  let type = (m[3] ?? '').trim()
  const fallback = m[4]?.trim()
  if (!type && fallback) type = inferType(fallback)
  return {
    name: m[1],
    type: type || 'ناشناخته',
    optional: Boolean(m[2]) || fallback !== undefined,
    fallback,
    callback: type.includes('=>'),
  }
}

/** همهٔ پارامترهای یک امضا. */
export function parseParams(signature: string): ApiParam[] {
  const text = paramText(signature)
  if (!text || !text.trim()) return []
  return splitTopLevel(text)
    .map(parseParam)
    .filter((p): p is ApiParam => p !== null)
}

/* ───────────────────── خواندن یک فایل ───────────────────── */

const KINDS: { re: RegExp; kind: ApiKind }[] = [
  { re: /^export\s+(async\s+)?function\s+([A-Za-z_$][\w$]*)/, kind: 'function' },
  { re: /^export\s+(const|let)\s+([A-Za-z_$][\w$]*)/, kind: 'const' },
  { re: /^export\s+type\s+([A-Za-z_$][\w$]*)/, kind: 'type' },
  { re: /^export\s+interface\s+([A-Za-z_$][\w$]*)/, kind: 'type' },
  { re: /^export\s+class\s+([A-Za-z_$][\w$]*)/, kind: 'class' },
]

function kindOf(line: string): { kind: ApiKind; name: string } | null {
  if (line.startsWith('export {')) return { kind: 'reexport', name: 'ری‌اکسپورت' }
  for (const k of KINDS) {
    const m = k.re.exec(line)
    if (m) return { kind: k.kind, name: m[m.length - 1] }
  }
  return null
}

/** آیا این خط آغاز یک اعلان صادرشده است (نه ادامهٔ خط قبلی)؟ */
function startsExport(line: string): boolean {
  return /^export\s/.test(line)
}

/**
 * آیا مقدار این `const` یک تابع است؟ فقط آغاز مقدار پس از `=`
 * نگاه می‌شود: `(…) =>` یا `async (…) =>` یا `<T>(…) =>`.
 */
export function arrowValue(lines: string[], index: number): boolean {
  const first = lines[index] ?? ''
  const eq = first.indexOf('=')
  let rhs = eq >= 0 ? first.slice(eq + 1).trim() : ''
  if (!rhs) rhs = (lines[index + 1] ?? '').trim()
  if (!/^(async\s*)?(\(|<[^>]*>\s*\()/.test(rhs)) return false
  /* تا دو خط بعد، فلش باید پیدا شود */
  const window = [rhs, (lines[index + 1] ?? '').trim(), (lines[index + 2] ?? '').trim()].join(' ')
  return /=>/.test(window)
}

/** استخراج خروجی‌ها از متن یک فایل. */
export function parseExports(source: string): ApiExport[] {
  const lines = source.split('\n')
  const out: ApiExport[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!startsExport(line)) continue
    if (/^export\s+(default|\*|type\s*\{)/.test(line)) continue
    const k = kindOf(line)
    if (!k) continue

    const docBlock = commentAbove(lines, i)
    const cleaned = docBlock ? cleanDoc(docBlock.text) : { title: '', summary: '', doc: '' }
    const documented = Boolean(cleaned.title || cleaned.doc)

    if (k.kind === 'reexport') {
      const inner = /^export\s*\{([\s\S]*?)\}/.exec(lines.slice(i).join('\n'))
      const names = inner
        ? splitTopLevel(inner[1].replace(/\bas\b[\s\S]*?(?=,|$)/g, '')).map((s) => s.split(/\s+as\s+/)[0].trim())
        : []
      out.push({
        name: names[0] ?? 'ری‌اکسپورت',
        kind: 'reexport',
        signature: line.trim(),
        callable: false,
        title: cleaned.title || 'ری‌اکسپورت',
        summary: cleaned.summary,
        doc: cleaned.doc,
        params: [],
        line: i + 1,
        documented,
        group: names,
      })
      continue
    }

    const chunk = lines.slice(i, Math.min(lines.length, i + 30)).join('\n')
    let head = scanHead(chunk).replace(/\s+/g, ' ').trim()
    head = head
      .replace(/\s*\{$/, '')
      .replace(/\s*;$/, '')
      .trim()
    if (!head) continue

    /* امضای تابع‌گونه از نوع ثابت: `const f: (a: X) => Y` یا `const f = (a) => …` */
    /* فقط پیکان یا تابع، فراخواندنی است؛ `const X = parseStory(...)` ثابت است.
       ملاک، آغاز خودِ مقدار است نه هر `=` در بدنهٔ متن یا رشته‌ها. */
    const callable = k.kind === 'function' || (k.kind === 'const' && arrowValue(lines, i))
    let declaredType: string | undefined
    if (k.kind === 'const') {
      const m = /^export\s+(?:const|let)\s+\w+\s*:\s*([^=]+?)\s*$/.exec(head)
      if (m) declaredType = m[1].trim()
    }

    const params = callable ? parseParams(head) : []
    const returns = callable ? returnType(head) : undefined

    /* ثابت دارای نوع اعلام‌شده: امضا فقط نام و نوع است؛ بدنهٔ مقدار
       (مثلاً متن بلند یک داستان) جایی در مرجع نیست. */
    let signature = normaliseSignature(head)
    if (k.kind === 'const' && !callable && declaredType) {
      signature = `export const ${k.name}: ${declaredType}`
    } else if (k.kind === 'const' && !callable) {
      const rhs = head.slice(head.indexOf('=') + 1).trim()
      if (rhs.length > 80) signature = `export const ${k.name} = ${rhs.slice(0, 70)}…`
    }

    out.push({
      name: k.name,
      kind: k.kind,
      signature,
      callable,
      title: cleaned.title || k.name,
      summary: cleaned.summary || (documented ? '' : ''),
      doc: cleaned.doc,
      params,
      returns,
      line: i + 1,
      documented,
      declaredType,
    })
  }
  return out
}

/** یکدست‌کردن فاصله‌ها در امضا، بدون دست‌بردن به متن نوع. */
export function normaliseSignature(sig: string): string {
  return sig
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*:\s*/g, ': ')
    .replace(/\s*=>\s*/g, ' => ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** وابستگی‌های داخلی لایه را از روی `import`ها می‌خواند. */
export function localImports(source: string): string[] {
  const out = new Set<string>()
  const re = /from\s+['"]\.{1,2}\/(?:[\w-]+\/)*([\w.-]+?)(?:\.ts)?['"]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    const name = m[1]
    if (name !== 'apidocs' && name !== 'apiSource') out.add(name.endsWith('.ts') ? name : `${name}.ts`)
  }
  return [...out].sort()
}

/** خواندن یک فایل کامل به‌شکل یک ماژول مستند. */
export function parseModule(path: string, source: string): ApiModule {
  const file = path.split('/').pop() ?? path
  const header = fileHeader(source)
  /* پرونده‌هایی که قالب بخش‌دار دارند (تیتر میان خط‌های ───) چند عنوان
     داخلی هم دارند؛ خارج از قالب، بلوک‌های توضیح آغاز فایل مقدمه‌اند. */
  const firstBanner = source.match(/\/\*\*?\s*\n?\s*[─═-]{3,}[^\n]*/m)
  let intro = header.intro
  if (!firstBanner) {
    const blocks: string[] = []
    const re = /\/\*\*([\s\S]*?)\*\//g
    let m: RegExpExecArray | null
    while ((m = re.exec(source))) {
      const b = cleanDoc(m[1])
      if (b.title && b.doc) blocks.push(b.doc)
    }
    intro = blocks.slice(0, 3).join('\n\n')
  }
  return {
    file,
    path,
    title: header.title || file,
    intro,
    lines: source.split('\n').length,
    exports: parseExports(source),
    imports: localImports(source),
    dependents: [],
  }
}

/** خواندن همهٔ فایل‌ها و پر کردن رابطهٔ «چه کسی از چه کسی استفاده می‌کند». */
export function buildDocs(files: ApiSourceFile[]): ApiModule[] {
  const mods = files
    .filter((f) => !/(^|\/)(apidocs|apiSource)\.ts$/.test(f.path))
    .map((f) => parseModule(f.path, f.source))
    .sort((a, b) => a.file.localeCompare(b.file))
  const byFile = new Map(mods.map((m) => [m.file, m]))
  for (const m of mods) {
    for (const dep of m.imports) {
      const target = byFile.get(dep)
      if (target && !target.dependents.includes(m.file)) target.dependents.push(m.file)
    }
  }
  for (const m of mods) m.dependents.sort()
  return mods
}

/* ───────────────────── جست‌وجو و آمار ───────────────────── */

/** آمار کلی لایه. */
export function statsOf(mods: ApiModule[]): ApiStats {
  const all = mods.flatMap((m) => m.exports)
  const documented = all.filter((e) => e.documented).length
  return {
    modules: mods.length,
    exports: all.length,
    documented,
    coverage: all.length ? documented / all.length : 0,
    lines: mods.reduce((s, m) => s + m.lines, 0),
    functions: all.filter((e) => e.callable).length,
    types: all.filter((e) => e.kind === 'type').length,
    constants: all.filter((e) => e.kind === 'const' && !e.callable).length,
    hubs: mods
      .map((m) => ({ file: m.file, dependents: m.dependents.length }))
      .sort((a, b) => b.dependents - a.dependents || a.file.localeCompare(b.file))
      .slice(0, 5),
  }
}

/** یک نتیجهٔ جست‌وجو با دلیل تطابق. */
export type ApiHit = { module: string; item: ApiExport; score: number; why: string }

/**
 * جست‌وجوی سادهٔ وزن‌دار: نام دقیق > آغاز نام > نام جزئی > خلاصه > متن.
 * نتیجهٔ خالی هم پاسخ درست است؛ صفحه پیام روشن نشان می‌دهد.
 */
export function searchDocs(mods: ApiModule[], query: string, limit = 40): ApiHit[] {
  const q = foldFa(query)
  if (!q) return []
  const hits: ApiHit[] = []
  for (const m of mods) {
    for (const e of m.exports) {
      const name = foldFa(e.name)
      const sum = foldFa(e.summary)
      const doc = foldFa(e.doc)
      const file = foldFa(m.file)
      let score = 0
      let why = ''
      if (name === q) {
        score = 100
        why = 'نام دقیق'
      } else if (name.startsWith(q)) {
        score = 80
        why = 'آغاز نام'
      } else if (name.includes(q)) {
        score = 60
        why = 'بخشی از نام'
      } else if (sum.includes(q)) {
        score = 40
        why = 'خلاصه'
      } else if (doc.includes(q)) {
        score = 20
        why = 'متن توضیح'
      } else if (file.includes(q)) {
        score = 10
        why = 'نام فایل'
      }
      if (score > 0) hits.push({ module: m.file, item: e, score, why })
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name)).slice(0, limit)
}

/** خروجی‌های یک دسته را برمی‌گیرد. */
export function filterKind(mods: ApiModule[], kind: ApiKind | 'all'): ApiModule[] {
  if (kind === 'all') return mods
  return mods
    .map((m) => ({ ...m, exports: m.exports.filter((e) => e.kind === kind) }))
    .filter((m) => m.exports.length > 0)
}

/** گراف سادهٔ وابستگی برای نمایش. */
export function dependencyGraph(mods: ApiModule[]): { from: string; to: string }[] {
  const edges: { from: string; to: string }[] = []
  for (const m of mods) for (const d of m.imports) edges.push({ from: m.file, to: d })
  return edges
}

/* ───────────────────── نمونهٔ استفاده ───────────────────── */

/** مقدار نمونه بر اساس نوع، برای ساختن فراخوانی قابل‌خواندن. */
export function sampleValue(type: string): string {
  const t = type.trim()
  /* نوع اختیاری/تهی: روی هستهٔ اصلی تصمیم بگیر */
  if (t.endsWith('| null') || t.endsWith('| undefined')) {
    return sampleValue(t.replace(/\s*\|\s*(null|undefined)\s*$/, ''))
  }
  if (/^Vec(\b|\s|\[)/.test(t)) return 'v(0, 0)'
  if (/^Scene\b/.test(t)) return 'scene'
  if (/^boolean/.test(t)) return 'true'
  if (/^number/.test(t)) return '0'
  if (/^string/.test(t)) return "'…'"
  if (/^Vec\[\]|^Vec \[\]/.test(t)) return '[v(0, 0), v(1, 1)]'
  if (/\[\]$/.test(t)) return '[]'
  if (t.includes('=>')) return '(x) => x'
  if (/^\{/.test(t)) return '{ … }'
  if (/\|/.test(t)) return sampleValue(splitTopLevel(t, '|')[0] ?? t)
  return '…'
}

/**
 * یک فراخوانی نمونه از روی امضای واقعی.
 * برای توابع بدون پارامتر `()` و برای پارامترهای اختیاری فقط دو مورد
 * اول اجباری نوشته می‌شود تا نمونه کوتاه بماند.
 */
export function exampleCall(e: ApiExport): string {
  if (!e.callable) return e.signature
  const args = e.params
  const required = args.filter((p) => !p.optional)
  const optional = args.filter((p) => p.optional)
  const picked = [...required.slice(0, 4), ...(required.length <= 2 ? optional.slice(0, 1) : [])]
  return `${e.name}(${picked.map((p) => sampleValue(p.type)).join(', ')})`
}

/** نام فایل‌هایی که این خروجی را مصرف می‌کنند (تقریبی، از روی نام). */
export function usageOf(mods: ApiModule[], e: ApiExport): string[] {
  /* جست‌وجوی متنی روی امضاهای دیگر: نام تابع باید با `(` آمده باشد */
  const needle = new RegExp(`\\b${e.name}\\b`)
  const out: string[] = []
  for (const m of mods) {
    for (const other of m.exports) {
      if (other.name === e.name && other.signature === e.signature) continue
      if (needle.test(other.signature)) {
        out.push(`${m.file} :: ${other.name}`)
        break
      }
    }
  }
  return out.slice(0, 6)
}

/** متن کامل یک ماژول برای دکمهٔ «رونوشت» — امضاهای یک‌خطی. */
export function moduleToText(mod: ApiModule): string {
  const lines = [`# ${mod.file} — ${mod.title}`, '']
  if (mod.intro) lines.push(mod.intro, '')
  for (const e of mod.exports) {
    lines.push(`- ${e.summary || e.title}`)
    lines.push(`  ${e.signature}`)
  }
  return lines.join('\n')
}

/** همهٔ خروجی‌ها در یک فهرست تخت، برای نمای کلی فایل. */
export function flatExports(mods: ApiModule[]): { module: string; item: ApiExport }[] {
  return mods.flatMap((m) => m.exports.map((item) => ({ module: m.file, item })))
}

/** گروه‌بندی خروجی‌ها بر اساس حرف اول نام (لاتین یا «غیره»). */
export function groupByLetter(mods: ApiModule[]): { letter: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const m of mods) {
    for (const e of m.exports) {
      const c = e.name[0]
      const letter = c && /[A-Za-z]/.test(c) ? c.toUpperCase() : 'دیگر'
      counts.set(letter, (counts.get(letter) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([letter, count]) => ({ letter, count }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter))
}

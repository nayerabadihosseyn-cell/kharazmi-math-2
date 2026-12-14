/**
 * ─────────────────── برگهٔ بازبینی دبیر ریاضی ───────────────────
 * یک فایل HTML مستقل می‌سازد که همهٔ درس‌نامه و همهٔ سؤال‌های تمرین را
 * با پاسخ درست و دلیل هر گزینهٔ نادرست چاپ می‌کند، به‌همراه جای خالی
 * برای امضای بازبین. با آن، «بازبینی توسط دبیر» به یک کار مشخص و
 * قابل‌تحویل تبدیل می‌شود: یک فایل، یک نسخهٔ چاپی، یک امضا.
 *
 * چرا HTML و نه PDF؟ چون ابزار PDF در پروژه نیست و افزودن وابستگی تازه
 * ممنوع است. مرورگر خودش «چاپ → ذخیره به‌صورت PDF» را دارد.
 *
 * اجرا:  npm run review:sheet  →  dist-review/barresi-modares.html
 * ────────────────────────────────────────────────────────────────
 */

import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = new URL('..', import.meta.url).pathname
const entry = join(root, 'review-entry.ts')
const out = join(root, 'review-out')
const target = join(root, 'dist-review')

writeFileSync(
  entry,
  `import { chapters, allTopics } from './src/data/curriculum'
import { questions } from './src/data/questions'
import { LEVEL_LABEL, TOPIC_LABEL, ERROR_TAGS } from './src/data/types'
export const data = { chapters, allTopics, questions, LEVEL_LABEL, TOPIC_LABEL, ERROR_TAGS }
`,
)

const build = spawnSync(
  'npx',
  ['vite', 'build', '--ssr', 'review-entry.ts', '--outDir', 'review-out', '--emptyOutDir', '--logLevel', 'error'],
  { cwd: root, encoding: 'utf8' },
)
if (build.status !== 0) {
  console.error(build.stdout, build.stderr)
  process.exit(1)
}

const { data } = await import(join(out, 'review-entry.js'))
const { chapters, allTopics, questions, LEVEL_LABEL, TOPIC_LABEL } = data

/** رونویسی امن برای HTML. */
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

/** ارقام فارسی، مثل خود برنامه. */
const FA = '۰۱۲۳۴۵۶۷۸۹'
const fa = (v) => String(v).replace(/\d/g, (d) => FA[Number(d)])

/**
 * متن سؤال با $…$ نوشته شده. برای خوانایی روی کاغذ، همان متن می‌ماند
 * ولی علامت‌های دلار حذف می‌شوند تا معلم نشانه‌گذاری LaTeX نبیند.
 */
const plain = (s) => esc(String(s ?? '').replace(/\$/g, ''))

const LETTERS = ['الف', 'ب', 'ج', 'د']

const topicById = new Map(allTopics.map((t) => [t.id, t]))
/** پوشهٔ خروجی موقت را پاک می‌کند. */
const rmDir = (path) => spawnSync('rm', ['-rf', path])

/** شکل هندسی را به SVG ساده تبدیل می‌کند تا روی کاغذ هم دیده شود. */
function figureSvg(figure) {
  const parts = (figure.shapes ?? [])
    .map((s) => {
      switch (s.kind) {
        case 'segment':
        case 'line':
          return `<line x1="${s.from.x}" y1="${s.from.y}" x2="${s.to.x}" y2="${s.to.y}" stroke="#334155" stroke-width="${s.kind === 'line' ? 1 : 2}" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} />`
        case 'circle':
          return `<circle cx="${s.center.x}" cy="${s.center.y}" r="${s.radius}" fill="none" stroke="#334155" stroke-width="1.8" />`
        case 'point':
          return `<circle cx="${s.at.x}" cy="${s.at.y}" r="3" fill="#334155" />`
        case 'label':
          return `<text x="${s.at.x + (s.dx ?? 0)}" y="${s.at.y + (s.dy ?? -8)}" font-size="13" font-weight="700" text-anchor="middle">${esc(s.text)}</text>`
        case 'right-angle': {
          const u = { x: s.arm1.x - s.at.x, y: s.arm1.y - s.at.y }
          const v = { x: s.arm2.x - s.at.x, y: s.arm2.y - s.at.y }
          const lu = Math.hypot(u.x, u.y) || 1
          const lv = Math.hypot(v.x, v.y) || 1
          const k = s.size ?? 11
          const p1 = { x: s.at.x + (u.x / lu) * k, y: s.at.y + (u.y / lu) * k }
          const p2 = { x: s.at.x + (v.x / lv) * k, y: s.at.y + (v.y / lv) * k }
          const p3 = { x: p1.x + (v.x / lv) * k, y: p1.y + (v.y / lv) * k }
          return `<path d="M ${p1.x} ${p1.y} L ${p3.x} ${p3.y} L ${p2.x} ${p2.y}" fill="none" stroke="#334155" stroke-width="1.3" />`
        }
        default:
          return ''
      }
    })
    .join('')
  return `<svg viewBox="0 0 320 220" width="320" height="220" class="fig">${parts}</svg>
    ${figure.alt ? `<div class="muted">${esc(figure.alt)}</div>` : ''}`
}

/** یک بلوک درس را به متن خوانا روی کاغذ تبدیل می‌کند. */
function block(b) {
  switch (b.kind) {
    case 'figure':
      return figureSvg(b.figure)
    case 'p':
      return `<p>${plain(b.text)}</p>`
    case 'formula':
      return `<p class="formula">${plain(b.tex)}${b.caption ? ` <span class="muted">${plain(b.caption)}</span>` : ''}</p>`
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul'
      return `<${tag}>${b.items.map((it) => `<li>${plain(it)}</li>`).join('')}</${tag}>`
    }
    case 'note':
      return `<div class="note note--${esc(b.tone)}"><b>${plain(b.title)}</b> ${plain(b.text)}</div>`
    default:
      return ''
  }
}

const chaptersHtml = chapters
  .map((ch) => {
    const topics = allTopics.filter((t) => ch.topics.some((x) => x.id === t.id))
    const body = topics
      .map((t) => {
        const sections = t.sections
          .map(
            (s) => `
        <section class="section">
          <h4>${plain(s.heading)} <span class="lvl">${esc(LEVEL_LABEL[s.level ?? 'basic'] ?? '')}</span></h4>
          ${s.blocks.map(block).join('')}
        </section>`,
          )
          .join('')
        const examples = t.examples
          .map(
            (ex) => `
          <div class="example">
            <b>نمونهٔ حل‌شده — ${plain(ex.title)}</b>
            <p>${plain(ex.problem)}</p>
            ${ex.figure ? figureSvg(ex.figure) : ''}
            <ol>${ex.steps.map((st) => `<li>${plain(st.text)}${st.why ? `<span class="muted"> — ${plain(st.why)}</span>` : ''}</li>`).join('')}</ol>
            <p><b>پاسخ:</b> ${plain(ex.answer)}</p>
          </div>`,
          )
          .join('')
        const mistakes = t.mistakes
          .map(
            (m) => `
          <li><span class="wrong">${plain(m.wrong)}</span> ← <span class="right">${plain(m.right)}</span>
            <span class="muted">${plain(m.why)}</span></li>`,
          )
          .join('')
        const checks = t.checks
          .map(
            (c) => `
          <li>
            ${plain(c.question)} <span class="lvl">${esc(LEVEL_LABEL[c.level ?? 'basic'] ?? '')}</span>
            <div class="muted">پاسخ: ${plain(c.choices[c.correct])} — ${plain(c.explain)}</div>
          </li>`,
          )
          .join('')
        return `
      <article class="topic">
        <h3>${plain(t.title)} <span class="slug">${esc(t.id)}</span></h3>
        <p class="muted">${plain(t.subtitle)}</p>
        ${sections}
        ${examples ? `<div class="examples"><b>نمونه‌های حل‌شده</b>${examples}</div>` : ''}
        ${mistakes ? `<div class="checks"><b>خطاهای رایج</b><ul>${mistakes}</ul></div>` : ''}
        ${checks ? `<div class="checks"><b>خودآزمایی</b><ol>${checks}</ol></div>` : ''}
      </article>`
      })
      .join('')
    return `<h2>${plain(ch.title)} <span class="slug">${esc(ch.id)}</span></h2>${body}`
  })
  .join('')

const questionsHtml = questions
  .map((q, i) => {
    const choices = q.choices
      .map((c, ci) => {
        const isRight = ci === q.correct
        // wrongNotes به ترتیب گزینه‌های نادرست است، پس اندیسش با اندیس گزینه یکی نیست.
        const noteIndex = ci < q.correct ? ci : ci - 1
        const note = q.wrongNotes?.[noteIndex]?.note ?? ''
        return `
        <li class="${isRight ? 'right' : ''}">
          <b>${LETTERS[ci] ?? fa(ci + 1)})</b> ${plain(c)}
          ${
            isRight
              ? '<span class="tick">✔ پاسخ درست</span>'
              : `<span class="muted">↳ چرا این غلط است: ${plain(note)}</span>`
          }
        </li>`
      })
      .join('')
    return `
      <article class="question" id="${esc(q.id)}">
        <header>
          <span class="qid">${fa(i + 1)} · ${esc(q.id)}</span>
          <span class="meta">${plain(TOPIC_LABEL[q.topic] ?? q.topic)} · ${esc(LEVEL_LABEL[q.level ?? 'basic'] ?? '')} · ${plain(q.difficulty)}</span>
        </header>
        <p class="prompt">${plain(q.prompt)}</p>
        ${q.figure ? figureSvg(q.figure) : ''}
        <ol class="choices">${choices}</ol>
        <p class="solution"><b>راه‌حل:</b> ${plain(q.solution)}</p>
        <div class="verify">
          <label><input type="checkbox" /> پاسخ درست است</label>
          <label><input type="checkbox" /> همهٔ گزینه‌های نادرست با دلیلشان درست‌اند</label>
          <label><input type="checkbox" /> متن و شکل‌بندی بی‌ابهام است</label>
        </div>
      </article>`
  })
  .join('')

const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>برگهٔ بازبینی دبیر ریاضی — ریاضی‌یار نهم</title>
<style>
  :root { color-scheme: light; }
  body { font-family: Vazirmatn, Tahoma, sans-serif; line-height: 1.9; margin: 0 auto; max-width: 900px; padding: 24px; color: #1c2430; }
  h1 { font-size: 1.6rem; margin-bottom: 4px; }
  h2 { margin-top: 40px; border-bottom: 2px solid #cbd5e1; padding-bottom: 6px; }
  h3 { margin-top: 28px; }
  h4 { margin: 18px 0 6px; }
  .sub { color: #52606d; margin-top: 0; }
  .slug, .qid, .meta, .lvl { font-size: 0.78rem; color: #52606d; font-family: monospace; }
  .lvl { border: 1px solid #cbd5e1; border-radius: 4px; padding: 0 4px; }
  .section { border-inline-start: 3px solid #e2e8f0; padding-inline-start: 12px; margin-bottom: 16px; }
  .example, .pitfall { background: #f8fafc; border-radius: 6px; padding: 8px 10px; margin-top: 6px; }
  .question { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; break-inside: avoid; }
  .question header { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .prompt { font-weight: 600; margin: 8px 0; }
  .choices { list-style: none; padding: 0; }
  .choices li { padding: 4px 0; border-bottom: 1px dashed #e2e8f0; }
  .choices li.right { background: #effaf3; }
  .tick { color: #1a7f45; font-size: 0.8rem; margin-inline-start: 6px; }
  .muted { color: #52606d; font-size: 0.85rem; }
  .solution { background: #f1f5f9; border-radius: 6px; padding: 8px 10px; }
  .verify { display: grid; gap: 4px; margin-top: 8px; font-size: 0.85rem; }
  .howto { background: #fffbe6; border: 1px solid #f0d98c; border-radius: 8px; padding: 12px 14px; }
  .sign { border-top: 2px dashed #94a3b8; margin-top: 40px; padding-top: 16px; display: grid; gap: 24px; grid-template-columns: 1fr 1fr; }
  .sign div { border-bottom: 1px solid #94a3b8; height: 40px; }
  @media print {
    body { max-width: none; padding: 0; font-size: 11pt; }
    .howto, .verify { display: none; }
    .question, .section { break-inside: avoid; }
    a { color: inherit; text-decoration: none; }
  }
</style>
</head>
<body>
  <h1>برگهٔ بازبینی محتوا — ریاضی‌یار نهم</h1>
  <p class="sub">${fa(allTopics.length)} مبحث · ${fa(questions.length)} سؤال · نسخهٔ ${fa(new Date().toISOString().slice(0, 10))}</p>

  <div class="howto">
    <b>چطور این برگه را بررسی کنم؟</b>
    <ol>
      <li>هر مبحث را بخوانید: متن درس، نمونهٔ حل‌شده و «خطای رایج» با کتاب درسی هم‌خوان باشد.</li>
      <li>سر هر سؤال: پاسخ علامت‌خورده را حساب کنید. سه کادر تأیید کنار هر سؤال همان چیزی است که باید تیک بخورد.</li>
      <li>هر جا ایراد دیدید، شناسهٔ سؤال (مثل <code>q-s1-11</code>) را یادداشت کنید؛ همان شناسه در کد فایل <code>src/data/questions*.ts</code> است.</li>
      <li>برای PDF: در مرورگر <b>Ctrl+P</b> و «ذخیره به‌صورت PDF». کادرهای تأیید در چاپ پنهان می‌شوند تا برگه تمیز بماند.</li>
    </ol>
  </div>

  <div class="sign">
    <div>نام و امضای بازبین</div>
    <div>تاریخ بازبینی</div>
  </div>

  <h2>بخش الف — درس‌نامه</h2>
  ${chaptersHtml}

  <h2>بخش ب — بانک سؤال با پاسخ و دلیل خطا</h2>
  ${questionsHtml}

  <div class="sign">
    <div>جمع‌بندی و ایرادهای کلی</div>
    <div>تأیید نهایی محتوا</div>
  </div>
</body>
</html>
`

mkdirSync(target, { recursive: true })
const file = join(target, 'barresi-modares.html')
writeFileSync(file, html)

/** هیچ فایل نهایی نباید متن خالی یا نشانهٔ ترجمهٔ ناقص داشته باشد. */
const problems = []
if ((html.match(/class="question"/g) ?? []).length !== questions.length)
  problems.push('شمار سؤال‌های برگه با بانک نمی‌خواند')
if ((html.match(/class="section"/g) ?? []).length !== allTopics.reduce((a, t) => a + t.sections.length, 0))
  problems.push('شمار بخش‌های برگه با درس‌نامه نمی‌خواند')
const emptyNotes = html.match(/چرا این غلط است:\s*<span/g) ?? []
if (emptyNotes.length) problems.push(`${emptyNotes.length} گزینهٔ نادرست بدون دلیل خطا`)
if (html.includes('undefined') || html.includes('[object Object]'))
  problems.push('مقدار undefined یا شیء در برگه چاپ شده')

/* پاک‌سازی ورودی و خروجی میانی، پس از ساختن فایل نهایی */
rmDir(entry)
rmDir(out)

console.log(`  ✓ برگه ساخته شد: ${file.replace(root, '')}`)
console.log(`  · ${fa(allTopics.length)} مبحث، ${fa(questions.length)} سؤال`)

if (problems.length) {
  console.error('\n✗ برگهٔ بازبینی ناقص است:')
  for (const p of problems) console.error(`  • ${p}`)
  process.exit(1)
}
console.log('✓ هیچ گزینهٔ نادرستی بی‌دلیل نمانده و هیچ مقدار خالی چاپ نشده است.')

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Breadcrumb, Card, type BadgeTone } from '../components/Surfaces'
import { TextInput } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { geometrySources } from '../lib/geo/apiSource'
import {
  buildDocs,
  exampleCall,
  filterKind,
  flatExports,
  foldFa,
  groupByLetter,
  moduleToText,
  searchDocs,
  statsOf,
  usageOf,
  type ApiKind,
  type ApiModule,
} from '../lib/geo/apidocs'
import './lab.css'

/**
 * ─────────────────── مرجع API لایهٔ هندسه ───────────────────
 * صفحه‌ای که همهٔ توابع، ثابت‌ها و نوع‌های `src/lib/geo/*.ts` را نشان
 * می‌دهد. محتوا از خود کد خوانده می‌شود، پس هر تغییری در امضاها
 * همین‌جا دیده می‌شود.
 *
 * چرا این صفحه؟
 *   کمتر کسی حوصله دارد ۲۳ فایل را باز کند تا بداند `inspectPoints`
 *   چه می‌گیرد. با جست‌وجو و امضای آماده، افزودن یک ابزار تازه سریع‌تر
 *   است و کسی دوباره تابع موجود را نمی‌نویسد.
 */

const KIND_LABEL: Record<ApiKind, string> = {
  function: 'تابع',
  const: 'ثابت',
  type: 'نوع',
  class: 'کلاس',
  reexport: 'ری‌اکسپورت',
}

const KIND_TONE: Record<ApiKind, BadgeTone> = {
  function: 'brand',
  const: 'info',
  type: 'ok',
  class: 'warn',
  reexport: 'neutral',
}

type KindFilter = ApiKind | 'all'

export function LabApi() {
  const files = useMemo(() => geometrySources(), [])
  const mods = useMemo(() => buildDocs(files), [files])
  const stats = useMemo(() => statsOf(mods), [mods])

  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<KindFilter>('all')
  const [openFile, setOpenFile] = useState<string | null>(null)
  const [openSymbol, setOpenSymbol] = useState<string | null>(null)
  const [copied, setCopied] = useState('')

  const hits = useMemo(() => searchDocs(mods, query), [mods, query])
  const byLetter = useMemo(() => groupByLetter(mods), [mods])

  const visible: ApiModule[] = useMemo(() => {
    if (foldFa(query)) {
      const names = new Set(hits.map((h) => `${h.module}:${h.item.name}:${h.item.line}`))
      return mods
        .map((m) => ({
          ...m,
          exports: m.exports.filter((e) => names.has(`${m.file}:${e.name}:${e.line}`)),
        }))
        .filter((m) => m.exports.length > 0)
    }
    return filterKind(mods, kind)
  }, [mods, query, kind, hits])

  const shown = visible.reduce((s, m) => s + m.exports.length, 0)

  async function copy(text: string, tag: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(tag)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied('')
    }
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آزمایشگاه', to: '/lab' }, { label: 'مرجع API' }]} />

      <div className="page-head">
        <div>
          <h1>مرجع API لایهٔ هندسه</h1>
          <p>
            همهٔ تابع‌ها، ثابت‌ها و نوع‌های آزمایشگاه، همراه با امضای واقعی و نمونهٔ فراخوانی. این صفحه از خود کد ساخته
            می‌شود؛ چیزی در آن دستی نوشته نشده که با کد ناهمخوان شود.
          </p>
        </div>
        <Badge tone="brand" icon="◇">
          {toFaDigits(stats.modules)} فایل · {toFaDigits(stats.exports)} نماد
        </Badge>
      </div>

      <div className="api-stats" role="list">
        <StatTile label="فایل ماژول" value={toFaDigits(stats.modules)} note="همه در src/lib/geo" />
        <StatTile label="نماد صادرشده" value={toFaDigits(stats.exports)} note="تابع، ثابت، نوع" />
        <StatTile label="تابع فراخواندنی" value={toFaDigits(stats.functions)} note="شامل const تابع‌گونه" />
        <StatTile
          label="دارای توضیح"
          value={`${toFaDigits(Math.round(stats.coverage * 100))}٪`}
          note={`${toFaDigits(stats.documented)} از ${toFaDigits(stats.exports)}`}
        />
        <StatTile label="خط کد لایه" value={toFaDigits(stats.lines)} note="بدون بقیهٔ سامانه" />
      </div>

      <Card title="جست‌وجو در مرجع" subtitle="نام تابع، بخشی از نام، یا کلمه‌ای از توضیح فارسی">
        <div className="api-search">
          <TextInput
            label="جست‌وجو"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpenSymbol(null)
            }}
            placeholder="مثلاً Circumcenter یا تقاطع"
          />
          <div className="api-kinds" role="group" aria-label="نوع نماد">
            {(['all', 'function', 'const', 'type', 'class'] as KindFilter[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`chip${kind === k ? ' chip--active' : ''}`}
                aria-pressed={kind === k}
                onClick={() => {
                  setKind(k)
                  setQuery('')
                }}
              >
                {k === 'all' ? 'همه' : KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        <p className="api-count" aria-live="polite">
          {foldFa(query)
            ? `${toFaDigits(hits.length)} نتیجه برای «${query}»`
            : `${toFaDigits(shown)} نماد در ${toFaDigits(visible.length)} فایل`}
        </p>
        {foldFa(query) && hits.length > 0 && (
          <ol className="api-hitlist">
            {hits.slice(0, 8).map((h) => (
              <li key={`${h.module}:${h.item.name}:${h.item.line}`}>
                <button
                  type="button"
                  className="api-hit"
                  onClick={() => {
                    setOpenFile(h.module)
                    setOpenSymbol(`${h.module}:${h.item.name}:${h.item.line}`)
                  }}
                >
                  <span className="api-hit__name math" dir="ltr">
                    {h.item.name}
                  </span>
                  <span className="api-hit__file">{h.module}</span>
                  <span className="api-hit__why">{h.why}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="api-layout">
        <aside className="api-side">
          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>فایل‌ها</h2>
              <span className="text-xs text-muted">{toFaDigits(mods.length)}</span>
            </div>
            <ul className="api-filelist">
              {mods.map((m) => (
                <li key={m.file}>
                  <button
                    type="button"
                    className={`ggb-row${openFile === m.file ? ' ggb-row--on' : ''}`}
                    aria-pressed={openFile === m.file}
                    onClick={() => {
                      setOpenFile(openFile === m.file ? null : m.file)
                      setOpenSymbol(null)
                    }}
                  >
                    <span className="ggb-row__icon" aria-hidden="true">
                      ▸
                    </span>
                    <span className="ggb-row__name" dir="ltr">
                      {m.file}
                    </span>
                    <span className="ggb-row__def">{toFaDigits(m.exports.length)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>پرارجاع‌ترین‌ها</h2>
            </div>
            <ul className="api-hubs">
              {stats.hubs.map((h) => (
                <li key={h.file}>
                  <span dir="ltr">{h.file}</span>
                  <span className="text-muted">{toFaDigits(h.dependents)} وابسته</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ggb-panel">
            <div className="ggb-panel__head">
              <h2>پراکندگی حروف</h2>
            </div>
            <ul className="api-letters">
              {byLetter.slice(0, 12).map((g) => (
                <li key={g.letter}>
                  <span className="math" dir="ltr">
                    {g.letter}
                  </span>
                  <span className="api-letterbar" aria-hidden="true">
                    <span style={{ width: `${Math.round((g.count / (byLetter[0]?.count || 1)) * 100)}%` }} />
                  </span>
                  <span className="text-xs text-muted">{toFaDigits(g.count)}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="api-main">
          {visible.length === 0 && (
            <Card title="چیزی پیدا نشد" subtitle="عبارت دیگری را امتحان کن">
              <p className="text-sm text-muted">
                جست‌وجو روی نام نماد، خلاصه و متن توضیح کار می‌کند. اگر نام را نمی‌دانی، از فهرست فایل‌ها شروع کن.
              </p>
            </Card>
          )}

          {visible.map((m) => {
            const opened = openFile === m.file
            const shownExports = opened ? m.exports : m.exports.slice(0, 6)
            return (
              <section key={m.file} className={`api-module${opened ? ' api-module--open' : ''}`}>
                <header className="api-module__head">
                  <div>
                    <h2 className="api-module__title">
                      <span className="math" dir="ltr">
                        {m.file}
                      </span>
                      <span className="api-module__fa">{m.title}</span>
                    </h2>
                    {m.intro && <p className="api-module__intro">{firstParagraph(m.intro)}</p>}
                    <p className="api-module__meta">
                      {toFaDigits(m.exports.length)} نماد · {toFaDigits(m.lines)} خط
                      {m.dependents.length > 0 && <> · {toFaDigits(m.dependents.length)} فایل از آن استفاده می‌کند</>}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ggb-mini"
                    onClick={() => {
                      setOpenFile(opened ? null : m.file)
                      setOpenSymbol(null)
                    }}
                  >
                    {opened ? 'بستن فایل' : 'همهٔ نمادها'}
                  </button>
                </header>

                <ul className="api-symbols">
                  {shownExports.map((e) => {
                    const key = `${m.file}:${e.name}:${e.line}`
                    const isOpen = openSymbol === key
                    return (
                      <li key={key} className={`api-symbol${isOpen ? ' api-symbol--open' : ''}`}>
                        <button
                          type="button"
                          className="api-symbol__head"
                          aria-expanded={isOpen}
                          onClick={() => setOpenSymbol(isOpen ? null : key)}
                        >
                          <Badge tone={KIND_TONE[e.kind]}>{KIND_LABEL[e.kind]}</Badge>
                          <span className="api-symbol__name math" dir="ltr">
                            {e.name}
                          </span>
                          <span className="api-symbol__title">{e.title}</span>
                          {!e.documented && <span className="api-symbol__nodoc">بی‌توضیح</span>}
                        </button>

                        {isOpen && (
                          <div className="api-symbol__body">
                            <pre className="api-sig" dir="ltr">
                              <code>{e.signature}</code>
                            </pre>

                            {e.doc && <p className="api-doc">{e.doc}</p>}

                            {e.params.length > 0 && (
                              <table className="api-params">
                                <thead>
                                  <tr>
                                    <th scope="col">پارامتر</th>
                                    <th scope="col">نوع</th>
                                    <th scope="col">توضیح</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {e.params.map((p) => (
                                    <tr key={p.name}>
                                      <td className="math" dir="ltr">
                                        {p.name}
                                        {p.optional ? '؟' : ''}
                                      </td>
                                      <td className="math" dir="ltr">
                                        {p.type}
                                      </td>
                                      <td>
                                        {p.fallback !== undefined
                                          ? `پیش‌فرض: ${p.fallback}`
                                          : p.optional
                                            ? 'اختیاری'
                                            : 'لازم'}
                                        {p.callback ? ' — تابع' : ''}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}

                            {e.returns && (
                              <p className="api-returns">
                                برمی‌گرداند:{' '}
                                <span className="math" dir="ltr">
                                  {e.returns}
                                </span>
                              </p>
                            )}

                            {e.callable && (
                              <div className="api-example">
                                <span className="api-example__label">نمونهٔ فراخوانی</span>
                                <code dir="ltr">{exampleCall(e)}</code>
                                <button type="button" className="ggb-mini" onClick={() => copy(exampleCall(e), key)}>
                                  {copied === key ? 'رونوشت شد' : 'رونوشت'}
                                </button>
                              </div>
                            )}

                            {usageOf(mods, e).length > 0 && (
                              <p className="api-usage">
                                استفاده می‌شود در:{' '}
                                {usageOf(mods, e).map((u, i) => (
                                  <span key={u}>
                                    {i > 0 && '، '}
                                    <span className="math" dir="ltr">
                                      {u}
                                    </span>
                                  </span>
                                ))}
                              </p>
                            )}

                            {e.kind === 'reexport' && e.group && e.group.length > 0 && (
                              <p className="api-usage">
                                نام‌های هم‌نوع:{' '}
                                <span className="math" dir="ltr">
                                  {e.group.join(', ')}
                                </span>
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>

                {!opened && m.exports.length > shownExports.length && (
                  <button type="button" className="ggb-mini api-more" onClick={() => setOpenFile(m.file)}>
                    {toFaDigits(m.exports.length - shownExports.length)} نماد دیگر
                  </button>
                )}

                {opened && (
                  <div className="api-module__foot">
                    <button type="button" className="ggb-mini" onClick={() => copy(moduleToText(m), `mod:${m.file}`)}>
                      {copied === `mod:${m.file}` ? 'رونوشت شد' : 'رونوشت فهرست ماژول'}
                    </button>
                    <Link className="api-back" to="/lab">
                      بازگشت به کارگاه
                    </Link>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </div>

      <Card
        title="چطور از این لایه استفاده کنیم؟"
        subtitle="قاعدهٔ ساده‌ای که همهٔ ابزارهای آزمایشگاه روی آن ساخته شده‌اند"
      >
        <ol className="api-rules">
          <li>
            <strong>
              محاسبه در{' '}
              <span className="math" dir="ltr">
                lib/geo
              </span>
              ، نمایش در کامپوننت.
            </strong>{' '}
            هر کامپوننت فقط صحنه و ارزیابی را می‌گیرد و رسم می‌کند؛ هیچ فرمول هندسی داخل JSX نیست.
          </li>
          <li>
            <strong>نتیجهٔ خالص.</strong> تابع‌های این لایه صحنه یا عدد نو برمی‌گردانند و صحنهٔ ورودی را تغییر نمی‌دهند؛
            پس آزمون‌پذیرند و واگرد ساده است.
          </li>
          <li>
            <strong>تباهیدگی صریح.</strong> وقتی ساختنی ممکن نیست (مثلاً سه نقطهٔ هم‌خط)، خروجی <code>null</code> یا پیام
            روشن است، نه عدد بی‌معنا.
          </li>
          <li>
            <strong>
              هر تابع خروجی‌گرفته‌شده در{' '}
              <span className="math" dir="ltr">
                scripts/geocheck.mjs
              </span>{' '}
              آزمون دارد.
            </strong>{' '}
            اگر تابعی اضافه شد و آزمونی نداشت، ادعای «کار می‌کند» پشتوانه ندارد.
          </li>
        </ol>
        <p className="text-xs text-muted">
          شمار خطوط همین لایه در بالای صفحه از خود فایل‌ها شمرده شده است؛ عدد ثابت در متن نیست.
        </p>
      </Card>
    </div>
  )
}

function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="api-stat" role="listitem">
      <span className="api-stat__label">{label}</span>
      <span className="api-stat__value">{value}</span>
      <span className="api-stat__note">{note}</span>
    </div>
  )
}

/** تنها بند نخست، تا کارت فایل شلوغ نشود. */
function firstParagraph(text: string): string {
  const p = text.split('\n\n')[0].replace(/\n/g, ' ').trim()
  return p.length > 220 ? `${p.slice(0, 217)}…` : p
}

/** فهرست تخت همهٔ خروجی‌ها — برای ارجاع سریع در جای دیگر. */
export function allApiNames(): string[] {
  return flatExports(buildDocs(geometrySources())).map((x) => x.item.name)
}

/** امضای یک نماد با نامش، برای جست‌وجوی بیرونی. */
export function apiSignature(name: string): string | null {
  const all = flatExports(buildDocs(geometrySources()))
  const hit = all.find((x) => x.item.name === name)
  return hit ? hit.item.signature : null
}

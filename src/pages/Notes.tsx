import { useEffect, useMemo, useRef, useState } from 'react'
import { TOPIC_LABEL } from '../data/types'
import type { TopicId } from '../data/types'
import { Badge, Breadcrumb, Card, Empty } from '../components/Surfaces'
import { Button } from '../components/Button'
import { Select, TextArea, TextInput } from '../components/Field'
import { toFaDigits, faDate } from '../components/Num'
import {
  allTags,
  attachStorageSync,
  createNote,
  deleteNote,
  exportNotes,
  getNotes,
  getStorageError,
  importNotes,
  parseTags,
  saveNote,
  searchNotes,
  subscribeNotes,
  toggleFavorite,
} from '../lib/notes'
import type { Note, SortMode } from '../lib/notes'
import './notes.css'

const TOPIC_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'بدون مبحث' },
  { value: 'sets-intro', label: TOPIC_LABEL['sets-intro'] },
  { value: 'sets-ops', label: TOPIC_LABEL['sets-ops'] },
  { value: 'inclusion-exclusion', label: TOPIC_LABEL['inclusion-exclusion'] },
  { value: 'applied', label: TOPIC_LABEL.applied },
]

export function Notes() {
  const [state, setState] = useState(getNotes)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [onlyFav, setOnlyFav] = useState(false)
  const [sort, setSort] = useState<SortMode>('updated')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const off = subscribeNotes(() => setState(getNotes()))
    const detach = attachStorageSync()
    return () => {
      off()
      detach()
    }
  }, [])

  const notes = state.notes
  const visible = useMemo(() => searchNotes(notes, { query, tag, onlyFav, sort }), [notes, query, tag, onlyFav, sort])
  const tags = useMemo(() => allTags(notes), [notes])
  const selected = notes.find((n) => n.id === selectedId) ?? null

  function add() {
    const n = createNote()
    setSelectedId(n.id)
    setMessage(null)
  }

  /** حالت خالی: فقط یک نکته ساخته می‌شود و در ویرایشگر باز می‌شود. */
  function startFirstNote() {
    const n = createNote()
    setSelectedId(n.id)
    setMessage({ tone: 'ok', text: 'نکتهٔ تازه ساخته شد — عنوان و متن را بنویس، خودکار ذخیره می‌شود.' })
  }

  function remove(n: Note) {
    deleteNote(n.id)
    if (selectedId === n.id) setSelectedId(null)
    setMessage({ tone: 'ok', text: 'نکته حذف شد.' })
  }

  function doExport() {
    const blob = new Blob([exportNotes()], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `riazi-yar-notes-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ tone: 'ok', text: 'فایل پشتیبان ساخته شد.' })
  }

  async function doImport(file: File) {
    const text = await file.text()
    const r = importNotes(text)
    setMessage(r.error ? { tone: 'bad', text: r.error } : { tone: 'ok', text: `${toFaDigits(r.added)} نکته اضافه شد.` })
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'دفترچهٔ نکته' }]} />

      <div className="page-head">
        <div>
          <h1>دفترچهٔ نکته</h1>
          <p>
            نکته‌های خودت را بنویس، برچسب بزن و جست‌وجو کن. همه‌چیز روی همین دستگاه می‌ماند — با پاک‌کردن دادهٔ مرورگر
            از بین می‌رود، پس برای نگهداری بلندمدت از فایل پشتیبان استفاده کن.
          </p>
        </div>
        <Button onClick={add} leading="+">
          نکتهٔ تازه
        </Button>
      </div>

      {notes.length === 0 ? (
        <Empty
          icon="🗒"
          title="دفترچه خالی است"
          action={
            <Button variant="primary" onClick={startFirstNote}>
              نوشتن اولین نکته
            </Button>
          }
        >
          هر چیزی که ارزش یادآوری دارد: یک قاعده، یک خطای پرتکرار، یا یک مثال که خودت حل کردی.
        </Empty>
      ) : (
        <div className="notes-layout">
          {/* ─────────── ستون فهرست ─────────── */}
          <aside className="notes-side" aria-label="فهرست نکته‌ها">
            <div className="notes-filters">
              <TextInput
                label="جست‌وجو"
                placeholder="در عنوان، متن و برچسب‌ها…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="notes-filters__row">
                <Select label="ترتیب" value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                  <option value="updated">آخرین ویرایش</option>
                  <option value="created">تازه‌ترین</option>
                  <option value="title">الفبا</option>
                </Select>
                <button
                  type="button"
                  className={`chip${onlyFav ? ' chip--active' : ''}`}
                  aria-pressed={onlyFav}
                  onClick={() => setOnlyFav((v) => !v)}
                >
                  ★ نشان‌شده ({toFaDigits(notes.filter((n) => n.favorite).length)})
                </button>
              </div>

              {tags.length > 0 && (
                <div className="notes-tags">
                  {tag && (
                    <button type="button" className="chip chip--active" onClick={() => setTag(null)}>
                      پاک‌کردن فیلتر ✕
                    </button>
                  )}
                  {tags.map((t) => (
                    <button
                      key={t.tag}
                      type="button"
                      className={`chip chip--tag${tag === t.tag ? ' chip--active' : ''}`}
                      aria-pressed={tag === t.tag}
                      onClick={() => setTag(tag === t.tag ? null : t.tag)}
                    >
                      {t.tag} <span className="chip__count">{toFaDigits(t.count)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p className="notes-count text-xs text-muted">
              {toFaDigits(visible.length)} از {toFaDigits(notes.length)} نکته
            </p>

            {visible.length === 0 ? (
              <p className="text-sm text-muted notes-empty-filter">
                هیچ نکته‌ای با این فیلتر پیدا نشد.{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setQuery('')
                    setTag(null)
                    setOnlyFav(false)
                  }}
                >
                  پاک‌کردن فیلترها
                </button>
              </p>
            ) : (
              <ul className="notes-list">
                {visible.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={`notes-item${selectedId === n.id ? ' notes-item--active' : ''}`}
                      onClick={() => setSelectedId(n.id)}
                      aria-current={selectedId === n.id ? 'true' : undefined}
                    >
                      <span className="notes-item__top">
                        <span className="notes-item__title">{n.title.trim() || 'بدون عنوان'}</span>
                        {n.favorite && (
                          <span className="notes-item__star" aria-label="نشان‌شده">
                            ★
                          </span>
                        )}
                      </span>
                      <span className="notes-item__preview">{n.body.trim().slice(0, 80) || 'خالی'}</span>
                      <span className="notes-item__meta">
                        {n.topic ? TOPIC_LABEL[n.topic as TopicId] : 'بدون مبحث'} · {faDate(n.updatedAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="notes-io">
              <Button variant="ghost" size="sm" onClick={doExport}>
                پشتیبان (JSON)
              </Button>
              <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
                بازگردانی
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void doImport(f)
                  e.target.value = ''
                }}
              />
            </div>
            {message && (
              <p className={`notes-msg notes-msg--${message.tone}`} role="status">
                {message.text}
              </p>
            )}
          </aside>

          {/* ─────────── ستون ویرایش ─────────── */}
          <section className="notes-main" aria-label="ویرایش نکته">
            {selected ? (
              <NoteEditor key={selected.id} note={selected} onDelete={() => remove(selected)} />
            ) : (
              <Card>
                <div className="notes-placeholder">
                  <p className="text-sm text-muted">یک نکته را از فهرست انتخاب کن، یا نکتهٔ تازه بساز.</p>
                  <Button variant="primary" onClick={add}>
                    نکتهٔ تازه
                  </Button>
                </div>
              </Card>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════ ویرایشگر ═══════════════════════════ */

function NoteEditor({ note, onDelete }: { note: Note; onDelete: () => void }) {
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  const [tagsInput, setTagsInput] = useState(note.tags.join('، '))
  const [topic, setTopic] = useState(note.topic ?? '')
  const [confirm, setConfirm] = useState(false)
  const [saved, setSaved] = useState<'idle' | 'pending' | 'done' | 'failed'>('idle')
  const timer = useRef<number | null>(null)

  // ذخیرهٔ خودکار با تأخیر کوتاه — تا کاربر مجبور نباشد دکمه بزند.
  useEffect(() => {
    setSaved('pending')
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const ok = saveNote(note.id, {
        title,
        body,
        tags: parseTags(tagsInput),
        topic: topic || null,
      })
      setSaved(ok ? 'done' : 'failed')
    }, 500)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, body, tagsInput, topic])

  const words = body.trim() ? body.trim().split(/\s+/).length : 0

  return (
    <Card>
      <div className="editor">
        <div className="editor__head">
          <span className="text-xs text-muted">
            آخرین ویرایش: {faDate(note.updatedAt)} · {toFaDigits(words)} واژه
          </span>
          <div className="row">
            <Button variant="ghost" size="sm" onClick={() => toggleFavorite(note.id)} aria-pressed={note.favorite}>
              {note.favorite ? '★ نشان‌شده' : '☆ نشان‌کردن'}
            </Button>
            <span className={`editor__save editor__save--${saved}`} role="status">
              {saved === 'pending'
                ? 'در حال ذخیره…'
                : saved === 'done'
                  ? '✓ ذخیره شد'
                  : saved === 'failed'
                    ? '⚠ ذخیره نشد'
                    : ''}
            </span>
          </div>
        </div>

        <TextInput
          label="عنوان"
          placeholder="مثلاً: چرا {0} تهی نیست"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <TextArea
          label="متن نکته"
          placeholder="قاعده، مثال، یا خطایی که نمی‌خواهی دوباره تکرار کنی…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          hint="متن ساده. برای فرمول می‌توانی از نمادهای ریاضی استفاده کنی."
        />

        <TextInput
          label="برچسب‌ها"
          placeholder="کسر، رادیکال، خطای رایج"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          hint="با ویرگول یا فاصله جدا کن. حداکثر ۸ برچسب."
        />

        <Select label="مبحث مرتبط" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPIC_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>

        {saved === 'failed' && (
          <p className="notes-msg notes-msg--bad" role="alert">
            {getStorageError() ?? 'ذخیره در حافظهٔ مرورگر ممکن نشد.'}
          </p>
        )}

        <div className="editor__foot">
          {confirm ? (
            <>
              <span className="text-sm">این نکته پاک شود؟ برگشت‌پذیر نیست.</span>
              <Button variant="danger" size="sm" onClick={onDelete}>
                بله، پاک کن
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>
                انصراف
              </Button>
            </>
          ) : (
            <>
              <Badge tone="info">ذخیرهٔ خودکار فعال است</Badge>
              <Button variant="ghost" size="sm" onClick={() => setConfirm(true)}>
                حذف نکته
              </Button>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}

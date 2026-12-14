import { useMemo, useState } from 'react'
import { useApp } from '../state'
import { allTopics, findTopic } from '../data/curriculum'
import { Card, Empty, PageHead, Status, Banner } from '../components/ui'
import { faDate, toFa } from '../lib/format'

export default function Notes() {
  const { state, addNote, updateNote, removeNote } = useApp()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ title: '', body: '', tags: '', topicId: '' })

  const tags = useMemo(() => Array.from(new Set(state.notes.flatMap((n) => n.tags))).filter(Boolean), [state.notes])

  const filtered = state.notes.filter((n) => {
    if (tag && !n.tags.includes(tag)) return false
    if (q && !`${n.title} ${n.body} ${n.tags.join(' ')}`.includes(q)) return false
    return true
  })

  const save = () => {
    if (!draft.title.trim() && !draft.body.trim()) return
    addNote({
      title: draft.title.trim() || 'بدون عنوان',
      body: draft.body,
      tags: draft.tags.split(/[,،\s]+/).filter(Boolean),
      topicId: draft.topicId || undefined,
      pinned: false,
    })
    setDraft({ title: '', body: '', tags: '', topicId: '' })
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="دفترچهٔ نکته‌نویسی"
        desc="نکته‌ها را دسته‌بندی، جست‌وجو و ویرایش کن. همهٔ یادداشت‌ها روی همین دستگاه ذخیره می‌شوند و آفلاین در دسترس‌اند."
        badge={<Status value="فعال" />}
      />

      <Banner kind="info" title="حریم خصوصی و همگام‌سازی">
        یادداشت‌ها فقط در حافظهٔ مرورگر همین دستگاه ذخیره می‌شوند. همگام‌سازی امن میان دستگاه‌ها پس از اتصال پشتیبان
        امکان‌پذیر است و در حالت فعلی <strong>فعال نیست</strong>.
      </Banner>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(300px,380px)', alignItems: 'start' }}>
        <div className="stack">
          <Card title="جست‌وجو و فیلتر">
            <div className="row" style={{ gap: 8 }}>
              <input className="input" style={{ flex: 1 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو در عنوان و متن…" aria-label="جست‌وجوی یادداشت" />
              <select className="input" style={{ width: 160 }} value={tag} onChange={(e) => setTag(e.target.value)} aria-label="فیلتر دسته">
                <option value="">همهٔ دسته‌ها</option>
                {tags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Empty icon="🗒️" title="یادداشتی نیست">
              اولین نکته‌ات را از فرم کنار بنویس.
            </Empty>
          ) : (
            filtered.map((n) => (
              <div key={n.id} className="card">
                {editing === n.id ? (
                  <>
                    <input className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} style={{ marginBottom: 8 }} aria-label="عنوان" />
                    <textarea className="input" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label="متن" />
                    <div className="row" style={{ marginTop: 8 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          updateNote(n.id, { title: draft.title, body: draft.body, tags: draft.tags.split(/[,،\s]+/).filter(Boolean), topicId: draft.topicId || undefined })
                          setEditing(null)
                        }}
                      >
                        ذخیره
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>
                        انصراف
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <strong>{n.title}</strong>
                      <span className="muted small">{faDate(n.updatedAt)}</span>
                    </div>
                    <p style={{ whiteSpace: 'pre-wrap', margin: '0 0 8px' }}>{n.body}</p>
                    <div className="row" style={{ gap: 6 }}>
                      {n.tags.map((t) => (
                        <button key={t} className="badge badge-brand" onClick={() => setTag(t)}>
                          #{t}
                        </button>
                      ))}
                      {n.topicId && <span className="badge">{findTopic(n.topicId)?.title}</span>}
                    </div>
                    <div className="row" style={{ marginTop: 10, gap: 6 }}>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => {
                          setEditing(n.id)
                          setDraft({ title: n.title, body: n.body, tags: n.tags.join(' '), topicId: n.topicId ?? '' })
                        }}
                      >
                        ویرایش
                      </button>
                      <button className="btn btn-sm btn-ghost" onClick={() => removeNote(n.id)}>
                        حذف
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        <Card title="نکتهٔ تازه">
          <div className="field">
            <label htmlFor="n-title">عنوان</label>
            <input id="n-title" className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="مثلاً: تفاضل مربع‌ها" />
          </div>
          <div className="field">
            <label htmlFor="n-body">متن نکته</label>
            <textarea id="n-body" className="input" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="n-tags">دسته‌ها (با کاما)</label>
            <input id="n-tags" className="input" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder="جبر، اتحاد" />
          </div>
          <div className="field">
            <label htmlFor="n-topic">مبحث مرتبط (اختیاری)</label>
            <select id="n-topic" className="input" value={draft.topicId} onChange={(e) => setDraft({ ...draft, topicId: e.target.value })}>
              <option value="">بدون مبحث</option>
              {allTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary btn-block" onClick={save}>
            افزودن نکته
          </button>
          <p className="muted small" style={{ margin: '10px 0 0' }}>
            {toFa(state.notes.length)} یادداشت ذخیره‌شده روی این دستگاه.
          </p>
        </Card>
      </div>
    </div>
  )
}

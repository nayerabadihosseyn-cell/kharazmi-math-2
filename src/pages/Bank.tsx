import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { questions, difficultyLabel } from '../data/questions'
import { chapters, findTopic } from '../data/curriculum'
import { useApp } from '../state'
import { Card, Empty, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'
import { normalizeAnswer } from '../lib/format'

export default function Bank() {
  const { state, toggleSavedQuestion } = useApp()
  const [chapter, setChapter] = useState('')
  const [skill, setSkill] = useState('')
  const [diff, setDiff] = useState('')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const skills = useMemo(() => Array.from(new Set(questions.map((x) => x.skill))).sort(), [])

  const list = useMemo(
    () =>
      questions.filter((x) => {
        const topic = findTopic(x.topicId)
        if (chapter && topic?.chapterId !== chapter) return false
        if (skill && x.skill !== skill) return false
        if (diff && String(x.difficulty) !== diff) return false
        if (type && x.type !== type) return false
        if (q && !(`${x.prompt} ${x.skill} ${x.tags?.join(' ')}`.includes(q))) return false
        return true
      }),
    [chapter, skill, diff, type, q],
  )

  const correctPreview = (id: string) => {
    const item = questions.find((x) => x.id === id)!
    return item.type === 'چهارگزینه‌ای' ? item.choices![item.correct as number] : String(item.correct)
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="بانک سؤال"
        desc="سؤال‌ها بر اساس فصل، مبحث، مهارت، نوع و دشواری دسته‌بندی شده‌اند. همه از تألیف پروژه‌اند و پاسخ تشریحی دارند."
        badge={<Status value="آزمایشی" title="بانک فعلاً کوچک است و به تأیید دبیر نیاز دارد." />}
      />

      <Card title="فیلترها">
        <div className="settings-grid">
          <div className="field">
            <label htmlFor="b-ch">فصل</label>
            <select id="b-ch" className="input" value={chapter} onChange={(e) => setChapter(e.target.value)}>
              <option value="">همه</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.order}. {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-sk">مهارت</label>
            <select id="b-sk" className="input" value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="">همه</option>
              {skills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-di">دشواری</label>
            <select id="b-di" className="input" value={diff} onChange={(e) => setDiff(e.target.value)}>
              <option value="">همه</option>
              {[1, 2, 3, 4].map((d) => (
                <option key={d} value={d}>
                  {difficultyLabel[d]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-ty">نوع</label>
            <select id="b-ty" className="input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">همه</option>
              <option>چهارگزینه‌ای</option>
              <option>پاسخ کوتاه</option>
              <option>درست/غلط</option>
            </select>
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="b-q">جست‌وجو در متن</label>
            <input id="b-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلاً رادیکال، شیب، دستگاه…" />
          </div>
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          {toFa(list.length)} سؤال از {toFa(questions.length)} سؤال بانک نمایش داده می‌شود.
        </p>
      </Card>

      {list.length === 0 && (
        <Empty icon="🔍" title="سؤالی با این فیلترها نیست">
          فیلترها را ساده‌تر کن.
        </Empty>
      )}

      <div className="stack">
        {list.map((x) => {
          const t = findTopic(x.topicId)
          const saved = state.savedQuestions.includes(x.id)
          return (
            <div key={x.id} className="card">
              <div className="row-between" style={{ marginBottom: 6 }}>
                <div className="row" style={{ gap: 6 }}>
                  <span className="badge badge-brand">{t?.title}</span>
                  <span className="badge">{x.type}</span>
                  <span className={`badge ${x.difficulty >= 3 ? 'badge-warn' : ''}`}>{difficultyLabel[x.difficulty]}</span>
                  <span className="badge">{x.skill}</span>
                </div>
                <button className={`btn btn-sm ${saved ? 'btn-primary' : 'btn-outline'}`} onClick={() => toggleSavedQuestion(x.id)}>
                  {saved ? '★ ذخیره‌شده' : '☆ ذخیره'}
                </button>
              </div>
              <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{x.prompt}</p>
              {x.choices && (
                <div className="row" style={{ gap: 6 }}>
                  {x.choices.map((c, i) => (
                    <span key={i} className="badge">
                      {['الف', 'ب', 'ج', 'د'][i]}) {c}
                    </span>
                  ))}
                </div>
              )}
              <div className="row" style={{ marginTop: 10, gap: 6 }}>
                <button className="btn btn-sm btn-ghost" onClick={() => setOpen(open === x.id ? null : x.id)}>
                  {open === x.id ? 'بستن پاسخ' : 'نمایش پاسخ تشریحی'}
                </button>
                <Link className="btn btn-sm btn-outline" to={`/learn/${x.topicId}`}>
                  درس مرتبط
                </Link>
                <span className="muted small">منبع: {x.source}</span>
              </div>
              {open === x.id && (
                <div className="feedback ok" style={{ marginTop: 10 }}>
                  <strong>پاسخ: {correctPreview(x.id)}</strong>
                  <ol className="solution-steps">
                    {x.solution.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  {(x.misconceptions?.length ?? 0) > 0 && (
                    <p className="small muted" style={{ margin: 0 }}>
                      خطاهای رایج: {x.misconceptions!.map((m) => m.label).join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <Card title="افزودن سؤال جدید">
        <p className="muted" style={{ marginTop: 0 }}>
          سؤال‌های تازه از مسیر «ارسال آموزش» ثبت می‌شوند و پس از بررسی ناظر محتوا و تأیید دبیر به بانک اضافه می‌شوند.
          در حالت نمایشی، ذخیره‌سازی دائمی به اتصال پشتیبان نیاز دارد.
        </p>
        <div className="row">
          <Link className="btn btn-primary btn-sm" to="/contribute">
            ثبت سؤال / محتوا
          </Link>
          <span className="badge badge-warn">نیازمند تأیید انسانی پیش از انتشار</span>
        </div>
      </Card>
      <span hidden>{normalizeAnswer('1')}</span>
    </div>
  )
}

import { Link, useSearchParams } from 'react-router-dom'
import { chapters, allTopics } from '../data/curriculum'
import { useApp } from '../state'
import { topicMastery } from '../lib/analytics'
import { PageHead, Card, ProgressBar, Status } from '../components/ui'
import { toFa } from '../lib/format'

export default function Learn() {
  const [params, setParams] = useSearchParams()
  const active = params.get('chapter') ?? 'all'
  const { state } = useApp()
  const mastery = new Map(topicMastery(state.answers).map((m) => [m.topicId, m]))
  const list = active === 'all' ? chapters : chapters.filter((c) => c.id === active)

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        title="آموزش"
        desc="هر مبحث شامل درس‌نامه، نمونهٔ حل‌شده، پیوست آزمایشگاه و تمرین هدفمند است. محتوا با سرفصل رسمی ریاضی نهم تطبیق داده شده و پیش از انتشار نهایی باید تأیید دبیر را بگیرد."
        badge={<Status value="آزمایشی" title="درس‌نامه‌ها نوشتهٔ تیم است؛ تأیید دبیر هنوز انجام نشده." />}
      />

      <div className="filter-bar" role="group" aria-label="فیلتر فصل">
        <button className="chip" aria-pressed={active === 'all'} onClick={() => setParams({})}>
          همهٔ فصل‌ها
        </button>
        {chapters.map((c) => (
          <button key={c.id} className="chip" aria-pressed={active === c.id} onClick={() => setParams({ chapter: c.id })}>
            فصل {toFa(c.order)} · {c.title}
          </button>
        ))}
      </div>

      {list.map((c) => {
        const rel = c.topics.map((t) => mastery.get(t.id)!).filter(Boolean)
        const avg = rel.length ? rel.reduce((s, m) => s + m.mastery, 0) / rel.length : 0
        return (
          <section key={c.id}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <div className="row">
                <span className="chapter-badge" style={{ background: c.color }} aria-hidden="true">
                  {c.icon}
                </span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                    فصل {toFa(c.order)} — {c.title}
                  </h2>
                  <p className="muted small" style={{ margin: 0 }}>
                    {c.description}
                  </p>
                </div>
              </div>
              <div style={{ minWidth: 180 }}>
                <ProgressBar value={avg} label="تسلط فصل" />
              </div>
            </div>
            <div className="grid grid-3">
              {c.topics.map((t) => {
                const m = mastery.get(t.id)!
                return (
                  <Link key={t.id} to={`/learn/${t.id}`} className="card card-hover topic-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <span className={`badge ${t.level === 'پیشرفته' ? 'badge-warn' : t.level === 'متوسط' ? 'badge-brand' : ''}`}>{t.level}</span>
                      <span className="muted small">{toFa(t.minutes)} دقیقه</span>
                    </div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>{t.title}</strong>
                    <p className="muted small" style={{ margin: '0 0 10px', minHeight: 42 }}>
                      {t.summary}
                    </p>
                    <ProgressBar value={m.mastery} />
                    <div className="row" style={{ marginTop: 10, gap: 6 }}>
                      <span className="badge">{m.stage}</span>
                      {t.labId && <span className="badge badge-brand">آزمایشگاه دارد</span>}
                      {state.completedTopics.includes(t.id) && <span className="badge badge-ok">✓ تکمیل‌شده</span>}
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}

      <Card title="آمار محتوا" subtitle="شفاف دربارهٔ آنچه واقعاً وجود دارد">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>{toFa(allTopics.length)} مبحث با درس‌نامه و نمونهٔ حل‌شده</li>
          <li>بانک سؤال فعلی: سؤال‌های تألیفی تیم با پاسخ تشریحی</li>
          <li>ویدئوها فقط به‌صورت پیوند به منبع اصلی نمایش داده می‌شوند (بدون بازنشر)</li>
          <li>متن کتاب درسی به‌صورت فایل بازنشر نمی‌شود؛ فقط پیوند رسمی</li>
        </ul>
      </Card>
    </div>
  )
}

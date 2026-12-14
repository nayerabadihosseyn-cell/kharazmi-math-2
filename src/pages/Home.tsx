import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { chapters, allTopics } from '../data/curriculum'
import { diagnose, overallMastery, topicMastery } from '../lib/analytics'
import { Card, ProgressBar, Stat, Banner } from '../components/ui'
import { numberFa, percentFa, toFa } from '../lib/format'

export default function Home() {
  const { state } = useApp()
  const diag = diagnose(state.answers)
  const overall = overallMastery(state.answers)
  const mastery = topicMastery(state.answers)
  const done = state.completedTopics.length
  const total = allTopics.length
  const today = new Date().toISOString().slice(0, 10)
  const todayMin = state.studySessions.filter((s) => new Date(s.startedAt).toISOString().slice(0, 10) === today).reduce((a, b) => a + b.minutes, 0)

  return (
    <div className="stack" style={{ gap: 22 }}>
      {/* ------------------------------- هیرو ------------------------------- */}
      <section className="hero">
        <div className="hero-content">
          <span className="badge badge-brand">سامانهٔ یادگیری ریاضی پایهٔ نهم</span>
          <h1 className="hero-title">
            یاد بگیر، تمرین کن، <span className="hero-accent">تسلط پیدا کن</span>
          </h1>
          <p className="hero-sub">
            از آزمون تشخیصی شروع کن؛ سامانه نقطهٔ ضعف را پیدا می‌کند، درس و آزمایشگاه مرتبط را پیشنهاد می‌دهد و
            پیشرفتت را می‌سنجد.
          </p>
          <div className="hero-actions">
            <Link to="/diagnostic" className="btn btn-primary btn-lg">
              شروع آزمون تشخیصی
            </Link>
            <Link to="/learn" className="btn btn-outline btn-lg">
              مرور فصل‌ها
            </Link>
          </div>
          <div className="hero-stats">
            <div>
              <strong>{toFa(chapters.length)}</strong>
              <span>فصل</span>
            </div>
            <div>
              <strong>{toFa(total)}</strong>
              <span>مبحث</span>
            </div>
            <div>
              <strong>۶</strong>
              <span>آزمایشگاه تعاملی</span>
            </div>
            <div>
              <strong>۴</strong>
              <span>ابزار مطالعه</span>
            </div>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 320 300" role="presentation">
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#818cf8" />
                <stop offset="1" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>
            <circle cx="250" cy="60" r="46" fill="url(#g1)" opacity="0.18" />
            <circle cx="70" cy="230" r="30" fill="url(#g1)" opacity="0.22" />
            <g stroke="url(#g1)" strokeWidth="2.5" fill="none">
              <path d="M40 240 L160 40 L280 240 Z" strokeLinejoin="round" />
              <circle cx="160" cy="173" r="67" />
              <path d="M40 240 L280 240" />
              <path d="M113 140 L207 140" />
            </g>
            <text x="160" y="190" textAnchor="middle" fontSize="26" fill="#4f46e5" fontWeight="700">
              a²+b²=c²
            </text>
            <g fill="#14b8a6">
              <circle cx="160" cy="40" r="6" />
              <circle cx="40" cy="240" r="6" />
              <circle cx="280" cy="240" r="6" />
            </g>
          </svg>
        </div>
      </section>

      {/* ------------------------------ آمار من ---------------------------- */}
      <section className="grid grid-4">
        <Stat icon="🎯" value={percentFa(overall)} label="تسلط کلی (تخمینی)" />
        <Stat icon="✅" value={`${toFa(done)} از ${toFa(total)}`} label="مبحث تکمیل‌شده" tone="ok" />
        <Stat icon="⭐" value={numberFa(state.profile.xp)} label="امتیاز تجربه (XP)" tone="warn" />
        <Stat icon="⏱️" value={`${toFa(todayMin)} دقیقه`} label="مطالعهٔ امروز" />
      </section>

      {/* --------------------------- قدم بعدی من --------------------------- */}
      <Card
        title="قدم بعدی تو"
        subtitle="این پیشنهادها از پاسخ‌های واقعی خودت ساخته می‌شوند"
        actions={
          <Link to="/progress" className="btn btn-sm btn-outline">
            گزارش کامل
          </Link>
        }
      >
        <p style={{ marginTop: 0 }}>{diag.headline}</p>
        {state.answers.length === 0 ? (
          <Banner kind="warn" title="دادهٔ کافی نیست">
            تا وقتی پاسخ نداده‌ای، هیچ تحلیلی دربارهٔ توانایی‌ات نمی‌سازیم. یک آزمون تشخیصی ۱۰ سؤالی حدود ۸ دقیقه وقت
            می‌برد.
          </Banner>
        ) : (
          <div className="grid grid-2">
            {diag.recommended.map((r) => (
              <Link key={r.topicId} to={r.href} className="rec-item">
                <strong>{r.title}</strong>
                <small>{r.reason}</small>
                <span className="rec-action">{r.action} ←</span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* ------------------------------ مسیر یادگیری ----------------------- */}
      <section>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>مسیر اصلی یادگیری</h2>
          <span className="muted small">پنج گام تکرارشدنی</span>
        </div>
        <ol className="path-steps">
          {[
            { t: 'آزمون تشخیصی', d: 'سطح و نوع خطا مشخص می‌شود', to: '/diagnostic', icon: '🧭' },
            { t: 'درس و آزمایشگاه', d: 'مفهوم را ببین و لمس کن', to: '/learn', icon: '📘' },
            { t: 'تمرین هدفمند', d: 'روی ضعف خودت تمرکز کن', to: '/practice', icon: '✏️' },
            { t: 'آزمون دوباره', d: 'ببین چقدر جابه‌جا شده‌ای', to: '/exam', icon: '📝' },
            { t: 'پیشرفت و قدم بعد', d: 'ثبت و پیشنهاد مسیر', to: '/progress', icon: '📈' },
          ].map((s, i) => (
            <li key={s.t}>
              <Link to={s.to} className="path-step">
                <span className="path-icon" aria-hidden="true">
                  {s.icon}
                </span>
                <span className="path-num">{toFa(i + 1)}</span>
                <strong>{s.t}</strong>
                <small>{s.d}</small>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------- فصل‌ها --------------------------- */}
      <section>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>فصل‌های ریاضی نهم</h2>
          <Link to="/learn" className="btn btn-sm btn-outline">
            همهٔ مباحث
          </Link>
        </div>
        <div className="grid grid-3">
          {chapters.map((c) => {
            const rel = mastery.filter((m) => m.chapterId === c.id)
            const avg = rel.length ? rel.reduce((s, m) => s + m.mastery, 0) / rel.length : 0
            return (
              <Link key={c.id} to={`/learn?chapter=${c.id}`} className="chapter-card" style={{ ['--cc' as string]: c.color }}>
                <div className="chapter-card-top">
                  <span className="chapter-icon" aria-hidden="true">
                    {c.icon}
                  </span>
                  <span className="badge">فصل {toFa(c.order)}</span>
                </div>
                <strong className="chapter-title">{c.title}</strong>
                <p className="muted small" style={{ margin: '2px 0 10px' }}>
                  {c.description}
                </p>
                <ProgressBar value={avg} label={`${toFa(c.topics.length)} مبحث`} />
              </Link>
            )
          })}
        </div>
      </section>

      {/* --------------------------- میان‌بر ابزارها ----------------------- */}
      <section className="grid grid-3">
        <Card title="آزمایشگاه تعاملی" subtitle="نمودار، دایره، هندسه و حجم" to="/lab">
          <p className="muted small" style={{ margin: 0 }}>
            تغییر بده و اثرش را ببین — کشیدن نقطه، تغییر شعاع، چرخاندن مخروط.
          </p>
        </Card>
        <Card title="چت‌یار ریاضی" subtitle="راهنما، نه جواب‌گو" to="/chat">
          <p className="muted small" style={{ margin: 0 }}>
            در حالت آزمایشی: پاسخ‌ها قاعده‌محور و از بانک محلی تولید می‌شوند.
          </p>
        </Card>
        <Card title="محاسبه‌گر آموزشی" subtitle="جواب همراه با مراحل" to="/calculators">
          <p className="muted small" style={{ margin: 0 }}>
            کسر، معادله، دستگاه، رادیکال، درصد، حجم — بدون نیاز به اینترنت.
          </p>
        </Card>
      </section>
    </div>
  )
}

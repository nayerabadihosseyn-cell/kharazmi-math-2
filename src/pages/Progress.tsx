import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { chapterMastery, diagnose, masteryScore, overallMastery, progressTrend, stageOf, topicMastery } from '../lib/analytics'
import { BarChart, LineChart, Ring } from '../components/Charts'
import { Banner, Card, Empty, PageHead, Stat } from '../components/ui'
import { faDate, numberFa, percentFa, toFa } from '../lib/format'
import { findTopic } from '../data/curriculum'
import { RoleGate } from '../components/RoleGate'
import { QUESTIONS_TOTAL } from '../lib/constants'

export default function Progress() {
  const { state } = useApp()
  const answers = state.answers
  const overall = overallMastery(answers)
  const diag = diagnose(answers)
  const tm = topicMastery(answers)
  const chapters = chapterMastery(answers)
  const trend = progressTrend(answers, 14)
  const activeTrend = trend.filter((t) => t.attempts > 0)

  if (answers.length === 0) {
    return (
      <div className="stack">
        <PageHead title="پیشرفت من" desc="گزارش بر اساس پاسخ‌های واقعی تو ساخته می‌شود." />
        <Empty
          icon="🌱"
          title="هنوز پاسخی ثبت نشده"
          action={
            <Link className="btn btn-primary" to="/diagnostic">
              شروع آزمون تشخیصی
            </Link>
          }
        >
          تا وقتی داده‌ای نباشد، هیچ ادعایی دربارهٔ سطح تو نمی‌سازیم.
        </Empty>
      </div>
    )
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="پیشرفت من"
        desc="تسلط، روند، الگوی خطا و قدم بعدی — همه از روی پاسخ‌های ثبت‌شده."
        actions={
          <Link to="/analysis" className="btn btn-outline btn-sm">
            تحلیل آخرین آزمون
          </Link>
        }
      />

      <section className="grid grid-4">
        <Card>
          <div className="row" style={{ gap: 14 }}>
            <Ring value={overall} />
            <div>
              <p className="muted small" style={{ margin: 0 }}>
                تسلط کلی
              </p>
              <strong style={{ fontSize: '1.05rem' }}>{stageOf(overall, answers.length)}</strong>
              <p className="muted small" style={{ margin: 0 }}>
                {toFa(answers.length)} پاسخ ثبت‌شده
              </p>
            </div>
          </div>
        </Card>
        <Stat icon="✅" value={answers.filter((a) => a.correct).length} label="پاسخ درست" tone="ok" />
        <Stat icon="🧩" value={toFa(new Set(answers.map((a) => a.topicId)).size)} label="مبحث دیده‌شده" />
        <Stat icon="⭐" value={numberFa(state.profile.xp)} label="XP" tone="warn" />
      </section>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(280px,1fr)' }}>
        <Card title="تسلط به تفکیک فصل" subtitle="میانگین تسلط مباحث دیده‌شده">
          <BarChart data={chapters.map((c) => ({ label: c.title, value: c.accuracy, color: c.color }))} />
          <p className="muted small" style={{ margin: '10px 0 0' }}>
            این نمودار «دقت پاسخ» را نشان می‌دهد، نه تسلط کامل. تسلط با تعداد پاسخ و پایداری آن سنجیده می‌شود.
          </p>
        </Card>
        <Card title="روند ۱۴ روز اخیر">
          {activeTrend.length > 1 ? (
            <>
              <LineChart points={trend.map((t) => t.accuracy)} labels={trend.map((t) => t.label)} />
              <p className="muted small" style={{ margin: '6px 0 0' }}>
                روزهای بدون تمرین صفر ثبت می‌شوند و خط را پایین می‌کشند؛ این یعنی استمرار مهم است.
              </p>
            </>
          ) : (
            <p className="muted small">برای رسم روند، دست‌کم در دو روز متفاوت تمرین کن.</p>
          )}
        </Card>
      </div>

      <Card
        title="الگوی خطاها"
        subtitle="بر اساس برچسب خطای واقعی هر پاسخ نادرست"
        actions={<span className="badge">{toFa(diag.errorPatterns.reduce((s, e) => s + e.count, 0))} خطا</span>}
      >
        {diag.errorPatterns.length === 0 ? (
          <p className="muted">هنوز پاسخ نادرستی ثبت نشده است.</p>
        ) : (
          <div className="grid grid-2">
            {diag.errorPatterns.map((e) => (
              <div key={e.label} className="pattern-item">
                <div className="row-between">
                  <strong style={{ fontSize: '0.9rem' }}>{e.label}</strong>
                  <span className="badge badge-danger">{toFa(e.count)} بار</span>
                </div>
                {e.topicId && (
                  <Link to={`/learn/${e.topicId}`} className="small">
                    مرور مبحث: {findTopic(e.topicId)?.title} ←
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="قدم بعدی پیشنهادی" subtitle={diag.headline}>
        <div className="stack">
          {diag.recommended.map((r) => (
            <div key={r.topicId} className="rec-item">
              <strong>{r.title}</strong>
              <small>{r.reason}</small>
              <span className="rec-action">{r.action}</span>
              <div className="row" style={{ gap: 6, marginTop: 4 }}>
                <Link to={r.href} className="btn btn-sm btn-primary">
                  رفتن به درس
                </Link>
                <Link to="/practice" className="btn btn-sm btn-outline">
                  تمرین این مبحث
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="جدول تسلط مباحث">
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>فصل</th>
                <th>مبحث</th>
                <th>پاسخ</th>
                <th>درست</th>
                <th>تسلط تخمینی</th>
                <th>وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {tm.map((t) => (
                <tr key={t.topicId}>
                  <td className="muted small">{t.chapterTitle}</td>
                  <td>
                    <Link to={`/learn/${t.topicId}`}>{t.title}</Link>
                  </td>
                  <td>{toFa(t.attempts)}</td>
                  <td>{toFa(t.correct)}</td>
                  <td>
                    <div className="progress" style={{ minWidth: 80 }}>
                      <i style={{ width: `${t.mastery}%` }} />
                    </div>
                    <span className="small muted">{percentFa(t.mastery)}</span>
                  </td>
                  <td>
                    <span className={`badge ${t.stage === 'مسلط' ? 'badge-ok' : t.stage === 'در حال یادگیری' ? 'badge-warn' : ''}`}>{t.stage}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="تاریخچهٔ پاسخ‌ها" subtitle={`${toFa(answers.length)} پاسخ از مجموع ${toFa(QUESTIONS_TOTAL)} سؤال بانک`}>
        <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>مبحث</th>
                <th>مهارت</th>
                <th>نتیجه</th>
                <th>بافت</th>
              </tr>
            </thead>
            <tbody>
              {[...answers]
                .reverse()
                .slice(0, 60)
                .map((a, i) => (
                  <tr key={`${a.questionId}-${a.at}-${i}`}>
                    <td className="small muted">{faDate(a.at)}</td>
                    <td>{findTopic(a.topicId)?.title}</td>
                    <td className="small">{a.skill}</td>
                    <td>
                      <span className={`badge ${a.correct ? 'badge-ok' : 'badge-danger'}`}>{a.correct ? 'درست' : 'نادرست'}</span>
                    </td>
                    <td className="small muted">{a.context}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      <RoleGate allow={['دانش‌آموز', 'معلم', 'والد', 'مدیر اصلی']}>
        <Banner kind="info" title="حریم خصوصی">
          این صفحه فقط برای خودت و نقش‌های مجاز (والد تأییدشده، معلم همان کلاس) قابل مشاهده است. پروفایل عمومی به‌صورت
          پیش‌فرض خاموش است و با نام مستعار نمایش داده می‌شود.
        </Banner>
      </RoleGate>
    </div>
  )
}

export const masteryHelper = masteryScore

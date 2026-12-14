import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { diagnose, topicMastery, chapterMastery } from '../lib/analytics'
import { BarChart } from '../components/Charts'
import { Banner, Card, Empty, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'
import { findTopic } from '../data/curriculum'
import { questions } from '../data/questions'

export default function Analysis() {
  const { state } = useApp()
  const answers = state.answers
  const diag = diagnose(answers)
  const tm = topicMastery(answers).filter((t) => t.attempts > 0)
  const ch = chapterMastery(answers).filter((c) => c.attempts > 0)
  const wrong = [...answers].reverse().filter((a) => !a.correct).slice(0, 8)

  if (answers.length === 0) {
    return (
      <div className="stack">
        <PageHead title="تحلیل آزمون" desc="پس از آزمون، اینجا خطاها و پیشنهادها را می‌بینی." />
        <Empty icon="📊" title="هنوز آزمونی ثبت نشده" action={<Link className="btn btn-primary" to="/diagnostic">آزمون تشخیصی</Link>}>
          تحلیل فقط بر اساس پاسخ‌های واقعی ساخته می‌شود.
        </Empty>
      </div>
    )
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="تحلیل آزمون و تشخیص"
        desc="این گزارش می‌گوید در چه مهارتی خطا داری و چه قدمی کمک می‌کند — نه اینکه «چقدر باهوشی»."
        badge={<Status value="فعال" />}
      />

      <Banner kind="info" title="اصل روش‌شناسی">
        تحلیل بر اساس برچسب مهارت و برچسب خطای هر سؤال ساخته می‌شود. اگر داده کم باشد، سامانه صریح می‌گوید که نتیجه
        قابل اتکا نیست.{' '}
        {answers.length < 5 && 'تعداد پاسخ‌های ثبت‌شده هنوز کم است (کمتر از ۵).'}
      </Banner>

      <div className="grid grid-2">
        <Card title="دقت به فصل">
          <BarChart data={ch.map((c) => ({ label: c.title, value: c.accuracy, color: c.color }))} />
        </Card>
        <Card title="تسلط به مبحث">
          <BarChart
            data={[...tm]
              .sort((a, b) => a.mastery - b.mastery)
              .slice(0, 8)
              .map((t) => ({ label: t.title, value: t.mastery, color: t.mastery < 50 ? '#e11d48' : t.mastery < 80 ? '#f59e0b' : '#16a34a' }))}
          />
        </Card>
      </div>

      <Card title="تشخیص الگوی خطا" subtitle="پرتکرارترین خطاهای واقعی">
        {diag.errorPatterns.length === 0 ? (
          <p className="muted">پاسخ نادرستی ثبت نشده است. برای سنجش دقیق‌تر، سطح دشواری را بالاتر ببر.</p>
        ) : (
          <div className="diagnosis-grid">
            {diag.errorPatterns.map((p, i) => (
              <div key={p.label} className="diagnosis-card">
                <span className="diagnosis-index">{toFa(i + 1)}</span>
                <div>
                  <strong>{p.label}</strong>
                  <p className="muted small" style={{ margin: '2px 0 6px' }}>
                    {toFa(p.count)} بار تکرار شده
                    {p.topicId && <> · مبحث درگیر: {findTopic(p.topicId)?.title}</>}
                  </p>
                  {p.topicId && (
                    <div className="row" style={{ gap: 6 }}>
                      <Link className="btn btn-sm btn-primary" to={`/learn/${p.topicId}`}>
                        مرور درس
                      </Link>
                      <Link className="btn btn-sm btn-outline" to="/practice">
                        تمرین هدفمند
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="پاسخ‌های نادرست اخیر">
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>سؤال</th>
                <th>مبحث</th>
                <th>مهارت</th>
                <th>خطای شناسایی‌شده</th>
                <th>قدم پیشنهادی</th>
              </tr>
            </thead>
            <tbody>
              {wrong.map((a, i) => {
                const q = questions.find((x) => x.id === a.questionId)
                return (
                  <tr key={`${a.questionId}-${i}`}>
                    <td className="small">{q?.prompt.slice(0, 60)}…</td>
                    <td className="small">{findTopic(a.topicId)?.title}</td>
                    <td className="small">{a.skill}</td>
                    <td className="small">{a.errorLabel ?? '—'}</td>
                    <td>
                      <Link className="small" to={`/learn/${a.topicId}`}>
                        مرور مبحث ←
                      </Link>
                    </td>
                  </tr>
                )
              })}
              {wrong.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">
                    پاسخ نادرستی وجود ندارد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="مسیر بعدی (تولیدشده از همین تحلیل)">
        <ol className="next-path">
          {diag.recommended.map((r) => (
            <li key={r.topicId}>
              <strong>{r.title}</strong>
              <p className="muted small" style={{ margin: '2px 0' }}>
                {r.reason}
              </p>
              <div className="row" style={{ gap: 6 }}>
                <Link className="btn btn-sm btn-primary" to={r.href}>
                  درس
                </Link>
                <Link className="btn btn-sm btn-outline" to="/practice">
                  تمرین
                </Link>
                <Link className="btn btn-sm btn-ghost" to="/exam">
                  آزمون دوباره
                </Link>
              </div>
            </li>
          ))}
          <li>
            <strong>آزمون دوباره و ثبت پیشرفت</strong>
            <p className="muted small" style={{ margin: '2px 0' }}>
              پس از تمرین، دوباره بسنج. مقایسهٔ دو آزمون نشان می‌دهد تغییر واقعی بوده یا شانسی.
            </p>
            <Link className="btn btn-sm btn-outline" to="/diagnostic">
              آزمون مجدد
            </Link>
          </li>
        </ol>
      </Card>
    </div>
  )
}

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { pickAdaptiveQuestions } from '../lib/analytics'
import { QuizRunner } from '../components/QuizRunner'
import { PageHead, Card, Banner, Status } from '../components/ui'
import { toFa } from '../lib/format'
import { chapters } from '../data/curriculum'

export default function Diagnostic() {
  const { state } = useApp()

  // آزمون تشخیصی: پوشش همهٔ فصل‌ها اگر ممکن باشد
  const qs = useMemo(() => {
    const perChapter = chapters.map((c) => {
      const pool = pickAdaptiveQuestions({ answers: state.answers, count: 2, topicIds: c.topics.map((t) => t.id), difficulty: 'auto' })
      return pool
    })
    const merged = perChapter.flat()
    const unique = Array.from(new Map(merged.map((q) => [q.id, q])).values())
    return unique.slice(0, 12)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="آزمون تشخیصی"
        desc="۱۲ سؤال کوتاه از فصل‌های مختلف. هدف نمره نیست؛ هدف پیدا کردن مبحث و نوع خطاست."
        badge={<Status value="فعال" />}
      />
      <div className="grid grid-3">
        <Card title="چرا این آزمون؟">
          <p className="muted small" style={{ margin: 0 }}>
            سامانه از پاسخ‌های همین آزمون، تسلط هر مبحث و الگوی خطاها را می‌سازد و مسیر بعدی را پیشنهاد می‌دهد.
          </p>
        </Card>
        <Card title="چند وقت؟">
          <p className="muted small" style={{ margin: 0 }}>
            حدود {toFa(Math.ceil(qs.length * 0.8))} دقیقه. هر سؤال پاسخ تشریحی دارد و بلافاصله بازخورد می‌گیری.
          </p>
        </Card>
        <Card title="بعدش چه؟">
          <p className="muted small" style={{ margin: 0 }}>
            صفحهٔ <Link to="/analysis">تحلیل آزمون</Link> دقیقاً می‌گوید کدام درس و آزمایشگاه را ببینی.
          </p>
        </Card>
      </div>

      {state.answers.length > 0 && (
        <Banner kind="info" title="پاسخ‌های قبلی هم حساب می‌شوند">
          تو تا حالا {toFa(state.answers.length)} پاسخ ثبت کرده‌ای. سؤال‌های این آزمون بر اساس همان‌ها انتخاب شده‌اند تا
          نقاط کم‌پوشش‌داده را بسنجند.
        </Banner>
      )}

      <QuizRunner
        questions={qs}
        context="تشخیصی"
        title="آزمون تشخیصی ریاضی نهم"
        onFinishRedirect="/analysis"
        intro={
          <p className="muted small" style={{ marginTop: 0 }}>
            فقط با پاسخ‌های واقعی خودت تحلیل می‌سازیم. اگر سؤالی را نمی‌دانی، حدس بزن؛ همین اطلاعات برای ما مفید است.
          </p>
        }
      />
    </div>
  )
}

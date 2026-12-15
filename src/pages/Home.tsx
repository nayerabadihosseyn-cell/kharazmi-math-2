import { Badge, Card, MasteryBar, ProgressRing, StatCard } from '../components/Surfaces'
import { topicStats, overallStats, useProgress } from '../lib/progress'
import { questions } from '../data/questions'
import { allTopics, chapters } from '../data/curriculum'
import { DONE_STEPS, PHASE1_GAPS } from '../data/status'
import { latestReview } from '../data/review'
import { MODULES, statusCounts } from '../data/modules'
import { ERROR_TAGS } from '../data/types'
import { TABS as CALC_TABS } from './Calculators'
import { ButtonLink } from '../components/Button'
import { Num, faDate, toFaDigits } from '../components/Num'
import { Reveal3D } from '../components/depth'

/**
 * صفحهٔ خانه — وضعیت صادقانهٔ پروژه، به‌روزشده با هر تسک.
 * فعلاً فقط پوسته و پیام وضعیت را نشان می‌دهد.
 */
/** عددها از داده خوانده می‌شوند، نه نوشتهٔ ثابت، تا هیچ‌وقت از محتوا عقب نمانند. */
const CALC_COUNT = CALC_TABS.length
const TAG_COUNT = Object.keys(ERROR_TAGS).length
const MOD_COUNTS = statusCounts()
const WORKING_MODULES = MOD_COUNTS.live + MOD_COUNTS.local

export function Home() {
  const { attempts } = useProgress()
  const stats = topicStats(attempts)
  const overall = overallStats(attempts)
  return (
    <div className="stack-lg">
      <section className="hero" data-tilt="">
        <div className="hero__content">
          <div className="row">
            <Badge tone="brand">
              سه فصل آماده · {toFaDigits(WORKING_MODULES)} بخش قابل استفاده از {toFaDigits(MODULES.length)}
            </Badge>
            <Badge tone="ok" icon="✓">
              {toFaDigits(allTopics.length)} مبحث، {toFaDigits(questions.length)} سؤال، آزمون، دفترچه و محاسبه‌گر
            </Badge>
            <Badge tone="ok" icon="✔">
              فصل‌های ۱ و ۲ بازبینی‌شده · فصل ۳ در انتظار بازبینی
            </Badge>
          </div>
          <h1 className="hero__title">
            بشناس کجا را <span className="hero__accent">نمی‌فهمی</span>
          </h1>
          <p className="hero__sub">
            ریاضی‌یار نهم به‌جای دادن نمره، نوع خطای هر پاسخ را تشخیص می‌دهد و می‌گوید قدم بعدی کدام مبحث است. الان هر
            سه فصل اول نوشته شده‌اند: مجموعه‌ها، عددهای حقیقی و استدلال و اثبات در هندسه —{' '}
            {toFaDigits(allTopics.length)} مبحث با {toFaDigits(questions.length)} سؤال تمرین در سه سطح، آزمون زمان‌دار،
            پنل پیشرفت، دفترچهٔ نکته، پنج محاسبه‌گر مرحله‌دار و استودیوی هندسه با بوم تمام‌صفحه. محتوا در{' '}
            {faDate(new Date(latestReview().date).getTime())} بازبینی و تأیید شده است.
          </p>
          <div className="row">
            <ButtonLink to="/modules" variant="primary" size="lg">
              نقشهٔ سامانه
            </ButtonLink>
            <ButtonLink to="/lab/studio" variant="outline" size="lg">
              استودیوی هندسه
            </ButtonLink>
            <ButtonLink to="/lab" variant="ghost" size="lg">
              آزمایشگاه هندسی
            </ButtonLink>
            <ButtonLink to="/practice" variant="ghost" size="lg">
              شروع تمرین
            </ButtonLink>
          </div>
        </div>
        <div className="hero__art" aria-hidden="true">
          <svg viewBox="0 0 260 220" role="presentation">
            <g stroke="var(--brand-200)" strokeWidth="1.5" fill="none">
              <line x1="20" y1="180" x2="240" y2="180" />
              <line x1="130" y1="20" x2="130" y2="200" />
            </g>
            <path
              d="M40 170 Q130 20 220 170"
              fill="none"
              stroke="var(--brand-600)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="130" cy="95" r="5" fill="var(--accent-500)" />
            <circle cx="40" cy="170" r="3.5" fill="var(--brand-600)" />
            <circle cx="220" cy="170" r="3.5" fill="var(--brand-600)" />
          </svg>
          <div className="cube3d">
            <span className="cube3d__face cube3d__face--front">√</span>
            <span className="cube3d__face cube3d__face--back">π</span>
            <span className="cube3d__face cube3d__face--right">∞</span>
            <span className="cube3d__face cube3d__face--left">∠</span>
            <span className="cube3d__face cube3d__face--top">Δ</span>
            <span className="cube3d__face cube3d__face--bottom">≅</span>
          </div>
        </div>
      </section>

      <Reveal3D>
        <section>
          <h2>وضعیت فعلی</h2>
          <div className="grid grid-4">
            <StatCard icon="📚" value={<Num value={chapters.length} />} label="فصل" hint="هر سه نوشته شده" tone="ok" />
            <StatCard
              icon="📐"
              value={<Num value={allTopics.length} />}
              label="مبحث درس‌نامه"
              hint="با نمونه و خودآزمایی"
              tone="ok"
            />
            <StatCard
              icon="✎"
              value={<Num value={questions.length} />}
              label="سؤال تمرین"
              hint="هر گزینه با دلیل خطا"
              tone="ok"
            />
            <StatCard
              icon="🧮"
              value={<Num value={CALC_COUNT} />}
              label="محاسبه‌گر مرحله‌دار"
              hint="کسر تا بخش‌پذیری"
              tone="brand"
            />
            <StatCard icon="🏷" value={<Num value={TAG_COUNT} />} label="برچسب خطا" hint="همه در استفاده" />
            <StatCard icon="🌙" value="۲" label="پوسته" hint="روشن و تیره" />
          </div>
        </section>
      </Reveal3D>

      <Reveal3D>
        <div className="grid grid-2">
          <Card
            title="تسلط به تفکیک مبحث"
            subtitle={
              attempts.length ? 'بر اساس پاسخ‌های ثبت‌شدهٔ تو' : 'هنوز پاسخی ثبت نشده — عدد ساختگی نشان نمی‌دهیم'
            }
          >
            <div className="stack">
              {stats.map((s) =>
                s.mastery === null ? (
                  <div key={s.topic} className="mastery">
                    <div className="mastery__head">
                      <span className="mastery__topic">{s.label}</span>
                      <span className="mastery__value">—</span>
                    </div>
                    <div className="progress">
                      <span className="progress__fill" style={{ width: '0%' }} />
                    </div>
                  </div>
                ) : (
                  <MasteryBar key={s.topic} topic={s.label} value={s.mastery} />
                ),
              )}
            </div>
          </Card>
          <Card title="پیشرفت کل">
            <div className="row" style={{ justifyContent: 'center', padding: 'var(--sp-4)' }}>
              <ProgressRing value={overall.mastery ?? 0} label="تسلط کلی" size={140} />
            </div>
            <p className="text-sm text-muted" style={{ margin: 0, textAlign: 'center' }}>
              {overall.mastery === null ? (
                'برای دیدن عدد، اول چند سؤال تمرین کن.'
              ) : (
                <>
                  <Num value={overall.correct} /> درست از <Num value={overall.answered} /> پاسخ
                </>
              )}
            </p>
            <div className="row" style={{ justifyContent: 'center', marginTop: 'var(--sp-3)' }}>
              <ButtonLink to="/practice" variant="primary" size="sm">
                تمرین
              </ButtonLink>
              <ButtonLink to="/progress" variant="outline" size="sm">
                پنل پیشرفت
              </ButtonLink>
            </div>
          </Card>
        </div>
      </Reveal3D>

      <Reveal3D>
        <Card
          title="بخش‌های تازهٔ سامانه"
          subtitle="همه همین حالا کار می‌کنند؛ وضعیت هر کدام در «نقشهٔ سامانه» صریح نوشته شده"
          actions={
            <ButtonLink to="/modules" variant="ghost" size="sm">
              همهٔ بخش‌ها
            </ButtonLink>
          }
        >
          <div className="grid grid-3">
            <div className="mag-card">
              <h3>استودیوی هندسه</h3>
              <p className="text-sm">
                بوم تمام‌صفحه، پنل جبر، نوار ابزار و شبکهٔ شطرنجی پویا؛ رسم با ماوس و دستور، با وابستگی کامل اشیا.
              </p>
              <div className="row">
                <ButtonLink to="/lab/studio" variant="ghost" size="sm">
                  بازکردن استودیو
                </ButtonLink>
                <ButtonLink to="/lab" variant="ghost" size="sm">
                  آزمایشگاه
                </ButtonLink>
              </div>
            </div>
            <div className="mag-card">
              <h3>یار راهنما</h3>
              <p className="text-sm">اول سرنخ، بعد گام‌ها، بعد جواب — قاعده‌محور و آفلاین.</p>
              <ButtonLink to="/tutor" variant="ghost" size="sm">
                پرسیدن
              </ButtonLink>
            </div>
            <div className="mag-card">
              <h3>بانک سؤال</h3>
              <p className="text-sm">فیلتر فصل، سطح و برچسب خطا، با پاسخ تشریحی.</p>
              <ButtonLink to="/bank" variant="ghost" size="sm">
                جست‌وجو
              </ButtonLink>
            </div>
            <div className="mag-card">
              <h3>مطالعه و برنامه</h3>
              <p className="text-sm">تایمر، برنامهٔ هفتگی از مبحث‌های ضعیف واقعی، تقویم.</p>
              <ButtonLink to="/study" variant="ghost" size="sm">
                برنامه‌ریزی
              </ButtonLink>
            </div>
            <div className="mag-card">
              <h3>مجله و تاریخ ریاضیات</h3>
              <p className="text-sm">مقاله، دانستنی با منبع، و خط زمانی.</p>
              <ButtonLink to="/magazine" variant="ghost" size="sm">
                خواندن
              </ButtonLink>
            </div>
            <div className="mag-card">
              <h3>بازی و لیگ</h3>
              <p className="text-sm">بازی روی سؤال‌های واقعی بانک، با قاعدهٔ روشن امتیاز.</p>
              <ButtonLink to="/games" variant="ghost" size="sm">
                بازی
              </ButtonLink>
            </div>
            <div className="mag-card">
              <h3>دستیار هوشمند</h3>
              <p className="text-sm">
                چت با هستهٔ AI آفلاین: بازیابی BM25 روی درس‌نامه‌ها و بانک سؤال، تشخیص برچسب خطا و حساب عبارت — بدون
                سرور. در صورت تمایل، کلید مدل زبانی خودت را وصل کن: اختیاری و فقط روی دستگاه تو.
              </p>
              <ButtonLink to="/assistant" variant="ghost" size="sm">
                پرسیدن
              </ButtonLink>
            </div>
          </div>
        </Card>
      </Reveal3D>

      <Reveal3D>
        <Card
          title="مسیر ساخت"
          subtitle="هر قدم یا تمام است یا صریحاً ناتمام — چیزی نیمه‌کاره نشان داده نمی‌شود"
          actions={
            <Badge tone="ok" icon="✓">
              {toFaDigits(DONE_STEPS.length)} قدم تمام
            </Badge>
          }
        >
          <ol style={{ margin: 0 }}>
            {DONE_STEPS.map((step) => (
              <li key={step.key}>
                <strong>{step.title}</strong>{' '}
                <Badge tone="ok" icon="✓">
                  انجام شد
                </Badge>
                <span className="text-xs text-muted"> — {step.note}</span>
              </li>
            ))}
          </ol>
          {PHASE1_GAPS.length > 0 && (
            <div style={{ marginTop: 'var(--sp-4)' }}>
              <h3 className="text-sm">بیرون از فاز ۱</h3>
              <ul style={{ margin: 0 }}>
                {PHASE1_GAPS.map((step) => (
                  <li key={step.key}>
                    <strong>{step.title}</strong>{' '}
                    <Badge tone="danger" icon="⚑">
                      در فاز بعد
                    </Badge>
                    <span className="text-xs text-muted"> — {step.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </Reveal3D>
    </div>
  )
}

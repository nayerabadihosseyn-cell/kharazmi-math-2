import { Badge, Card, MasteryBar, ProgressRing, StatCard } from '../components/Surfaces'
import { topicStats, overallStats, useProgress } from '../lib/progress'
import { questions } from '../data/questions'
import { ButtonLink } from '../components/Button'
import { Num } from '../components/Num'

/**
 * صفحهٔ خانه — وضعیت صادقانهٔ پروژه، به‌روزشده با هر تسک.
 * فعلاً فقط پوسته و پیام وضعیت را نشان می‌دهد.
 */
export function Home() {
  const { attempts } = useProgress()
  const stats = topicStats(attempts)
  const overall = overallStats(attempts)
  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="hero__content">
          <div className="row">
            <Badge tone="brand">فاز ۱ · محتوای هر دو فصل آماده</Badge>
            <Badge tone="ok" icon="✓">
              شش مبحث، ۶۰ سؤال، آزمون، دفترچه و محاسبه‌گر
            </Badge>
          </div>
          <h1 className="hero__title">
            بشناس کجا را <span className="hero__accent">نمی‌فهمی</span>
          </h1>
          <p className="hero__sub">
            ریاضی‌یار نهم به‌جای دادن نمره، نوع خطای هر پاسخ را تشخیص می‌دهد و می‌گوید قدم بعدی کدام مبحث است. الان هر
            دو فصل فاز ۱ نوشته شده‌اند: مجموعه‌ها و عددهای حقیقی — شش مبحث با ۶۰ سؤال تمرین، آزمون زمان‌دار، پنل پیشرفت،
            دفترچهٔ نکته و پنج محاسبه‌گر مرحله‌دار.
          </p>
          <div className="row">
            <ButtonLink to="/design" variant="primary" size="lg">
              دیدن سیستم طراحی
            </ButtonLink>
            <ButtonLink to="/practice" variant="outline" size="lg">
              شروع تمرین
            </ButtonLink>
            <ButtonLink to="/exam" variant="ghost" size="lg">
              آزمون زمان‌دار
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
        </div>
      </section>

      <section>
        <h2>وضعیت فعلی</h2>
        <div className="grid grid-4">
          <StatCard icon="🎨" value={<Num value={16} />} label="کامپوننت پایه" hint="با همهٔ حالت‌ها" />
          <StatCard icon="📐" value={<Num value={9} />} label="توکن طراحی" hint="رنگ، فاصله، نوع" tone="ok" />
          <StatCard icon="📚" value={<Num value={6} />} label="مبحث درس‌نامه" hint="در دو فصل" tone="warn" />
          <StatCard icon="✎" value={<Num value={questions.length} />} label="سؤال تمرین" hint="در دو فصل" tone="ok" />
          <StatCard
            icon="🧮"
            value={<Num value={5} />}
            label="محاسبه‌گر مرحله‌دار"
            hint="کسر تا بخش‌پذیری"
            tone="brand"
          />
          <StatCard icon="🌙" value="۲" label="پوسته" hint="روشن و تیره" />
        </div>
      </section>

      <div className="grid grid-2">
        <Card
          title="تسلط به تفکیک مبحث"
          subtitle={attempts.length ? 'بر اساس پاسخ‌های ثبت‌شدهٔ تو' : 'هنوز پاسخی ثبت نشده — عدد ساختگی نشان نمی‌دهیم'}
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

      <Card title="قدم بعدی پروژه">
        <ol style={{ margin: 0 }}>
          <li>
            <strong>T-102</strong> — درس‌نامهٔ فصل ۱{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>{' '}
            (۳ مبحث) · فصل ۲ و مبحث چهارم در ادامه
          </li>
          <li>
            <strong>T-103</strong> — ۳۰ سؤال با برچسب خطا و پنل پیشرفت{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>T-104</strong> — موتور آزمون و صفحهٔ تحلیل{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>T-105</strong> — دفترچهٔ نکته با برچسب و جست‌وجو{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>T-106</strong> — محاسبه‌گرهای مرحله‌دار{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>T-107</strong> — درس‌نامهٔ فصل ۲: عددهای حقیقی (سه مبحث){' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>T-108</strong> — ۳۰ سؤال تازه برای فصل ۲{' '}
            <Badge tone="ok" icon="✓">
              انجام شد
            </Badge>
          </li>
          <li>
            <strong>قدم بعدی</strong> — صیقل نهایی: آفلاین واقعی، استایل چاپ و بازبینی دسترس‌پذیری (T-109)
          </li>
        </ol>
      </Card>
    </div>
  )
}

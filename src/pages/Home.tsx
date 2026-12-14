import { Badge, Card, MasteryBar, ProgressRing, StatCard } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { Num } from '../components/Num'

/**
 * صفحهٔ خانه — در T-103 محتوای واقعی می‌گیرد.
 * فعلاً فقط پوسته و پیام وضعیت را نشان می‌دهد.
 */
export function Home() {
  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="hero__content">
          <div className="row">
            <Badge tone="brand">فاز ۱ · در حال ساخت</Badge>
            <Badge tone="ok" icon="✓">
              درس‌نامهٔ فصل ۱ آماده است
            </Badge>
          </div>
          <h1 className="hero__title">
            بشناس کجا را <span className="hero__accent">نمی‌فهمی</span>
          </h1>
          <p className="hero__sub">
            ریاضی‌یار نهم به‌جای دادن نمره، نوع خطای هر پاسخ را تشخیص می‌دهد و می‌گوید قدم بعدی کدام مبحث است. الان
            می‌توانی درس‌نامهٔ فصل ۱ را بخوانی و خودآزمایی هر مبحث را بزنی؛ سؤال و آزمون در تسک‌های بعدی می‌آیند.
          </p>
          <div className="row">
            <ButtonLink to="/design" variant="primary" size="lg">
              دیدن سیستم طراحی
            </ButtonLink>
            <ButtonLink to="/learn" variant="outline" size="lg">
              شروع درس‌نامهٔ فصل ۱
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
          <StatCard icon="📚" value={<Num value={3} />} label="مبحث درس‌نامه" hint="با خودآزمایی" tone="warn" />
          <StatCard icon="🌙" value="۲" label="پوسته" hint="روشن و تیره" />
        </div>
      </section>

      <div className="grid grid-2">
        <Card title="نمونهٔ سنجش تسلط" subtitle="این کامپوننت در T-103 به دادهٔ واقعی وصل می‌شود">
          <div className="stack">
            <MasteryBar topic="معرفی مجموعه" value={86} />
            <MasteryBar topic="زیرمجموعه و اجتماع" value={58} />
            <MasteryBar topic="اصل شمول" value={21} />
          </div>
        </Card>
        <Card title="پیشرفت کل" subtitle="نمونه">
          <div className="row" style={{ justifyContent: 'center', padding: 'var(--sp-4)' }}>
            <ProgressRing value={64} label="تسلط کلی" size={140} />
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
            <strong>T-103</strong> — ۳۰ سؤال با برچسب خطا و پنل پیشرفت
          </li>
          <li>
            <strong>T-104</strong> — موتور آزمون و صفحهٔ تحلیل
          </li>
          <li>
            <strong>T-105</strong> — دفترچهٔ نکته
          </li>
          <li>
            <strong>T-106</strong> — محاسبه‌گرهای مرحله‌دار
          </li>
        </ol>
      </Card>
    </div>
  )
}

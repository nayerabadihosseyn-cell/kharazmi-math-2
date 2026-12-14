import { Badge, Breadcrumb, Card, StatCard } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { allTopics } from '../data/curriculum'
import { toFaDigits } from '../components/Num'

/**
 * ─────────────────── مسیر و رشته ───────────────────
 * راهنمای انتخاب رشته و مسیر ریاضی‌فیزیک، با تأکید صریح بر اینکه
 * این صفحه جای مشاور تحصیلی نیست. هیچ آمار قطعی و هیچ وعدهٔ قبولی
 * در آن نوشته نشده؛ فقط ساختار درس‌ها، مهارت‌ها و پرسش‌هایی که
 * دانش‌آموز باید از خودش و مشاورش بپرسد.
 */

const FIELDS: { name: string; fit: string; skills: string[]; caution: string }[] = [
  {
    name: 'ریاضی و فیزیک',
    fit: 'اگر از حل مسئلهٔ چندمرحله‌ای و مدل‌سازی لذت می‌بری و از جبر و هندسه نمی‌ترسی.',
    skills: ['استدلال منطقی', 'جبر و هندسهٔ محکم', 'صبر برای مسئلهٔ سخت'],
    caution: 'درس‌های محاسباتی سنگین‌تر می‌شوند؛ علاقه به «فهمیدن چرا» مهم‌تر از نمره است.',
  },
  {
    name: 'علوم تجربی',
    fit: 'اگر ریاضی را برای فهم پدیده‌های زیستی و شیمیایی می‌خواهی، نه برای خودِ ریاضی.',
    skills: ['آمار و احتمال', 'محاسبهٔ دقیق', 'خواندن جدول و نمودار'],
    caution: 'ریاضی حذف نمی‌شود؛ فصل‌های آمادگی و مدل‌سازی اینجا هم لازم است.',
  },
  {
    name: 'علوم انسانی',
    fit: 'اگر به تحلیل و استدلال کلامی علاقه داری، ولی آماری‌بودن بعضی رشته‌ها را دوست داری.',
    skills: ['منطق', 'آمار توصیفی', 'استدلال مبتنی بر داده'],
    caution: 'درس «ریاضی و آمار» را دست‌کم نگیر؛ در پژوهش لازم می‌شود.',
  },
  {
    name: 'فنی و حرفه‌ای / کاردانش',
    fit: 'اگر یادگیری عملی و کار با دست را بیشتر دوست داری.',
    skills: ['اندازه‌گیری', 'هندسهٔ کاربردی', 'محاسبهٔ دقیق'],
    caution: 'هندسه و محاسبه در کارگاه هم روزمره است.',
  },
]

const QUESTIONS = [
  'در یک مسئلهٔ سخت، ترجیح می‌دهم روی آن بمانم یا کنارش بگذارم و بعد برگردم؟',
  'از کدام نوع تکلیف بیشتر یاد می‌گیرم: حل تمرین، توضیح دادن به دیگران، یا ساختن شکل و مدل؟',
  'وقتی نمره‌ام پایین می‌آید، اول به کدام بخش نگاه می‌کنم: برچسب خطا یا جمع نمره؟',
  'درس‌های آیندهٔ هر رشته را از منبع رسمی خوانده‌ام یا فقط از شنیده‌ها می‌دانم؟',
]

export function Career() {
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مسیر و رشته' }]} />
      <div className="page-head">
        <div>
          <h1>مسیر و رشته</h1>
          <p>
            انتخاب رشته با علاقه و مشورت ساخته می‌شود، نه با یک صفحهٔ وب. اینجا ساختار درس‌ها، مهارت‌های لازم و پرسش‌های
            درست را می‌بینی تا گفت‌وگو با مشاور و خانواده‌ات دقیق‌تر شود.
          </p>
        </div>
        <Badge tone="ok" icon="✓">
          فعال
        </Badge>
      </div>

      <p className="notice notice--info">
        این صفحه توصیهٔ تخصصی نیست و هیچ‌جا وعدهٔ قبولی یا آمار قطعی نمی‌دهد. برای تصمیم نهایی، منابع رسمی و مشاور مدرسه
        را مبنا بگیر.
      </p>

      <div className="grid grid-3">
        <StatCard icon="📚" value="۴" label="رشته معرفی‌شده" tone="brand" />
        <StatCard icon="🧩" value="۳" label="ستون مهارت مشترک" tone="ok" />
        <StatCard icon="؟" value="۴" label="پرسش برای خودت" tone="warn" />
      </div>

      <div className="mag-grid">
        {FIELDS.map((f) => (
          <div key={f.name} className="mag-card">
            <h3>{f.name}</h3>
            <p className="text-sm">{f.fit}</p>
            <p className="text-xs text-muted">مهارت‌ها: {f.skills.join(' · ')}</p>
            <p className="text-xs">توجه: {f.caution}</p>
          </div>
        ))}
      </div>

      <Card title="پرسش‌هایی که بهتر است قبل از انتخاب جواب بدهی">
        <ol className="rules-list">
          {QUESTIONS.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ol>
      </Card>

      <Card title="چه چیزی در همین سایت کمکت می‌کند؟">
        <ul className="rules-list">
          <li>پنل پیشرفت: نشان می‌دهد کدام مبحث‌ها را محکم می‌دانی.</li>
          <li>بنچ سؤال: با فیلتر سطح و برچسب خطا، دقتت را بسنج.</li>
          <li>آزمایشگاه: اگر از ساختن و کشف خوشت می‌آید، اینجا را امتحان کن.</li>
        </ul>
        <div className="row">
          <ButtonLink to="/progress" variant="outline" size="sm">
            پنل پیشرفت
          </ButtonLink>
          <ButtonLink to="/bank" variant="outline" size="sm">
            بانک سؤال
          </ButtonLink>
          <ButtonLink to="/learn" variant="outline" size="sm">
            درس‌نامه‌ها
          </ButtonLink>
        </div>
      </Card>

      <p className="text-xs text-muted">
        تعداد مبحث‌های نوشته‌شده: {toFaDigits(allTopics.length)}. برای دیدن فهرست رسمی درس‌های هر رشته، به منابع رسمی
        آموزش و پرورش مراجعه کن.
      </p>
    </div>
  )
}

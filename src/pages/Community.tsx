import { useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, StatCard, Tabs } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { toFaDigits } from '../components/Num'
import { SAMPLE_CHALLENGES, SAMPLE_NOTICE, SAMPLE_RANKS } from '../data/samples'
import { MODULES, STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── جامعه و رقابت ───────────────────
 * این صفحه یک قاعدهٔ ثابت دارد: هر بخش که به سرور نیاز دارد، با
 * برچسب «دادهٔ نمونه» و توضیح محدودیت نشان داده می‌شود. رتبه‌بندی
 * واقعی، پیام واقعی و تیم واقعی تا اتصال پشتیبان ادعا نمی‌شوند.
 * ────────────────────────────────────────────────────
 */

type Tab = 'ranks' | 'league' | 'international' | 'teams' | 'messages'

const TABS: { id: Tab; label: string }[] = [
  { id: 'ranks', label: 'رتبه‌بندی' },
  { id: 'league', label: 'لیگ و آزمون دوره‌ای' },
  { id: 'international', label: 'چالش بین‌المللی' },
  { id: 'teams', label: 'تیم‌ها' },
  { id: 'messages', label: 'پرسش و پاسخ' },
]

export function Community() {
  const [tab, setTab] = useState<Tab>('ranks')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'جامعه' }]} />
      <div className="page-head">
        <div>
          <h1>جامعهٔ ریاضی‌یار</h1>
          <p>
            رتبه‌بندی، لیگ، تیم و پرسش‌وپاسخ. مهم‌ترین چیز در این صفحه صداقت است: هر بخشی که برای کار واقعی به سرور نیاز
            دارد، همین‌جا با برچسب روشن نشان داده می‌شود.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.needs.tone} icon={STATUS_LABEL.needs.icon}>
          {STATUS_LABEL.needs.text}
        </Badge>
      </div>

      <p className="notice">{SAMPLE_NOTICE}</p>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های جامعه" panelId="community" />
      {tab === 'ranks' && <Ranks />}
      {tab === 'league' && <LeagueTab />}
      {tab === 'international' && <International />}
      {tab === 'teams' && <Teams />}
      {tab === 'messages' && <Messages />}
    </div>
  )
}

function Ranks() {
  const [scope, setScope] = useState<'school' | 'region' | 'country'>('school')
  return (
    <div className="stack">
      <Card title="چطور امتیاز حساب می‌شود؟" subtitle="قاعدهٔ روشن، پیش از دیدن جدول">
        <ul className="rules-list">
          <li>
            <strong>تسلط</strong> ۶۰٪: نسبت پاسخ درست به کل پاسخ در ۳۰ روز اخیر، وزن‌دار به سطح سؤال.
          </li>
          <li>
            <strong>پیوستگی</strong> ۲۵٪: روزهای پیاپی با حداقل یک تمرین.
          </li>
          <li>
            <strong>تنوع</strong> ۱۵٪: تعداد مبحث‌های متفاوتی که تمرین شده‌اند.
          </li>
          <li>سرعت و تعداد سؤال در فرمول نیست، تا تمرین بی‌دقت جایزه نگیرد.</li>
        </ul>
        <p className="text-xs text-muted">
          این فرمول در نسخهٔ محلی با دادهٔ خودت هم قابل محاسبه است؛ رتبه‌بندی بین دانش‌آموزان به دادهٔ سرور نیاز دارد.
        </p>
      </Card>

      <Card
        title={`جدول ${scope === 'school' ? 'مدرسه' : scope === 'region' ? 'منطقه' : 'کشور'}`}
        actions={
          <div className="lab-modes" role="group" aria-label="دامنهٔ رتبه‌بندی">
            {(['school', 'region', 'country'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`chip${scope === s ? ' chip--active' : ''}`}
                aria-pressed={scope === s}
                onClick={() => setScope(s)}
              >
                {s === 'school' ? 'مدرسه' : s === 'region' ? 'منطقه' : 'کشور'}
              </button>
            ))}
          </div>
        }
      >
        <table className="rank-table">
          <caption className="sr-only">رتبه‌بندی نمونه با نام مستعار</caption>
          <thead>
            <tr>
              <th scope="col">رتبه</th>
              <th scope="col">نام مستعار</th>
              <th scope="col">تسلط</th>
              <th scope="col">پیوستگی</th>
              {scope !== 'country' && <th scope="col">{scope === 'school' ? 'مدرسه' : 'منطقه'}</th>}
            </tr>
          </thead>
          <tbody>
            {SAMPLE_RANKS.map((r, i) => (
              <tr key={r.alias}>
                <td>{toFaDigits(i + 1)}</td>
                <td>{r.alias}</td>
                <td className="math">{toFaDigits(r.mastery)}٪</td>
                <td className="math">{toFaDigits(r.streak)} روز</td>
                {scope !== 'country' && <td>{scope === 'school' ? r.school : 'منطقهٔ نمونه'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted">
          هیچ‌کدام از این نام‌ها شخص واقعی نیستند و این جدول نتیجهٔ هیچ آزمون واقعی نیست. هدفش نمایش درست ساختار است.
        </p>
      </Card>
    </div>
  )
}

function LeagueTab() {
  const biweekly = MODULES.find((m) => m.idea === 13)
  return (
    <div className="lab-grid">
      <Card
        title="آزمون دوره‌ای دوهفته‌یک‌بار"
        actions={<Badge tone={STATUS_LABEL.needs.tone}>{STATUS_LABEL.needs.text}</Badge>}
      >
        <p className="text-sm">{biweekly?.note}</p>
        <ul className="rules-list">
          <li>مبحث هر دوره از قبل اعلام می‌شود.</li>
          <li>زمان آزمون در همان مبحث‌های مشخص است، نه همهٔ کتاب.</li>
          <li>پس از آزمون، تحلیل خطا و پیشنهاد درس داده می‌شود.</li>
        </ul>
        <p className="text-xs text-muted">
          در نسخهٔ فعلی می‌توانی با «آزمون‌ساز» خودت آزمون همان مبحث را بسازی؛ زمان‌بندی سراسری فقط با سرور ممکن است.
        </p>
        <ButtonLink to="/exam" variant="outline" size="sm">
          آزمون‌ساز
        </ButtonLink>
      </Card>

      <Card title="برای اتصال واقعی چه لازم است؟">
        <ol className="rules-list">
          <li>حساب کاربری و نقش‌های امن (دانش‌آموز، معلم، مدرسه).</li>
          <li>جدول امتیاز روی سرور، با سیاست دسترسی برای اینکه هر کس فقط دادهٔ مجاز خودش را ببیند.</li>
          <li>زمان‌بند آزمون و قفل زمان.</li>
          <li>فرمول امتیاز نوشته‌شده و ثابت، تا رتبه قابل توضیح باشد.</li>
        </ol>
        <p className="text-xs text-muted">
          راهنمای فنی و SQL سیاست دسترسی در پوشهٔ <code className="math">docs/</code> مخزن است.
        </p>
      </Card>
    </div>
  )
}

function International() {
  return (
    <div className="stack">
      {SAMPLE_CHALLENGES.map((c) => (
        <Card
          key={c.id}
          title={c.title}
          subtitle={`زبان: ${c.lang}`}
          actions={<Badge tone={c.status === 'بدون شریک' ? 'warn' : 'info'}>{c.status}</Badge>}
        >
          <p className="text-sm">{c.note}</p>
          <p className="text-xs text-muted">
            تا وقتی یک مدرسه یا معلم در کشور دیگر رسماً همکاری نکند، این بخش «نمایشی» می‌ماند و هیچ همکاری واقعی ادعا
            نمی‌شود. زبان دوم رابط، عمداً فقط برای همین چارچوب است.
          </p>
        </Card>
      ))}
      <Card title="وضعیت واقعی این ماژول">
        <div className="grid grid-3">
          <StatCard icon="🌍" value="۰" label="شریک بین‌المللی" tone="warn" />
          <StatCard icon="📝" value="۲" label="قالب آماده" tone="brand" />
          <StatCard icon="🗣" value="۲" label="زبان پشتیبان" tone="ok" />
        </div>
      </Card>
    </div>
  )
}

function Teams() {
  return (
    <div className="lab-grid">
      <Card title="تیم درسی" actions={<Badge tone={STATUS_LABEL.needs.tone}>{STATUS_LABEL.needs.text}</Badge>}>
        <Empty icon="👥" title="تیمی ساخته نشده">
          برای تیم واقعی باید اعضا روی سرور تأیید شوند. ساختار تیم (چهار نقش: حل‌کننده، بازبین، ثبت‌کننده، ارائه‌دهنده)
          آماده است، ولی بدون سرور فقط روی کاغذ معنا دارد.
        </Empty>
      </Card>
      <Card title="می‌خواهی همین حالا گروهی کار کنی؟">
        <p className="text-sm">
          راه بی‌سرور: یک نفر از هر تیم یک آزمون از «آزمون‌ساز» بسازد، لینکش را بفرستد و بقیه همان را حل کنند. مقایسهٔ
          نتیجه را خودتان انجام دهید؛ سایت هیچ داده‌ای جابه‌جا نمی‌کند.
        </p>
        <ButtonLink to="/exam" variant="outline" size="sm">
          ساخت آزمون گروهی
        </ButtonLink>
      </Card>
    </div>
  )
}

function Messages() {
  return (
    <div className="lab-grid">
      <Card title="پرسش و پاسخ درسی" actions={<Badge tone={STATUS_LABEL.needs.tone}>{STATUS_LABEL.needs.text}</Badge>}>
        <p className="text-sm">
          پاسخ به پرسش هم‌کلاسی‌ها، توسط معلم یا دانش‌آموز، با گزارش تخلف. این ماژول عمداً پیام خصوصی ندارد: هر پیامی
          عمومی و قابل نظارت است.
        </p>
        <ul className="rules-list">
          <li>بدون پیام خصوصی، تا گفت‌وگوی بی‌نظارت شکل نگیرد.</li>
          <li>هر پیام دکمهٔ «گزارش» دارد.</li>
          <li>ناظر محتوا می‌تواند پیام را پنهان کند، با ثبت دلیل.</li>
        </ul>
        <p className="text-xs text-muted">
          گفت‌وگوی واقعی نیازمند سرور، ذخیرهٔ سابقه و نقش ناظر است. تا آن روز این بخش فقط توضیح است و فرم ساختگی هم
          ندارد.
        </p>
      </Card>
      <Card title="جایگزین همین حالا">
        <ol className="rules-list">
          <li>پرسش را در «دفترچهٔ نکته» بنویس و برای معلم بفرست.</li>
          <li>از «یار راهنما» برای سرنخ استفاده کن.</li>
          <li>اگر پرسش دربارهٔ یک سؤال مشخص است، شناسهٔ سؤال را در بانک پیدا کن و همان را بفرست.</li>
        </ol>
        <div className="row">
          <ButtonLink to="/notes" variant="outline" size="sm">
            دفترچهٔ نکته
          </ButtonLink>
          <ButtonLink to="/tutor" variant="outline" size="sm">
            یار راهنما
          </ButtonLink>
        </div>
      </Card>
    </div>
  )
}

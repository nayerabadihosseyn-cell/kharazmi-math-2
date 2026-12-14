import { Badge, Card, Breadcrumb, StatCard } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { Num, faDate, toFaDigits } from '../components/Num'
import { chapters, allTopics } from '../data/curriculum'
import { questions } from '../data/questions'
import { ERROR_TAGS } from '../data/types'
import { useOffline } from '../lib/offline'
import { latestReview } from '../data/review'
import { MODULES, statusCounts } from '../data/modules'
import { hasBackend, MODE_LABEL } from '../lib/config'
import './pages.css'

/**
 * صفحهٔ «درباره و وضعیت».
 * همهٔ عددهای این صفحه از دادهٔ واقعی برنامه خوانده می‌شوند، نه نوشتهٔ ثابت؛
 * پس هیچ‌وقت از محتوا عقب نمی‌ماند.
 */

const FEATURES: { name: string; state: 'ready' | 'partial' | 'later'; note: string }[] = [
  {
    name: 'سیستم طراحی و پوسته (روشن/تیره، کاهش حرکت)',
    state: 'ready',
    note: 'همهٔ کامپوننت‌های پایه با توکن، بدون هیچ مقدار خام',
  },
  {
    name: 'درس‌نامهٔ فصل‌های ۱ تا ۳ با خودآزمایی',
    state: 'ready',
    note: '۱۱ مبحث، هر کدام با نمونهٔ حل‌شده، خطاهای رایج و پنج خودآزمایی',
  },
  {
    name: 'شکل‌های هندسی فصل ۳',
    state: 'ready',
    note: 'نقشهٔ داده‌محور داخل برنامه رسم می‌شود؛ بدون تصویر و بدون کتابخانهٔ تازه',
  },
  { name: 'تمرین با تشخیص نوع خطا', state: 'ready', note: 'برای هر گزینهٔ نادرست، دلیل اختصاصی' },
  { name: 'آزمون زمان‌دار و تحلیل نتیجه', state: 'ready', note: 'زمان‌سنج با مهلت مطلق؛ رفرش آزمون را از بین نمی‌برد' },
  { name: 'پنل پیشرفت', state: 'ready', note: 'تسلط هر مبحث و پرتکرارترین خطا' },
  { name: 'دفترچهٔ نکته', state: 'ready', note: 'برچسب، جست‌وجو، مبحث، نشان و پشتیبان JSON' },
  { name: 'پنج محاسبه‌گر مرحله‌دار', state: 'ready', note: 'کسر، درصد، معادلهٔ خطی، رادیکال، بخش‌پذیری' },
  { name: 'نصب روی دستگاه و کار بدون اینترنت', state: 'ready', note: 'سرویس‌ورکر با کش نسخه‌بندی‌شده' },
  { name: 'نسخهٔ چاپی مبحث و برگهٔ تمرین', state: 'ready', note: 'بدون ناوبری و دکمه، با لینک‌های خوانا' },
  {
    name: 'آزمایشگاه هندسی با دستور متنی',
    state: 'ready',
    note: 'مفسر بسته بدون eval؛ شکل خروجی با همان بازبین شکل‌ها بررسی می‌شود',
  },
  {
    name: 'یار راهنما (قاعده‌محور، آفلاین)',
    state: 'partial',
    note: 'اول سرنخ، بعد گام، بعد جواب — ولی به مدل زبانی وصل نیست و ادعایش را هم نمی‌کند',
  },
  { name: 'بانک سؤال با فیلتر سطح و برچسب خطا', state: 'ready', note: 'سه فصل، جست‌وجوی متنی، پاسخ تشریحی' },
  {
    name: 'تایمر، برنامه‌ریز و تقویم مطالعه',
    state: 'ready',
    note: 'برنامه از مبحث‌های ضعیفِ پاسخ‌های واقعی ساخته می‌شود',
  },
  {
    name: 'بازی، لیگ و باشگاه',
    state: 'partial',
    note: 'بازی روی سؤال واقعی؛ رتبه‌بندی بین دانش‌آموزان نیازمند سرور است',
  },
  {
    name: 'مجله، تاریخ ریاضیات و ماه‌نامه',
    state: 'ready',
    note: 'هر دانستنی با منبع؛ تاریخ‌های تقریبی با «حدود» علامت خورده‌اند',
  },
  {
    name: 'کتابخانه و ویدئو با قاعدهٔ مجوز',
    state: 'partial',
    note: 'فقط فهرست و پیوند رسمی؛ هیچ فایلی بارگذاری نمی‌شود',
  },
  { name: 'ارسال محتوا و صف بررسی', state: 'partial', note: 'فرم و بررسی محلی؛ صف مشترک نیازمند پشتیبان است' },
  {
    name: 'رتبه‌بندی مدرسه/منطقه/کشور',
    state: 'partial',
    note: 'با دادهٔ نمونهٔ برچسب‌خورده؛ هیچ آمار واقعی ادعا نمی‌شود',
  },
  { name: 'چالش بین‌المللی', state: 'later', note: 'هیچ شریک واقعی نیست؛ فقط چارچوب اجرای آزمایشی' },
  {
    name: 'پنل مدرسه، والد و مدیریت',
    state: 'partial',
    note: 'رابط کامل و محدودیت‌ها اجراشده؛ داده نمونه و حسابرسی محلی',
  },
  { name: 'پی‌دی‌اف‌خوان آموزشی', state: 'partial', note: 'یادداشت صفحه‌ای؛ هایلایت روی متن PDF در گام بعد' },
  {
    name: 'حساب کاربری واقعی و همگام‌سازی',
    state: 'later',
    note: 'نیازمند پشتیبان؛ راهنما و SQL سیاست دسترسی در docs/',
  },
  { name: 'اتصال به مدل زبانی', state: 'later', note: 'فقط از طریق تابع امن سمت سرور؛ کلید هرگز در مرورگر نیست' },
  { name: 'فصل‌های ۴ تا ۸ کتاب', state: 'later', note: 'سه فصل اول نوشته شده؛ بقیه در نوبت است' },
  {
    name: 'انتقال فوکوس با کلید جهت در تب‌ها',
    state: 'ready',
    note: 'کلید جهت و Home/End هم تب را عوض می‌کند و هم فوکوس را می‌برد',
  },
  {
    name: 'اعلام تغییر سؤال در آزمون برای صفحه‌خوان',
    state: 'ready',
    note: 'زمان‌سنج عمداً اعلام نمی‌شود؛ ثانیه‌شماری صفحه‌خوان را غرق می‌کند',
  },
  {
    name: 'برگهٔ بازبینی برای دبیر ریاضی',
    state: 'ready',
    note: 'دستور npm run review:sheet یک فایل چاپی از کل محتوا می‌سازد',
  },
  {
    name: 'بازبینی محتوا توسط دبیر ریاضی',
    state: 'ready',
    note: `تأیید شد — ${faDate(new Date(latestReview().date).getTime())}؛ ${latestReview().scope}`,
  },
]

const STATE_LABEL = {
  ready: { text: 'آماده', tone: 'ok' as const, icon: '✓' },
  partial: { text: 'نیمه‌کاره', tone: 'warn' as const, icon: '◐' },
  later: { text: 'در فاز بعد', tone: 'danger' as const, icon: '⚑' },
}

export function About() {
  const offline = useOffline()
  const totalSections = allTopics.reduce((a, t) => a + t.sections.length, 0)
  const totalExamples = allTopics.reduce((a, t) => a + t.examples.length, 0)
  const totalChecks = allTopics.reduce((a, t) => a + t.checks.length, 0)

  const offlineText =
    offline === 'ready'
      ? 'فعال — این صفحه بعد از اولین بازدید بدون اینترنت هم باز می‌شود.'
      : offline === 'installing'
        ? 'در حال آماده‌سازی…'
        : offline === 'dev'
          ? 'در حالت توسعه غیرفعال است؛ فقط در نسخهٔ منتشرشده فعال می‌شود.'
          : offline === 'unsupported'
            ? 'این مرورگر از سرویس‌ورکر پشتیبانی نمی‌کند؛ سایت کار می‌کند ولی آفلاین نه.'
            : 'ثبت نشد. یک بار صفحه را با Ctrl+Shift+R تازه کن.'

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'درباره و وضعیت' }]} />

      <div className="page-head">
        <div>
          <h1>درباره و وضعیت</h1>
          <p>
            این صفحه ادعا نمی‌کند همه‌چیز تمام است. هر قابلیت یکی از سه وضعیت را دارد: آماده، نیمه‌کاره، یا در فاز بعد.
            فهرست کامل {toFaDigits(MODULES.length)} بخش سامانه با وضعیت دقیق‌تر در صفحهٔ «نقشهٔ سامانه» است:{' '}
            {toFaDigits(statusCounts().live)} فعال، {toFaDigits(statusCounts().local)} آزمایشی/محلی،{' '}
            {toFaDigits(statusCounts().needs)} نیازمند پشتیبان. عددهای زیر از خود برنامه خوانده می‌شوند، پس همیشه با
            محتوای واقعی می‌خوانند. این جدول با هر تسک به‌روز می‌شود و تنها جایی است که وضعیت پروژه نوشته می‌شود.
          </p>
        </div>
        <ButtonLink to="/help" variant="outline" size="sm">
          راهنما و پرسش‌های پرتکرار
        </ButtonLink>
      </div>

      <div className="grid grid-4">
        <StatCard icon="📚" value={<Num value={chapters.length} />} label="فصل" hint="هر دو نوشته شده" tone="ok" />
        <StatCard icon="📐" value={<Num value={allTopics.length} />} label="مبحث" hint="با درس‌نامهٔ کامل" tone="ok" />
        <StatCard
          icon="✎"
          value={<Num value={questions.length} />}
          label="سؤال"
          hint="هر گزینه با دلیل خطا"
          tone="ok"
        />
        <StatCard
          icon="🏷"
          value={<Num value={Object.keys(ERROR_TAGS).length} />}
          label="برچسب خطا"
          hint="همه در استفاده"
          tone="ok"
        />
      </div>

      <Card title="حالت اجرا" subtitle="صریح، نه مبهم">
        <p className="text-sm">{MODE_LABEL}</p>
        <p className="text-sm text-muted">
          {hasBackend
            ? 'سرویس پشتیبان تنظیم شده است؛ با این حال، هر ماژول تا وقتی واقعاً آزمایش نشود «فعال» اعلام نمی‌شود.'
            : 'بدون پشتیبان: هیچ ورود، همگام‌سازی یا رتبه‌بندی واقعی وجود ندارد. همهٔ دادهٔ شخصی روی همین دستگاه می‌ماند و قابلیت‌های نیازمند سرور با دادهٔ نمونه و برچسب روشن نمایش داده می‌شوند.'}
        </p>
        <ButtonLink to="/modules" variant="outline" size="sm">
          نقشهٔ سامانه
        </ButtonLink>
      </Card>

      <Card title="وضعیت قابلیت‌ها" subtitle="بدون اغراق، بدون «به‌زودی»">
        <div className="stack-sm">
          {FEATURES.map((f) => (
            <div key={f.name} className="row-between about-row">
              <div>
                <span>{f.name}</span>
                <span className="text-xs text-muted about-row__note">{f.note}</span>
              </div>
              <Badge tone={STATE_LABEL[f.state].tone} icon={STATE_LABEL[f.state].icon}>
                {STATE_LABEL[f.state].text}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-2">
        <Card title="آفلاین و نصب روی دستگاه">
          <div className="row-between about-row">
            <span>وضعیت سرویس‌ورکر</span>
            <Badge tone={offline === 'ready' ? 'ok' : offline === 'dev' ? 'info' : 'warn'}>
              {offline === 'ready' ? 'فعال' : offline === 'dev' ? 'توسعه' : 'در انتظار'}
            </Badge>
          </div>
          <p className="text-sm text-muted">{offlineText}</p>
          <p className="text-sm text-muted">
            نصب: در کروم دسکتاپ از نوار آدرس آیکون نصب را بزن؛ در اندروید از منوی مرورگر «افزودن به صفحهٔ اصلی»؛ در آیفون
            از Safari و دکمهٔ Share → «Add to Home Screen».
          </p>
        </Card>

        <Card title="معماری در یک نگاه">
          <ul className="about-list">
            <li>
              React ۱۸ + TypeScript سخت‌گیرانه + Vite. هیچ چارچوب CSS استفاده نشده و همهٔ استایل‌ها از توکن‌های طراحی
              می‌آیند.
            </li>
            <li>
              محتوا در <code className="math">src/data/curriculum.ts</code> است، نه در JSX؛ فهرست مبحث‌ها از همان داده
              ساخته می‌شود.
            </li>
            <li>
              همهٔ داده‌های شخصی در <code className="math">localStorage</code> همین دستگاه می‌مانند. هیچ درخواستی به سرور
              فرستاده نمی‌شود.
            </li>
            <li>
              {toFaDigits(totalSections)} بخش درسی، {toFaDigits(totalExamples)} نمونهٔ حل‌شده و {toFaDigits(totalChecks)}{' '}
              خودآزمایی.
            </li>
          </ul>
        </Card>
      </div>

      <Card title="محدودیت‌هایی که باید بدانی">
        <ul className="about-list">
          <li>
            نکته‌ها و پاسخ‌ها فقط روی همین مرورگر می‌مانند؛ با پاک‌کردن دادهٔ مرورگر از بین می‌روند. برای دفترچه، فایل
            پشتیبان بگیر.
          </li>
          <li>آفلاین‌شدن پس از اولین بازدید است؛ برای بار اول به اینترنت نیاز داری.</li>
          <li>
            محتوا در تاریخ {faDate(new Date(latestReview().date).getTime())} با {latestReview().tool} بازبینی و تأیید
            شد؛ دامنهٔ تأیید: {latestReview().scope}. این تأیید انسانی است، نه ادعای خطاناپذیری: اگر ایرادی دیدی، همان
            برگه را با <code className="math">npm run review:sheet</code> بساز و شناسهٔ سؤال را بگوی.
          </li>
          <li>هیچ بخشی از برنامه از هوش مصنوعی استفاده نمی‌کند.</li>
        </ul>
      </Card>
    </div>
  )
}

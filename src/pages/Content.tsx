import { Link } from 'react-router-dom'
import { Banner, Card, Empty, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'

/* ------------------------------ ویدئوها ------------------------------- */
export type VideoEntry = {
  title: string
  creator: string
  platform: string
  topic: string
  url?: string
  note: string
}

/**
 * ⚠️ فقط پیوند به منبع اصلی. هیچ ویدئویی بازنشر یا دانلود نمی‌شود.
 * تا وقتی لینک تأییدشده‌ای توسط تیم ثبت نشود، ورودی «بدون پیوند» می‌ماند و
 * در رابط کاربری صریحاً همین وضعیت نشان داده می‌شود.
 */
export const videos: VideoEntry[] = [
  { title: 'رادیکال و ساده‌سازی آن', creator: 'منتظر انتخاب معلم تأییدشده', platform: 'آپارات', topic: 'ch2-t2', note: 'در انتظار افزودن پیوند رسمی توسط تیم محتوا' },
  { title: 'اتحادهای جبری با مثال', creator: 'منتظر انتخاب معلم تأییدشده', platform: 'آپارات', topic: 'ch5-t1', note: 'در انتظار افزودن پیوند رسمی' },
  { title: 'شیب و معادلهٔ خط', creator: 'منتظر انتخاب معلم تأییدشده', platform: 'آپارات', topic: 'ch6-t1', note: 'در انتظار افزودن پیوند رسمی' },
]

export function Videos() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="ویدئوهای آموزشی" desc="فقط پیوند به منبع اصلی، همراه با نام سازنده. هیچ فایل ویدئویی در این سامانه بازنشر نمی‌شود." badge={<Status value="آزمایشی" title="ساختار آماده است؛ پیوندهای تأییدشده هنوز ثبت نشده‌اند." />} />
      <Banner kind="warn" title="وضعیت واقعی">
        هیچ ویدئویی در این نسخه به‌صورت تأییدشده پیوند نشده است. برای افزودن، نام معلم، نشانی مبدأ، اجازهٔ درج پیوند و
        مبحث مرتبط را ثبت کن. جای خالی را با ویدئوی ساختگی پر نمی‌کنیم.
      </Banner>
      {videos.map((v) => (
        <div key={v.title} className="card">
          <div className="row-between">
            <div>
              <strong>{v.title}</strong>
              <p className="muted small" style={{ margin: '2px 0 0' }}>
                سازنده: {v.creator} · منبع: {v.platform}
              </p>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <span className="badge badge-warn">بدون پیوند تأییدشده</span>
              <Link className="btn btn-sm btn-outline" to={`/learn/${v.topic}`}>
                درس مرتبط
              </Link>
            </div>
          </div>
          <p className="small muted" style={{ margin: '8px 0 0' }}>
            {v.note}
          </p>
        </div>
      ))}
    </div>
  )
}

/* ----------------------------- آیا می‌دانید ---------------------------- */
const facts = [
  {
    text: 'عدد π گنگ است: نمی‌توان آن را به‌صورت کسر دقیق نوشت. اعشار آن هرگز پایان نمی‌یابد و متناوب هم نمی‌شود.',
    source: 'تعریف استاندارد عدد گویا و گنگ — ریاضی نهم، فصل عددهای حقیقی',
  },
  {
    text: 'در هر مثلث، مجموع زاویه‌ها همیشه ۱۸۰ درجه است — در هندسهٔ اقلیدسی. در هندسهٔ کروی این مجموع بیشتر از ۱۸۰ درجه می‌شود.',
    source: 'قضیهٔ مجموع زوایای مثلث (اقلیدس، عناصر، کتاب اول)',
  },
  {
    text: 'دلیل اینکه ۰٫۹۹۹… برابر ۱ است: اگر x = ۰٫۹۹۹… آنگاه ۱۰x = ۹٫۹۹۹… و ۱۰x − x = ۹، پس ۹x = ۹ و x = ۱.',
    source: 'جمع جبری سری هندسی متناهی‌نشدنی — قابل بررسی با همان روش فصل اعشار متناوب',
  },
  {
    text: 'عدد ۱۷۲۹ نخستین عددی است که نشان داده شد عدد اول «ویلسون» نیست؛ محاسبات دستی آن ماه‌ها طول کشید.',
    source: 'تاریخ ریاضیات — ادوارد وارینگ، ۱۷۷۰',
  },
  {
    text: 'خوارزمی، ریاضی‌دان ایرانی سدهٔ سوم، با کتاب حساب جبر و مقابله بنیان‌گذار جبر به شمار می‌رود. واژهٔ «الگوریتم» از نام او گرفته شده است.',
    source: 'تاریخ ریاضیات — مدخل «الخوارزمی»',
  },
]

export function DidYouKnow() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="آیا می‌دانید؟" desc="دانستنی‌های کوتاه همراه با منبع، برای پیوند دادن ریاضی به دنیای واقعی." badge={<Status value="فعال" />} />
      <div className="grid grid-2">
        {facts.map((f, i) => (
          <Card key={i} title={`نکتهٔ ${toFa(i + 1)}`}>
            <p style={{ margin: '0 0 10px' }}>{f.text}</p>
            <p className="muted small" style={{ margin: 0 }}>
              منبع: {f.source}
            </p>
          </Card>
        ))}
      </div>
      <Banner kind="info" title="سیاست محتوا">
        هر دانستنی باید منبع قابل‌بررسی داشته باشد. اگر منبعی نامطمئن باشد، در سامانه منتشر نمی‌شود.
      </Banner>
    </div>
  )
}

/* ----------------------------- تاریخ ریاضیات --------------------------- */
const timeline = [
  { year: 'حدود ۱۸۰۰ پ.م.', title: 'لوح پلیمپتون ۳۲۲', text: 'قدیمی‌ترین نمونهٔ شناخته‌شدهٔ سه‌گانهٔ فیثاغورسی (۳،۴،۵) بر لوح بابلی.', source: 'موزهٔ بریتانیا — لوح YBC 7289' },
  { year: 'حدود ۳۰۰ پ.م.', title: 'عناصر اقلیدس', text: 'نخستین ساختار نظام‌مند برهان در هندسه که همچنان تدریس می‌شود.', source: 'اقلیدس، عناصر' },
  { year: 'حدود ۸۲۰ م.', title: 'خوارزمی و جبر', text: 'کتاب «الجبر و المقابله» روش‌های حل معادلات را نظام‌مند کرد.', source: 'الخوارزمی، الجبر و المقابله' },
  { year: '۱۰۲۰ م.', title: 'ابن هیثم و هندسهٔ بصری', text: 'کارهای او در هندسه و نورشناسی به روش تجربی-ریاضی کمک کرد.', source: 'کتاب المناظر' },
  { year: '۱۲۰۲ م.', title: 'فیبوناچی و دستگاه اعشاری', text: 'کتاب Liber Abaci دستگاه عددی هندی-عربی را در اروپا معرفی کرد.', source: 'Leonardo of Pisa, Liber Abaci' },
  { year: '۱۶۳۷ م.', title: 'دکارت و هندسهٔ تحلیلی', text: 'پیوند جبر و هندسه با دستگاه مختصات — همان ایدهٔ پشت معادلهٔ خط.', source: 'Descartes, La Géométrie' },
  { year: '۱۷۳۵ م.', title: 'اویلر و نمادها', text: 'رواج نمادهایی مانند e، π و f(x) در نوشتار ریاضی.', source: 'Euler, Introductio in analysin infinitorum (1748)' },
]

export function History() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="تاریخ ریاضیات" desc="خط زمانی دستاوردهای ایران و جهان، با ذکر منبع. هر مدخل باید قابل بررسی باشد." badge={<Status value="آزمایشی" title="مدخل‌های منتخب؛ کامل نیست." />} />
      <ol className="timeline">
        {timeline.map((t) => (
          <li key={t.title}>
            <span className="timeline-year">{t.year}</span>
            <div className="timeline-body">
              <strong>{t.title}</strong>
              <p style={{ margin: '2px 0 4px' }}>{t.text}</p>
              <p className="muted small" style={{ margin: 0 }}>
                منبع: {t.source}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* -------------------------------- کتابخانه ----------------------------- */
export function Library() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="کتابخانه" desc="فقط کتاب‌هایی که اجازهٔ انتشار آزاد دارند یا پیوند رسمی دارند." badge={<Status value="آزمایشی" />} />
      <Banner kind="warn" title="چرا کتاب بازنشر نمی‌شود">
        کتاب درسی ایران دارای حق نشر است. این بخش فقط پیوند به درگاه رسمی می‌دهد و فایل کتاب را بارگذاری نمی‌کند.
      </Banner>
      <div className="grid grid-2">
        <Card title="کتاب درسی ریاضی نهم" subtitle="پیوند رسمی، مطابق سال چاپ">
          <p className="muted" style={{ marginTop: 0 }}>
            برای دریافت نسخهٔ رسمی و به‌روز، از درگاه کتاب‌های درسی استفاده کن و سال چاپ را بررسی کن.
          </p>
          <div className="row" style={{ gap: 6 }}>
            <span className="badge badge-warn">نیازمند تأیید پیوند</span>
            <Link className="btn btn-sm btn-outline" to="/textbooks">
              صفحهٔ کتاب‌های درسی
            </Link>
          </div>
        </Card>
        <Card title="منابع آزاد و متن‌باز ریاضی" subtitle="مجوز آزاد">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>OpenStax Math — مجموعهٔ آزاد با مجوز CC BY (نیاز به بررسی نسخهٔ فارسی)</li>
            <li>Khan Academy — پیوند به محتوای عمومی، بدون بازنشر</li>
            <li>GeoGebra Materials — فعالیت‌های آزاد با ذکر سازنده</li>
          </ul>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            هر پیوند پیش از نمایش نهایی باید توسط ناظر محتوا بررسی شود.
          </p>
        </Card>
      </div>
    </div>
  )
}

/* ----------------------------- کتاب‌های درسی --------------------------- */
export function Textbooks() {
  const grades = ['هفتم', 'هشتم', 'نهم']
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="کتاب‌های رسمی درسی" desc="فقط پیوند رسمی؛ بدون بازنشر فایل." badge={<Status value="آزمایشی" />} />
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>پایه</th>
              <th>درس</th>
              <th>نوع دسترسی</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => (
              <tr key={g}>
                <td>{g}</td>
                <td>ریاضی</td>
                <td>پیوند به درگاه رسمی کتب درسی</td>
                <td>
                  <span className="badge badge-warn">پیوند تأییدشده ثبت نشده</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Banner kind="info" title="چرا لینک ساخته‌شده نیست">
        نشانی درگاه رسمی ممکن است تغییر کند. نمی‌خواهیم لینک شکسته یا اشتباه بگذاریم؛ ثبت پیوند رسمی توسط تیم محتوا در
        فهرست کارها است.
      </Banner>
    </div>
  )
}

/* ------------------------------ مخزن آزمون ---------------------------- */
export function ExamsArchive() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="مخزن آزمون‌ها و تست‌های مرجع" desc="هر آزمون با منبع، سال، مبحث و پاسخ تشریحی — فقط با اجازهٔ نشر." badge={<Status value="نیازمند اتصال پشتیبان" />} />
      <Empty icon="🗃️" title="مخزن هنوز خالی است">
        هیچ آزمون دارای مجوز انتشار در پروژه ذخیره نشده است. افزودن آزمون بدون اجازهٔ صریح، نقض حقوق نشر است و انجام
        نمی‌شود.
      </Empty>
      <Card title="قالب ثبت آزمون">
        <pre className="code-block" dir="ltr">{`{
  "title": "آزمون نوبت اول — ریاضی نهم",
  "source": "نام منبع رسمی",
  "year": "1404",
  "license": "اجازهٔ صریح مکتوب / CC BY",
  "topics": ["ch2-t2", "ch5-t1"],
  "questions": [{ "prompt": "...", "solution": ["..."] }]
}`}</pre>
      </Card>
    </div>
  )
}

/* ------------------------------- مقاله‌ها ----------------------------- */
export function Articles() {
  const items = [
    { title: 'چرا ۰٫۹۹۹… برابر ۱ است؟', author: 'تیم محتوای پروژه', status: 'در انتظار بررسی ناظر' },
    { title: 'سه راه برای فهم بهتر اتحادها', author: 'تیم محتوای پروژه', status: 'در انتظار بررسی ناظر' },
    { title: 'خطاهای رایج در ساده‌سازی رادیکال', author: 'تیم محتوای پروژه', status: 'در انتظار بررسی ناظر' },
  ]
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="مرکز مقاله" desc="مقاله‌های دانش‌آموز و معلم پس از بررسی علمی و نگارشی منتشر می‌شوند." badge={<Status value="آزمایشی" />} />
      {items.map((i) => (
        <div key={i.title} className="card row-between">
          <div>
            <strong>{i.title}</strong>
            <p className="muted small" style={{ margin: '2px 0 0' }}>
              نویسنده: {i.author}
            </p>
          </div>
          <span className="badge badge-warn">{i.status}</span>
        </div>
      ))}
      <Banner kind="info" title="فرایند انتشار">
        ارسال → بررسی علمی → بررسی نگارشی → تأیید مجوز و منابع → انتشار. بدون عبور از این مراحل چیزی منتشر نمی‌شود.
        <div style={{ marginTop: 6 }}>
          <Link to="/moderator">صف بررسی ناظر محتوا ←</Link>
        </div>
      </Banner>
    </div>
  )
}

/* ------------------------------- ماه‌نامه ---------------------------- */
export function Monthly() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="ماه‌نامهٔ ریاضی‌یار" desc="معما، مقاله، روش تدریس و آثار منتخب — شمارهٔ ماهانه." badge={<Status value="آمادهٔ اجرای آزمایشی" />} />
      <div className="card magazine">
        <span className="badge badge-brand">شمارهٔ ۱ — پیش‌نویس</span>
        <h2 style={{ margin: '10px 0 6px' }}>معمای ماه: عدد گمشده</h2>
        <p>
          مجموع سه عدد متوالی ۷۲ است. کوچک‌ترین عدد کدام است؟ راه‌حل را در «دفترچهٔ نکته» بنویس و بعد از یک هفته پاسخ
          را در همین صفحه ببین.
        </p>
        <p className="muted small" style={{ margin: 0 }}>
          وضعیت: پیش‌نویس داخلی — شماره پس از تأیید ناظر محتوا منتشر می‌شود.
        </p>
      </div>
      <Card title="ساختار هر شماره">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>معمای ماه + پاسخ تشریحی</li>
          <li>یک مقالهٔ کوتاه با منابع</li>
          <li>روش تدریس برای معلمان</li>
          <li>آثار منتخب دانش‌آموزان (با اجازهٔ انتشار)</li>
        </ul>
      </Card>
    </div>
  )
}

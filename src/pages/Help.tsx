import { Card } from '../components/Surfaces'
import { Badge } from '../components/Surfaces'

const faq = [
  {
    q: 'الان چه چیزی از سایت کار می‌کند؟',
    a: 'پوسته و سیستم طراحی، درس‌نامهٔ فصل ۱ (سه مبحث)، ۳۰ سؤال تمرین با تحلیل خطا، پنل پیشرفت و آزمون زمان‌دار با تحلیل کار می‌کنند. دفترچهٔ نکته و محاسبه‌گر در تسک‌های بعدی ساخته می‌شوند. هر بخشی که آماده نیست، صریحاً «در فاز بعد» علامت خورده است.',
  },
  {
    q: 'چرا بعضی صفحه‌ها خالی‌اند؟',
    a: 'چون عمداً هیچ دکمه یا پیوندی بدون عملکرد ساخته نمی‌شود. هر صفحهٔ خالی می‌گوید در کدام تسک ساخته می‌شود.',
  },
  {
    q: 'داده‌های من کجا ذخیره می‌شود؟',
    a: 'فقط روی همین دستگاه در حافظهٔ مرورگر. هیچ داده‌ای به سرور فرستاده نمی‌شود. تنظیم پوسته هم همین‌جا ذخیره می‌شود.',
  },
  {
    q: 'چطور پوستهٔ تیره را روشن کنم؟',
    a: 'دکمهٔ ماه/خورشید در بالای صفحه. انتخاب شما ذخیره می‌شود.',
  },
  {
    q: 'آیا این سایت روی موبایل کار می‌کند؟',
    a: 'بله. همهٔ صفحات برای عرض ۳۷۵ پیکسل طراحی شده‌اند و هیچ اسکرول افقی ندارند.',
  },
  {
    q: 'کلیدهای میان‌بر صفحه‌کلید چیست؟',
    a: 'Tab برای حرکت بین کنترل‌ها، Enter برای فعال‌سازی، Esc برای بستن منو و مودال. اولین Tab لینک «پرش به محتوای اصلی» را نشان می‌دهد.',
  },
]

export function Help() {
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>راهنما</h1>
          <p>پاسخ پرسش‌های پرتکرار و توضیح صادقانهٔ محدودیت‌های این مرحله.</p>
        </div>
      </div>

      <div className="stack">
        {faq.map((f, i) => (
          <details key={f.q} className="faq" open={i === 0}>
            <summary className="faq__q">{f.q}</summary>
            <p className="faq__a">{f.a}</p>
          </details>
        ))}
      </div>

      <Card title="محدودیت‌های فعلی — صادقانه">
        <div className="stack-sm">
          <div className="row-between">
            <span>سیستم طراحی و پوسته</span>
            <Badge tone="ok" icon="✓">
              فعال
            </Badge>
          </div>
          <div className="row-between">
            <span>درس‌نامه و سؤال</span>
            <Badge tone="warn" icon="◐">
              در فاز بعد
            </Badge>
          </div>
          <div className="row-between">
            <span>آزمون و تحلیل</span>
            <Badge tone="warn" icon="◐">
              در فاز بعد
            </Badge>
          </div>
          <div className="row-between">
            <span>حساب کاربری و همگام‌سازی</span>
            <Badge tone="danger" icon="⚑">
              فاز ۴
            </Badge>
          </div>
          <div className="row-between">
            <span>هوش مصنوعی</span>
            <Badge tone="danger" icon="⚑">
              فاز ۷
            </Badge>
          </div>
        </div>
      </Card>
    </div>
  )
}

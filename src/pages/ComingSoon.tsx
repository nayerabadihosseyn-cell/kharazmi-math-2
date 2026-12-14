import { Link } from 'react-router-dom'
import { Badge, Card } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'

export type FeatureKey = 'learn' | 'practice' | 'exam' | 'progress' | 'notes' | 'calculators' | 'about'

type FeatureInfo = {
  title: string
  phase: string
  status: 'در حال ساخت' | 'در فاز بعد'
  summary: string
  will: string[]
  task: string
}

export const featurePages: Record<FeatureKey, FeatureInfo> = {
  learn: {
    title: 'آموزش',
    phase: 'فاز ۱ · تسک T-102',
    status: 'در فاز بعد',
    summary: 'درس‌نامهٔ فصل ۱ و ۲ با نمونهٔ حل‌شده و نمایش تسلط.',
    will: [
      'درس‌نامهٔ ۷ مبحث (مجموعه‌ها و عددهای حقیقی)',
      'نمونهٔ حل‌شده برای هر مبحث',
      'درصد تسلط به تفکیک مبحث',
      'پیوند هر مبحث به تمرین و آزمون مرتبط',
    ],
    task: 'T-102',
  },
  practice: {
    title: 'تمرین',
    phase: 'فاز ۱ · تسک T-104',
    status: 'در فاز بعد',
    summary: 'تمرین هدفمند که سؤال‌ها را بر اساس ضعف واقعی تو انتخاب می‌کند.',
    will: ['انتخاب سؤال بر اساس تسلط هر مبحث', 'پاسخ تشریحی پس از هر سؤال', 'ثبت نتیجه در پنل پیشرفت'],
    task: 'T-104',
  },
  exam: {
    title: 'آزمون',
    phase: 'فاز ۱ · تسک T-104',
    status: 'در فاز بعد',
    summary: 'آزمونک و آزمون مبحثی با زمان‌سنج و بازخورد پس از پایان.',
    will: ['آزمونک سریع و آزمون مبحثی', 'زمان‌سنج', 'مرور پاسخ‌ها با تحلیل خطا'],
    task: 'T-104',
  },
  progress: {
    title: 'پیشرفت',
    phase: 'فاز ۱ · تسک T-103',
    status: 'در فاز بعد',
    summary: 'تسلط به تفکیک مبحث، الگوی خطاها و قدم بعدی پیشنهادی.',
    will: ['نمودار تسلط هر مبحث', 'پرتکرارترین خطاها با نام', 'پیشنهاد قدم بعدی بر اساس دادهٔ واقعی'],
    task: 'T-103',
  },
  notes: {
    title: 'دفترچهٔ نکته',
    phase: 'فاز ۱ · تسک T-105',
    status: 'در فاز بعد',
    summary: 'نوشتن، دسته‌بندی و جست‌وجوی نکته‌ها — ذخیره روی همین دستگاه.',
    will: ['افزودن و ویرایش نکته', 'برچسب و جست‌وجو', 'ذخیرهٔ محلی و کارکرد آفلاین'],
    task: 'T-105',
  },
  calculators: {
    title: 'محاسبه‌گر',
    phase: 'فاز ۱ · تسک T-106',
    status: 'در فاز بعد',
    summary: 'سه محاسبه‌گر با نمایش مراحل حل، نه فقط پاسخ نهایی.',
    will: ['کسر و درصد', 'معادلهٔ خطی', 'رادیکال', 'مرحله‌به‌مرحله با توضیح مفهوم'],
    task: 'T-106',
  },
  about: {
    title: 'درباره و وضعیت',
    phase: 'فاز ۱ · تسک T-107',
    status: 'در فاز بعد',
    summary: 'شفاف‌سازی اینکه چه چیزی واقعاً کار می‌کند و چه چیزی نه.',
    will: ['جدول وضعیت همهٔ قابلیت‌ها', 'توضیح معماری', 'محدودیت‌های صادقانه'],
    task: 'T-107',
  },
}

export function ComingSoon({ feature }: { feature: FeatureInfo }) {
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 'var(--sp-2)' }}>
            <Badge tone="warn" icon="◐">
              {feature.status}
            </Badge>
            <Badge>{feature.phase}</Badge>
          </div>
          <h1>{feature.title}</h1>
          <p>{feature.summary}</p>
        </div>
      </div>

      <Card title="در این بخش چه چیزی ساخته می‌شود؟" subtitle={`برنامه‌ریزی‌شده در تسک ${feature.task}`}>
        <ul className="stack-sm" style={{ margin: 0 }}>
          {feature.will.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </Card>

      <Card title="چرا الان خالی است؟">
        <p style={{ margin: 0 }}>
          این صفحه عمداً به‌صورت «در انتظار ساخت» نمایش داده می‌شود تا هیچ دکمه یا پیوندی بدون عملکرد نماند. طبق قرارداد
          پروژه، قابلیت ناتمام کامل جلوه داده نمی‌شود.
        </p>
      </Card>

      <div className="row">
        <ButtonLink to="/" variant="primary">
          صفحهٔ اصلی
        </ButtonLink>
        <ButtonLink to="/design" variant="outline">
          سیستم طراحی
        </ButtonLink>
        <Link to="/help" className="text-sm">
          راهنما
        </Link>
      </div>
    </div>
  )
}

export function NotFoundPageActions() {
  return (
    <div className="row">
      <ButtonLink to="/" variant="primary">
        صفحهٔ اصلی
      </ButtonLink>
      <Button onClick={() => window.history.back()} variant="outline">
        بازگشت
      </Button>
    </div>
  )
}

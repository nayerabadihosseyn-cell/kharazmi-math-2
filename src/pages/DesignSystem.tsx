import { tabIndexFor, useRadioKeys } from '../components/ChoiceGroup'
import { useState } from 'react'
import {
  Badge,
  Breadcrumb,
  Card,
  Empty,
  MasteryBar,
  ProgressBar,
  ProgressRing,
  Skeleton,
  SkeletonCard,
  StatCard,
  Tabs,
  Tooltip,
} from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Checkbox, Radio, Select, TextArea, TextInput } from '../components/Field'
import { Modal, Toast, ToastStack } from '../components/Overlays'
import { QuestionCard, QuestionCardDemo } from '../components/QuestionCard'
import { RichText } from '../components/RichText'
import { Num, Formula, Percent, faDate } from '../components/Num'

/**
 * گالری داخلی — ابزار بازبینی.
 * هر کامپوننت باید همهٔ حالت‌هایش را اینجا نشان دهد:
 * عادی، hover، focus، active، disabled، loading، خطا، خالی.
 */

function Section({
  id,
  title,
  desc,
  children,
}: {
  id: string
  title: string
  desc: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="ds-section">
      <header className="ds-section__head">
        <h2>{title}</h2>
        <p className="text-sm text-muted">{desc}</p>
      </header>
      <div className="stack">{children}</div>
    </section>
  )
}

const swatches = [
  ['--brand-600', 'var(--brand-600)'],
  ['--brand-50', 'var(--brand-50)'],
  ['--brand-200', 'var(--brand-200)'],
  ['--accent-500', 'var(--accent-500)'],
  ['--accent-600', 'var(--accent-600)'],
  ['--ok', 'var(--ok)'],
  ['--warn', 'var(--warn)'],
  ['--danger', 'var(--danger)'],
  ['--info', 'var(--info)'],
  ['--n-900', 'var(--n-900)'],
  ['--n-600', 'var(--n-600)'],
  ['--n-400', 'var(--n-400)'],
  ['--n-200', 'var(--n-200)'],
  ['--n-50', 'var(--n-50)'],
  ['--surface', 'var(--surface)'],
]

export function DesignSystem() {
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState<{ tone: 'ok' | 'danger' | 'info'; title: string } | null>(null)
  const [selected, setSelected] = useState<number | null>(0)
  const cardRadio = useRadioKeys(3, false)

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>سیستم طراحی</h1>
          <p>
            گالری داخلی برای بازبینی. هر کامپوننت با همهٔ حالت‌های الزامی: عادی، hover، focus، active، disabled، loading،
            خطا و خالی. این صفحه در تولید برای کاربر عادی نمایش داده نمی‌شود.
          </p>
        </div>
      </div>

      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'سیستم طراحی' }]} />

      {/* ───────────────────────── رنگ ───────────────────────── */}
      <Section
        id="colors"
        title="رنگ"
        desc="یک رنگ برند، یک مکمل، چهار کارکردی، هفت خنثی. کامپوننت‌ها فقط از نقش‌ها استفاده می‌کنند."
      >
        <div className="ds-swatches">
          {swatches.map(([name, value]) => (
            <div key={name} className="ds-swatch">
              <span className="ds-swatch__chip" style={{ background: value }} />
              <code>{name}</code>
            </div>
          ))}
        </div>
        <Card title="نقش‌های معنایی" subtitle="در پوستهٔ تیره، همین نام‌ها مقدار دیگری می‌گیرند">
          <div className="ds-swatches">
            {[
              '--bg',
              '--surface',
              '--surface-sunken',
              '--text',
              '--text-muted',
              '--border',
              '--border-strong',
              '--ring',
            ].map((n) => (
              <div key={n} className="ds-swatch">
                <span className="ds-swatch__chip" style={{ background: `var(${n})` }} />
                <code>{n}</code>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      {/* ─────────────────────── تایپوگرافی ───────────────────── */}
      <Section id="type" title="تایپوگرافی" desc="مقیاس ۱٫۲۵ از ۱۳ تا ۴۰ پیکسل. ارتفاع خط متن ۱٫۹ برای خوانایی فارسی.">
        <Card>
          <div className="stack-sm">
            {[
              ['--fs-3xl · 40px', 'fs-3xl', 'ریاضی‌یار نهم'],
              ['--fs-2xl · 32px', 'fs-2xl', 'بشناس کجا را نمی‌فهمی'],
              ['--fs-xl · 26px', 'fs-xl', 'مجموعه‌ها و عددهای حقیقی'],
              ['--fs-lg · 21px', 'fs-lg', 'اصل شمول و عدم شمول'],
              ['--fs-base · 17px', 'fs-base', 'متن اصلی: دانش‌آموز باید بداند کدام مهارت را باید تقویت کند.'],
              ['--fs-sm · 15px', 'fs-sm', 'متن فرعی: توضیح کوتاه زیر عنوان.'],
              ['--fs-xs · 13px', 'fs-xs', 'برچسب و پانویس: ۱۴۰۴'],
            ].map(([token, cls, sample]) => (
              <div key={token} className="ds-type-row">
                <code className="ds-row__label">{token}</code>
                <span className={cls}>{sample}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="قاعدهٔ ارقام" subtitle="متن فارسی → ارقام فارسی · فرمول و ورودی → لاتین با جهت مستقل">
          <div className="grid grid-2">
            <div>
              <p className="text-sm text-muted">در متن:</p>
              <p>
                امروز <Num value={1404} /> سال است و تسلط تو <Percent value={64} /> است.
              </p>
              <p className="text-xs text-muted">تاریخ: {faDate(Date.now())}</p>
            </div>
            <div>
              <p className="text-sm text-muted">در فرمول (LTR):</p>
              <p>
                <Formula>√72 = 6√2</Formula> و <Formula>x² − 9 = (x−3)(x+3)</Formula>
              </p>
              <p className="text-xs text-muted">
                مختصات: <Formula>(-3, 2)</Formula>
              </p>
            </div>
          </div>
        </Card>
      </Section>

      {/* ───────────────────────── فاصله ───────────────────────── */}
      <Section id="space" title="فاصله و شعاع" desc="فقط مضرب ۴. هیچ مقدار دلبخواه در پروژه مجاز نیست.">
        <Card>
          <div className="ds-space">
            {[1, 2, 3, 4, 5, 6, 8, 10, 16].map((n) => (
              <div key={n} className="ds-space__item">
                <span className="ds-space__bar" style={{ width: `var(--sp-${n})` }} />
                <code>--sp-{n}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card title="شعاع و سایه">
          <div className="row" style={{ gap: 'var(--sp-4)', alignItems: 'flex-end' }}>
            {['--r-sm', '--r-md', '--r-lg', '--r-xl', '--r-full'].map((r) => (
              <div key={r} className="stack-sm" style={{ alignItems: 'center' }}>
                <div className="ds-radius" style={{ borderRadius: `var(${r})` }} />
                <code className="text-xs">{r}</code>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 'var(--sp-5)', gap: 'var(--sp-4)' }}>
            {['--shadow-1', '--shadow-2', '--shadow-3'].map((s) => (
              <div key={s} className="ds-shadow" style={{ boxShadow: `var(${s})` }}>
                <code className="text-xs">{s}</code>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      {/* ───────────────────────── دکمه ───────────────────────── */}
      <Section id="button" title="دکمه" desc="چهار گونه، سه اندازه، شش حالت. همه با صفحه‌کلید قابل استفاده.">
        <Card title="گونه‌ها">
          <div className="ds-grid-row">
            <Button variant="primary">اصلی</Button>
            <Button variant="outline">خطی</Button>
            <Button variant="ghost">شبح</Button>
            <Button variant="danger">خطرناک</Button>
          </div>
        </Card>
        <Card title="اندازه‌ها">
          <div className="row" style={{ alignItems: 'center' }}>
            <Button size="sm">کوچک</Button>
            <Button size="md">متوسط</Button>
            <Button size="lg">بزرگ</Button>
          </div>
        </Card>
        <Card title="حالت‌ها">
          <div className="ds-grid-row">
            <Button>عادی</Button>
            <Button disabled>غیرفعال</Button>
            <Button loading>در حال ارسال</Button>
            <Button variant="outline" disabled>
              غیرفعال
            </Button>
            <Button variant="outline" loading>
              بارگذاری
            </Button>
            <Tooltip text="راهنمای دکمه">
              <Button variant="ghost" iconOnly aria-label="اطلاعات">
                ؟
              </Button>
            </Tooltip>
          </div>
          <p className="text-xs text-muted" style={{ marginTop: 'var(--sp-3)' }}>
            hover، focus و active را با ماوس و Tab آزمایش کنید.
          </p>
        </Card>
        <Card title="دکمهٔ پیوندی و بلوک">
          <div className="row">
            <ButtonLink to="/design" variant="primary">
              پیوند اصلی
            </ButtonLink>
            <ButtonLink to="/design" variant="outline">
              پیوند خطی
            </ButtonLink>
          </div>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            <Button block>دکمهٔ تمام‌عرض</Button>
          </div>
        </Card>
      </Section>

      {/* ───────────────────────── فرم ───────────────────────── */}
      <Section
        id="form"
        title="فرم"
        desc="برچسب همیشه به ورودی متصل است. خطا با role=alert و aria-invalid اعلام می‌شود."
      >
        <Card title="ورودی متن">
          <TextInput label="نام مستعار" placeholder="مثلاً ستارهٔ ریاضی" hint="این نام در پروفایل عمومی دیده می‌شود." />
          <TextInput label="پاسخ کوتاه" placeholder="۳۰" ltr hint="ارقام فارسی و لاتین هر دو پذیرفته می‌شود." />
          <TextInput label="ورودی نامعتبر" defaultValue="۱۲a" error="پاسخ باید فقط عدد باشد." />
          <TextInput label="غیرفعال" defaultValue="قابل ویرایش نیست" disabled />
          <TextInput label="خواندنی" defaultValue="فقط خواندن" readOnly />
        </Card>
        <Card title="متن بلند، انتخاب و چک‌باکس">
          <TextArea label="توضیح" placeholder="نکته یا توضیح خود را بنویسید…" hint="حداکثر ۲۰۰۰ نویسه" />
          <TextArea label="با خطا" error="متن نمی‌تواند خالی باشد." />
          <Select label="مبحث" defaultValue="">
            <option value="">انتخاب کنید</option>
            <option>مجموعه‌ها</option>
            <option>عددهای حقیقی</option>
          </Select>
          <Select label="غیرفعال" disabled defaultValue="x">
            <option value="x">غیرفعال</option>
          </Select>
          <Checkbox label="مرا به یاد بسپار" hint="روی این دستگاه" />
          <Checkbox label="چک‌باکس غیرفعال" disabled />
          <Checkbox label="چک‌باکس با خطا" error="برای ادامه باید بپذیرید." />
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend className="field__label" style={{ marginBottom: 'var(--sp-2)' }}>
              انتخاب تک‌گزینه‌ای
            </legend>
            <Radio name="ds-radio" label="گزینهٔ اول" defaultChecked />
            <Radio name="ds-radio" label="گزینهٔ دوم" />
            <Radio name="ds-radio" label="گزینهٔ غیرفعال" disabled />
          </fieldset>
        </Card>
      </Section>

      {/* ───────────────────────── نشان ───────────────────────── */}
      <Section id="badge" title="نشان وضعیت" desc="پنج رنگ برای وضعیت‌های معنایی. وضعیت هرگز فقط با رنگ بیان نمی‌شود.">
        <Card>
          <div className="ds-grid-row">
            <Badge>عادی</Badge>
            <Badge tone="brand">برند</Badge>
            <Badge tone="ok" icon="✓">
              فعال
            </Badge>
            <Badge tone="warn" icon="◐">
              آزمایشی
            </Badge>
            <Badge tone="danger" icon="⚑">
              نیازمند پشتیبان
            </Badge>
            <Badge tone="info" icon="ℹ">
              اطلاع
            </Badge>
          </div>
        </Card>
      </Section>

      {/* ───────────────────────── کارت ───────────────────────── */}
      <Section id="card" title="کارت" desc="سه گونه: ساده، قابل‌کلیک، انتخاب‌شده.">
        <div className="grid grid-3">
          <Card title="کارت ساده" subtitle="با زیرعنوان">
            <p className="text-sm text-muted" style={{ margin: 0 }}>
              محتوای نمونهٔ کارت.
            </p>
          </Card>
          <Card title="کارت کلیک‌پذیر" to="/design">
            <p className="text-sm text-muted" style={{ margin: 0 }}>
              کل کارت یک پیوند است.
            </p>
          </Card>
          <Card title="کارت انتخاب‌شده" selected>
            <p className="text-sm text-muted" style={{ margin: 0 }}>
              حالت انتخاب با حاشیهٔ برند.
            </p>
          </Card>
        </div>
      </Section>

      {/* ─────────────────────── عمق سه‌بعدی ─────────────────────── */}
      <Section
        id="depth"
        title="عمق سه‌بعدی"
        desc="سه لایهٔ زنده برای کل سایت: تیلت سطح‌ها با اشارهگر، مکعب ریاضی چرخان و ورودی صحنه از عمق. با ماوس ظریف کار می‌کند و با «ترجیح کاهش حرکت» کاملاً خاموش می‌شود."
      >
        <div className="grid grid-3">
          <Card title="سطح تیلت‌شونده" subtitle="ماوس را روی همین کارت بگیر">
            <p className="text-sm text-muted" style={{ margin: 0 }}>
              همهٔ کارت‌ها، آمارها و کارت سؤال با همین لایه زنده‌اند؛ زاویه از <code>--tilt-max</code> می‌آید و نور
              اشارهگر روی سطح دنبال می‌شود.
            </p>
          </Card>
          <Card title="مکعب ریاضی" subtitle="شش وجه، یک چرخش پیوسته">
            <div className="cube-stage">
              <div className="cube3d" aria-hidden="true">
                <span className="cube3d__face cube3d__face--front">√</span>
                <span className="cube3d__face cube3d__face--back">π</span>
                <span className="cube3d__face cube3d__face--right">∞</span>
                <span className="cube3d__face cube3d__face--left">∠</span>
                <span className="cube3d__face cube3d__face--top">Δ</span>
                <span className="cube3d__face cube3d__face--bottom">≅</span>
              </div>
            </div>
          </Card>
          <Card title="توکن‌های عمق" subtitle="منبع مقادیر، مثل بقیهٔ سیستم">
            <ul className="stack-sm" style={{ margin: 0, paddingInlineStart: 'var(--sp-5)' }}>
              <li>
                <code>--perspective</code> — عمق صحنهٔ هیرو
              </li>
              <li>
                <code>--perspective-close</code> — عمق نزدیک کارت‌ها و مکعب
              </li>
              <li>
                <code>--depth-1/2/3</code> — لایه‌های متن و شیء در هیرو
              </li>
              <li>
                <code>--tilt-max</code> — بیشینهٔ چرخش با اشارهگر
              </li>
              <li>
                <code>--dur-slow</code> — ورودی صحنه از عمق
              </li>
            </ul>
          </Card>
        </div>
      </Section>

      {/* ─────────────────────── آمار و پیشرفت ───────────────── */}
      <Section
        id="data"
        title="آمار، پیشرفت و تسلط"
        desc="کامپوننت‌های داده — مقدارهای این گالری نمونه‌اند تا حالت «صفر» و «میانه» و «کامل» دیده شود؛ عددهای واقعی در صفحهٔ پیشرفت و خانه از پاسخ‌های خودت می‌آیند."
      >
        <div className="grid grid-4">
          <StatCard icon="🎯" value={<Percent value={64} />} label="تسلط کلی" />
          <StatCard icon="✓" value={<Num value={28} />} label="پاسخ درست" tone="ok" />
          <StatCard icon="!" value={<Num value={3} />} label="مبحث ضعیف" tone="danger" />
          <StatCard icon="◐" value={<Num value={12} />} label="در حال یادگیری" tone="warn" />
        </div>
        <div className="grid grid-2">
          <Card title="نوار پیشرفت">
            <div className="stack">
              <ProgressBar value={0} label="صفر" />
              <ProgressBar value={45} label="میانه" />
              <ProgressBar value={100} label="کامل" tone="ok" />
              <ProgressBar value={30} tone="warn" label="هشدار" />
            </div>
          </Card>
          <Card title="حلقهٔ پیشرفت">
            <div className="row" style={{ justifyContent: 'space-around' }}>
              <ProgressRing value={0} label="صفر" />
              <ProgressRing value={64} label="میانه" />
              <ProgressRing value={100} label="کامل" />
            </div>
          </Card>
        </div>
        <Card title="نوار تسلط مبحث">
          <div className="stack">
            <MasteryBar topic="معرفی مجموعه" value={86} />
            <MasteryBar topic="زیرمجموعه و اجتماع" value={58} />
            <MasteryBar topic="اصل شمول" value={21} />
          </div>
        </Card>
      </Section>

      {/* ───────────────────────── تب‌ها ───────────────────────── */}
      <Section id="tabs" title="تب‌ها" desc="با کلیدهای جهت‌دار حرکت می‌کنند. روی موبایل اسکرول افقی دارند.">
        <Card>
          <Tabs
            label="نمونهٔ تب"
            tabs={[
              { id: 'a', label: 'درس‌نامه' },
              { id: 'b', label: 'نمونهٔ حل‌شده' },
              { id: 'c', label: 'تمرین' },
            ]}
            value={tab}
            onChange={setTab}
          />
          <p style={{ marginTop: 'var(--sp-4)', marginBottom: 0 }}>
            محتوای تب «{tab === 'a' ? 'درس‌نامه' : tab === 'b' ? 'نمونهٔ حل‌شده' : 'تمرین'}».
          </p>
        </Card>
      </Section>

      {/* ──────────────────────── حالت خالی ───────────────────── */}
      <Section id="empty" title="حالت خالی، بارگذاری و خطا" desc="هیچ لیستی بدون این سه حالت طراحی نمی‌شود.">
        <div className="grid grid-2">
          <Empty
            icon="📭"
            title="هنوز چیزی اینجا نیست"
            action={
              <Button size="sm" variant="primary">
                افزودن اولین مورد
              </Button>
            }
          >
            وقتی داده‌ای وجود ندارد، به کاربر بگویید قدم بعدی چیست.
          </Empty>
          <div className="stack">
            <SkeletonCard />
            <Card>
              <div className="stack-sm">
                <Skeleton width="40%" />
                <Skeleton />
                <Skeleton width="75%" />
                <Skeleton variant="circle" />
              </div>
            </Card>
          </div>
        </div>
      </Section>

      {/* ──────────────────── مودال و اعلان ──────────────────── */}
      <Section
        id="overlay"
        title="مودال و اعلان"
        desc="فوکوس مودال تله می‌شود، Esc می‌بندد و فوکوس به دکمهٔ فراخواننده برمی‌گردد."
      >
        <Card>
          <div className="row">
            <Button onClick={() => setModal(true)}>باز کردن مودال</Button>
            <Button variant="outline" onClick={() => setToast({ tone: 'ok', title: 'تغییرات ذخیره شد' })}>
              اعلان موفق
            </Button>
            <Button variant="outline" onClick={() => setToast({ tone: 'danger', title: 'اتصال برقرار نشد' })}>
              اعلان خطا
            </Button>
            <Button variant="outline" onClick={() => setToast({ tone: 'info', title: 'اطلاع‌رسانی' })}>
              اعلان اطلاع
            </Button>
          </div>
        </Card>
        <Modal
          open={modal}
          onClose={() => setModal(false)}
          title="نمونهٔ مودال"
          footer={
            <>
              <Button variant="outline" onClick={() => setModal(false)}>
                انصراف
              </Button>
              <Button onClick={() => setModal(false)}>تأیید</Button>
            </>
          }
        >
          <p>با Esc ببندید. فوکوس داخل مودال می‌ماند و پس از بستن به دکمهٔ قبلی برمی‌گردد.</p>
          <TextInput label="فیلد داخل مودال" placeholder="برای تست تلهٔ فوکوس" />
        </Modal>
        {toast && (
          <ToastStack>
            <Toast tone={toast.tone} title={toast.title} onClose={() => setToast(null)}>
              این اعلان پس از ۶ ثانیه خودکار بسته می‌شود.
            </Toast>
          </ToastStack>
        )}
      </Section>

      {/* ────────────────────── کارت سؤال ───────────────────── */}
      <Section
        id="question"
        title="کارت سؤال"
        desc="همان کارتی که در تمرین و آزمون استفاده می‌شود، با هر دو حالت: بی‌پاسخ و پس از پاسخ."
      >
        <div className="grid grid-2">
          <QuestionCardDemo />
          <div className="stack">
            <Card title="حالت انتخاب‌نشده / پاسخ‌داده‌نشده">
              <p className="text-sm text-muted" style={{ margin: 0 }}>
                گزینه‌ها با نقش radiogroup اعلام می‌شوند.
              </p>
            </Card>
            <Card title="حالت پس از پاسخ">
              <p className="text-sm text-muted" style={{ margin: 0 }}>
                گزینهٔ درست سبز، گزینهٔ اشتباه انتخاب‌شده قرمز و پاسخ تشریحی باز می‌شود.
              </p>
            </Card>
          </div>
        </div>
        <div className="card">
          <QuestionCard
            prompt={<RichText text="اگر $|A| = 12$ و $|B| = 9$ و $|A ∩ B| = 4$ باشد، $|A ∪ B|$ چند است؟" />}
            choices={['۱۷', '۲۱', '۱۳', '۲۵']}
            selected={1}
            revealed
            correctIndex={0}
            meta={{ topic: 'اصل شمول و عدم شمول', difficulty: 'آسان', index: { current: 1, total: 5 } }}
            solution="۱۲ + ۹ − ۴ = ۱۷. اگر اشتراک را کم نکنیم، اعضای مشترک دو بار شمرده می‌شوند."
            wrongNotes={[
              'اشتراک را کم نکرده‌اید؛ ۱۲+۹=۲۱ دو بار شمردن است.',
              '۱۲+۹−۸؛ اشتراک را دو بار کم کرده‌اید.',
              'بیست‌وپنج از جمع اشتباه درآمده است.',
            ]}
          />
        </div>
      </Section>

      {/* ─────────────────────── حالت‌های دیگر ─────────────────── */}
      <Section id="misc" title="مسیر راهنما و راهنماور" desc="Breadcrumb و Tooltip.">
        <Card>
          <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آموزش', to: '/learn' }, { label: 'مجموعه‌ها' }]} />
          <div className="row">
            <Tooltip text="این یک راهنمای کوتاه است">
              <Button variant="outline">روی من نگه دار</Button>
            </Tooltip>
            <Tooltip text="توضیح محاسبه">
              <span className="text-sm" tabIndex={0} style={{ textDecoration: 'underline dotted' }}>
                پیوند اطلاعاتی
              </span>
            </Tooltip>
          </div>
        </Card>
      </Section>

      <Section id="selection" title="کارت انتخاب‌شده (نمونهٔ تعاملی)" desc="برای آزمون حالت انتخاب.">
        <Card>
          <p className="text-sm text-muted">
            گزینهٔ انتخاب‌شده: {selected === null ? 'هیچ' : ['اول', 'دوم', 'سوم'][selected]}
          </p>
          <div className="row" role="radiogroup" aria-label="نمونهٔ انتخاب کارت">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                ref={cardRadio.setRef(i)}
                type="button"
                role="radio"
                aria-checked={selected === i}
                tabIndex={tabIndexFor(i, selected)}
                onClick={() => setSelected(i)}
                onKeyDown={(e) => cardRadio.onKeyDown(e, i)}
                className={`card ds-mini-select${selected === i ? ' card--selected' : ''}`}
              >
                {['گزینهٔ اول', 'گزینهٔ دوم', 'گزینهٔ سوم'][i]}
              </button>
            ))}
          </div>
        </Card>
      </Section>
    </div>
  )
}

import { useState, type ReactNode } from 'react';
import { Badge } from '../components/Badge';
import { Breadcrumb } from '../components/Breadcrumb';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Checkbox';
import { Empty } from '../components/Empty';
import { Input } from '../components/Input';
import { MasteryBar } from '../components/MasteryBar';
import { Math } from '../components/Math';
import { Modal } from '../components/Modal';
import { Num } from '../components/Num';
import { Progress } from '../components/Progress';
import { QuestionCard } from '../components/QuestionCard';
import { Radio, RadioGroup } from '../components/Radio';
import { Select } from '../components/Select';
import { Skeleton } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { Tabs } from '../components/Tabs';
import { Textarea } from '../components/Textarea';
import { Tooltip } from '../components/Tooltip';
import { useToast } from '../components/Toast';
import {
  IconFlag,
  IconHelp,
  IconRefresh,
  IconXCircle,
} from '../components/icons';
import styles from './DesignPage.module.css';

type ListState = 'ready' | 'loading' | 'empty' | 'error';

const SELECT_OPTIONS = [
  { value: 'sets', label: 'مجموعه‌ها' },
  { value: 'numbers', label: 'عددهای حقیقی' },
  { value: 'later', label: 'گزینهٔ فازهای بعد' },
];

function Section({
  id,
  title,
  note,
  children,
  wide = false,
}: {
  id: string;
  title: string;
  note?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 className={styles.sectionTitle} id={id}>
        {title}
      </h2>
      {note && <p className={styles.sectionNote}>{note}</p>}
      <div className={wide ? `${styles.row} ${styles.rowWide}` : styles.row}>{children}</div>
    </section>
  );
}

function Cell({ caption, children, wide = false }: { caption: string; children: ReactNode; wide?: boolean }) {
  return (
    <figure className={wide ? `${styles.cell} ${styles.cellWide}` : styles.cell}>
      <div className={styles.sample}>{children}</div>
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}

/**
 * صفحهٔ داخلی بازبینی: همهٔ کامپوننت‌ها در همهٔ حالت‌ها.
 * بدون محتوای درسی، بدون دادهٔ واقعی.
 */
export default function DesignPage() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [listState, setListState] = useState<ListState>('ready');
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState('first');
  const [selectedCard, setSelectedCard] = useState('one');

  const showLoadingThenReady = (): void => {
    setListState('loading');
    window.setTimeout(() => setListState('ready'), 800);
  };

  return (
    <div className={styles.page}>
      <Breadcrumb items={[{ label: 'خانه', href: '/' }, { label: 'صفحهٔ طراحی' }]} />

      <header className={styles.hero}>
        <h1 className={styles.heroTitle}>گالری طراحی</h1>
        <p className={styles.heroLead}>
          همهٔ کامپوننت‌های سامانه در همهٔ حالت‌ها؛ این صفحه فقط ابزار بازبینی است و دادهٔ واقعی
          ندارد.
        </p>
      </header>

      {/* ——— دکمه‌ها ——— */}
      <Section id="sec-buttons" title="دکمه‌ها" note="چهار واریانت × سه اندازه؛ hover و focus را با ماوس و Tab امتحان کنید.">
        <Cell caption="اصلی — عادی">
          <Button>دکمهٔ اصلی</Button>
        </Cell>
        <Cell caption="اصلی — focus (حلقهٔ دیدنی)">
          <Button className={styles.showcaseFocus}>دکمهٔ اصلی</Button>
        </Cell>
        <Cell caption="اصلی — بارگذاری">
          <Button loading>در حال بارگذاری</Button>
        </Cell>
        <Cell caption="اصلی — غیرفعال">
          <Button disabled>غیرفعال</Button>
        </Cell>
        <Cell caption="خطی">
          <Button variant="outline">دکمهٔ خطی</Button>
        </Cell>
        <Cell caption="خطی — غیرفعال">
          <Button variant="outline" disabled>
            غیرفعال
          </Button>
        </Cell>
        <Cell caption="شبح">
          <Button variant="ghost">دکمهٔ شبح</Button>
        </Cell>
        <Cell caption="شبح — بارگذاری">
          <Button variant="ghost" loading>
            بارگذاری
          </Button>
        </Cell>
        <Cell caption="خطرناک">
          <Button variant="danger">دکمهٔ خطرناک</Button>
        </Cell>
        <Cell caption="خطرناک — غیرفعال">
          <Button variant="danger" disabled>
            غیرفعال
          </Button>
        </Cell>
        <Cell caption="اندازه‌ها: sm / md / lg">
          <div className={styles.cluster}>
            <Button size="sm">کوچک</Button>
            <Button size="md">متوسط</Button>
            <Button size="lg">بزرگ</Button>
          </div>
        </Cell>
        <Cell caption="تمام‌عرض (block)">
          <Button block>دکمهٔ تمام‌عرض</Button>
        </Cell>
      </Section>

      {/* ——— فیلدها ——— */}
      <Section id="sec-fields" title="فیلدها" note="ورودی، متنی و انتخابی؛ حالت‌های خطا، غیرفعال و خواندنی.">
        <Cell caption="ورودی — عادی با راهنما">
          <Input label="نمونهٔ ورودی" placeholder="متن نمونه" hint="این یک راهنمای کوتاه است" />
        </Cell>
        <Cell caption="ورودی — focus">
          <Input label="نمونهٔ ورودی" defaultValue="دارای فوکوس" className={styles.showcaseFocus} />
        </Cell>
        <Cell caption="ورودی — خطا">
          <Input label="نمونهٔ ورودی" defaultValue="مقدار نادرست" error="این فیلد خطا دارد" />
        </Cell>
        <Cell caption="ورودی — الزامی">
          <Input label="نمونهٔ الزامی" required placeholder="پر کردن لازم است" />
        </Cell>
        <Cell caption="ورودی — غیرفعال">
          <Input label="نمونهٔ ورودی" disabled defaultValue="غیرفعال" />
        </Cell>
        <Cell caption="ورودی — خواندنی">
          <Input label="نمونهٔ ورودی" readOnly defaultValue="فقط‌خواندنی" />
        </Cell>
        <Cell caption="متنی (textarea)">
          <Textarea label="نمونهٔ متنی" rows={3} placeholder="چند سطر بنویسید…" hint="حداکثر چند سطر" />
        </Cell>
        <Cell caption="متنی — خطا">
          <Textarea label="نمونهٔ متنی" rows={2} error="متن کوتاه‌تر بنویسید" defaultValue="کوتاه" />
        </Cell>
        <Cell caption="انتخابی (select)">
          <Select label="نمونهٔ انتخابی" options={SELECT_OPTIONS} defaultValue="sets" hint="یک گزینه انتخاب کنید" />
        </Cell>
        <Cell caption="انتخابی — خطا">
          <Select label="نمونهٔ انتخابی" options={SELECT_OPTIONS} error="انتخاب الزامی است" />
        </Cell>
        <Cell caption="انتخابی — غیرفعال">
          <Select label="نمونهٔ انتخابی" options={SELECT_OPTIONS} disabled defaultValue="sets" />
        </Cell>
        <Cell caption="ورودی فرمول — ارقام لاتین">
          <Input label="ورودی عددی" dir="ltr" inputMode="decimal" defaultValue="3.14" className={styles.ltrField} />
        </Cell>
      </Section>

      {/* ——— چک‌باکس و رادیو ——— */}
      <Section id="sec-choice" title="چک‌باکس و رادیو" note="انتخاب‌شده، فوکوس، غیرفعال و خطا.">
        <Cell caption="چک‌باکس — عادی">
          <Checkbox label="گزینهٔ بدون انتخاب" defaultChecked={false} />
        </Cell>
        <Cell caption="چک‌باکس — انتخاب‌شده">
          <Checkbox label="گزینهٔ انتخاب‌شده" checked={checked} onChange={setChecked} />
        </Cell>
        <Cell caption="چک‌باکس — focus">
          <Checkbox label="دارای فوکوس" defaultChecked className={styles.showcaseFocusChoice} />
        </Cell>
        <Cell caption="چک‌باکس — غیرفعال">
          <Checkbox label="غیرفعال" disabled />
        </Cell>
        <Cell caption="چک‌باکس — خطا">
          <Checkbox label="نیازمند تأیید" error="تأیید لازم است" />
        </Cell>
        <Cell caption="رادیو — گروه">
          <RadioGroup legend="نمونهٔ گروه رادیو">
            <Radio
              name="design-radio"
              label="گزینهٔ نخست"
              checked={radio === 'first'}
              onChange={() => setRadio('first')}
            />
            <Radio
              name="design-radio"
              label="گزینهٔ دوم"
              checked={radio === 'second'}
              onChange={() => setRadio('second')}
            />
            <Radio name="design-radio" label="گزینهٔ غیرفعال" disabled />
          </RadioGroup>
        </Cell>
        <Cell caption="رادیو — خطا">
          <RadioGroup legend="با خطا">
            <Radio name="design-radio-error" label="گزینهٔ عادی" error="یکی را انتخاب کنید" />
          </RadioGroup>
        </Cell>
      </Section>

      {/* ——— کارت ——— */}
      <Section id="sec-card" title="کارت" note="ساده و قابل‌کلیک؛ حالت عادی، hover و انتخاب‌شده.">
        <Cell caption="ساده — عادی">
          <Card>
            <p className={styles.cardText}>کارت ساده برای نمایش محتوا.</p>
          </Card>
        </Cell>
        <Cell caption="ساده — انتخاب‌شده">
          <Card selected>
            <p className={styles.cardText}>کارتی که انتخاب شده است.</p>
          </Card>
        </Cell>
        <Cell caption="قابل‌کلیک — hover و کلیک کنید">
          <Card
            selected={selectedCard === 'one'}
            onClick={() => setSelectedCard(selectedCard === 'one' ? '' : 'one')}
          >
            <p className={styles.cardText}>کارت قابل‌کلیک (کل کارت دکمه است).</p>
          </Card>
        </Cell>
        <Cell caption="قابل‌کلیک — گزینهٔ دوم">
          <Card
            selected={selectedCard === 'two'}
            onClick={() => setSelectedCard(selectedCard === 'two' ? '' : 'two')}
          >
            <p className={styles.cardText}>با کلیک، انتخاب جابه‌جا می‌شود.</p>
          </Card>
        </Cell>
      </Section>

      {/* ——— Badge ——— */}
      <Section id="sec-badge" title="نشان وضعیت (Badge)" note="پنج رنگ وضعیت؛ همیشه با آیکون و متن، نه فقط رنگ.">
        <Cell caption="ok — موفق">
          <Badge tone="ok">انجام شد</Badge>
        </Cell>
        <Cell caption="warn — هشدار">
          <Badge tone="warn">نیاز به بررسی</Badge>
        </Cell>
        <Cell caption="danger — خطر">
          <Badge tone="danger">نادرست</Badge>
        </Cell>
        <Cell caption="info — اطلاع">
          <Badge tone="info">در حال یادگیری</Badge>
        </Cell>
        <Cell caption="neutral — خنثی">
          <Badge tone="neutral">اسکلت</Badge>
        </Cell>
      </Section>

      {/* ——— Progress ——— */}
      <Section id="sec-progress" title="پیشرفت" note="خطی و حلقه‌ای؛ درصد با ارقام فارسی.">
        <Cell caption="خطی — ۴۵٪ (تیره‌کمان)">
          <Progress value={45} tone="accent" label="پیشرفت نمونه" showValue />
        </Cell>
        <Cell caption="خطی — ۱۰۰٪ (برند)">
          <Progress value={100} tone="brand" label="تکمیل‌شده" showValue />
        </Cell>
        <Cell caption="خطی — ۰٪">
          <Progress value={0} label="شروع‌نشده" showValue />
        </Cell>
        <Cell caption="حلقه‌ای — ۶۵٪">
          <Progress variant="ring" value={65} tone="accent" showValue ariaLabel="پیشرفت حلقه‌ای نمونه" />
        </Cell>
        <Cell caption="حلقه‌ای — ۹۰٪ (برند)">
          <Progress variant="ring" value={90} tone="brand" showValue ariaLabel="پیشرفت حلقه‌ای نمونه" />
        </Cell>
      </Section>

      {/* ——— Tabs ——— */}
      <Section id="sec-tabs" title="زبانه‌ها (Tabs)" note="کلیدهای جهت‌دار با جهت RTL، Home و End؛ زبانهٔ سوم غیرفعال است." wide>
        <Cell caption="سه زبانه با پنل‌های واقعی" wide>
          <Tabs
            ariaLabel="نمونهٔ زبانه‌ها"
            items={[
              {
                id: 'first',
                label: 'نخستین زبانه',
                content: (
                  <div className={styles.tabPanel}>
                    <p>محتوای پنل نخست.</p>
                    <Badge tone="info">پنل فعال</Badge>
                  </div>
                ),
              },
              {
                id: 'second',
                label: 'دومین زبانه',
                content: (
                  <div className={styles.tabPanel}>
                    <p>محتوای پنل دوم با یک پیشرفت نمونه.</p>
                    <Progress value={30} showValue ariaLabel="پیشرفت نمونه در پنل دوم" />
                  </div>
                ),
              },
              {
                id: 'third',
                label: 'سومین (غیرفعال)',
                disabled: true,
                content: <p>هرگز نمایش داده نمی‌شود.</p>,
              },
            ]}
          />
        </Cell>
      </Section>

      {/* ——— Modal ——— */}
      <Section id="sec-modal" title="مودال" note="تلهٔ فوکوس، بستن با Esc و کلیک بیرون؛ فوکوس به دکمه برمی‌گردد." wide>
        <Cell caption="باز کردن مودال" wide>
          <Button onClick={() => setModalOpen(true)}>باز کردن مودال</Button>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="عنوان مودال"
            footer={
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setModalOpen(false);
                    toast.push({ tone: 'info', title: 'انصراف داده شد' });
                  }}
                >
                  انصراف
                </Button>
                <Button
                  onClick={() => {
                    setModalOpen(false);
                    toast.push({ tone: 'ok', title: 'تأیید شد', message: 'اعلان موفقیت را ببینید.' });
                  }}
                >
                  تأیید
                </Button>
              </>
            }
          >
            <p>
              مودال با Tab داخل خودش می‌چرخد، با Esc بسته می‌شود و فوکوس به دکمهٔ بازکننده
              برمی‌گردد.
            </p>
          </Modal>
        </Cell>
      </Section>

      {/* ——— Toast ——— */}
      <Section id="sec-toast" title="اعلان‌ها (Toast)" note="سه وضعیت؛ اعلان پس از ۵ ثانیه خودش بسته می‌شود یا با دکمهٔ بستن." wide>
        <Cell caption="موفقیت / هشدار / خطا / اطلاع" wide>
          <div className={styles.cluster}>
            <Button
              variant="outline"
              onClick={() => toast.push({ tone: 'ok', title: 'آزمون ثبت شد', message: 'پیشرفت شما ذخیره شد.' })}
            >
              اعلان موفقیت
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.push({ tone: 'warn', title: 'پاسخ بدون اطمینان' })}
            >
              اعلان هشدار
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.push({ tone: 'danger', title: 'ثبت ناموفق', message: 'دوباره تلاش کنید.' })}
            >
              اعلان خطا
            </Button>
            <Button
              variant="ghost"
              onClick={() => toast.push({ tone: 'info', title: 'یادآوری تمرین' })}
            >
              اعلان اطلاع
            </Button>
          </div>
        </Cell>
      </Section>

      {/* ——— حالت‌های لیست ——— */}
      <Section
        id="sec-list"
        title="حالت‌های لیست"
        note="عادی، بارگذاری، خالی و خطا — برای هر لیستی در اپ لازم است."
        wide
      >
        <Cell caption="گزینهٔ حالت را بزنید؛ «تلاش دوباره» واقعاً کار می‌کند" wide>
          <div className={styles.cluster}>
            <Button
              size="sm"
              variant={listState === 'ready' ? 'primary' : 'outline'}
              aria-pressed={listState === 'ready'}
              onClick={() => setListState('ready')}
            >
              داده‌ها
            </Button>
            <Button
              size="sm"
              variant={listState === 'loading' ? 'primary' : 'outline'}
              aria-pressed={listState === 'loading'}
              onClick={() => setListState('loading')}
            >
              بارگذاری
            </Button>
            <Button
              size="sm"
              variant={listState === 'empty' ? 'primary' : 'outline'}
              aria-pressed={listState === 'empty'}
              onClick={() => setListState('empty')}
            >
              خالی
            </Button>
            <Button
              size="sm"
              variant={listState === 'error' ? 'primary' : 'outline'}
              aria-pressed={listState === 'error'}
              onClick={() => setListState('error')}
            >
              خطا
            </Button>
          </div>

          <div className={styles.listArea} aria-busy={listState === 'loading'}>
            {listState === 'ready' && (
              <div className={styles.statGrid}>
                <StatCard label="شاخص نمونهٔ یک" value={12} hint="چهار روز گذشته" icon={<IconFlag />} />
                <StatCard label="شاخص نمونهٔ دو" value={7} hint="هفتاد درصد هدف" icon={<IconFlag />} />
                <StatCard label="شاخص نمونهٔ سه" value="۲۴" hint="بدون واحد" icon={<IconFlag />} />
              </div>
            )}
            {listState === 'loading' && (
              <div className={styles.statGrid}>
                <Skeleton variant="block" />
                <Skeleton variant="block" />
                <Skeleton variant="block" />
              </div>
            )}
            {listState === 'empty' && (
              <Empty
                title="هنوز موردی نیست"
                description="وقتی موردی ثبت شود، همین‌جا می‌بینیدش."
                action={
                  <Button size="sm" variant="outline" onClick={() => setListState('ready')}>
                    نمایش نمونه
                  </Button>
                }
              />
            )}
            {listState === 'error' && (
              <div className={styles.errorBox}>
                <span className={styles.errorIcon} aria-hidden="true">
                  <IconXCircle size="xl" />
                </span>
                <div className={styles.errorBody}>
                  <p className={styles.errorTitle}>بارگذاری انجام نشد</p>
                  <p className={styles.errorText}>ارتباط برقرار نشد؛ دوباره تلاش کنید.</p>
                  <Button size="sm" variant="outline" onClick={showLoadingThenReady}>
                    <IconRefresh size="sm" />
                    تلاش دوباره
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Cell>
      </Section>

      {/* ——— Skeleton ——— */}
      <Section id="sec-skeleton" title="اسکلت بارگذاری (Skeleton)" note="متنی، بلوکی و دایره‌ای؛ با prefers-reduced-motion حرکت حذف می‌شود.">
        <Cell caption="متنی — سه خط">
          <Skeleton variant="text" lines={3} />
        </Cell>
        <Cell caption="بلوکی">
          <Skeleton variant="block" />
        </Cell>
        <Cell caption="دایره‌ای">
          <Skeleton variant="circle" />
        </Cell>
      </Section>

      {/* ——— Empty ——— */}
      <Section id="sec-empty" title="حالت خالی (Empty)" note="آیکون، عنوان، توضیح و اقدام.">
        <Cell caption="با اقدام" wide>
          <Empty
            title="چیزی برای نمایش نیست"
            description="پس از اولین تمرین، نتایج اینجا ظاهر می‌شود."
            action={
              <Button size="sm" variant="outline" onClick={() => toast.push({ tone: 'info', title: 'نمونهٔ خالی' })}>
                اقدام نمونه
              </Button>
            }
          />
        </Cell>
      </Section>

      {/* ——— Breadcrumb ——— */}
      <Section id="sec-breadcrumb" title="مسیرنما (Breadcrumb)" note="خانه و آموزش پیوند واقعی‌اند؛ آخرین قسمت صفحهٔ جاری است.">
        <Cell caption="سه سطح" wide>
          <Breadcrumb
            items={[
              { label: 'خانه', href: '/' },
              { label: 'آموزش', href: '/learn' },
              { label: 'زیربخش نمونه' },
            ]}
          />
        </Cell>
      </Section>

      {/* ——— Tooltip ——— */}
      <Section id="sec-tooltip" title="راهنمای شناور (Tooltip)" note="با hover یا Tab باز می‌شود، با Esc می‌بندد.">
        <Cell caption="روی دکمهٔ کمک">
          <Tooltip content="نمونهٔ راهنمای شناور؛ Esc می‌بندد.">
            <button type="button" className={styles.helpButton} aria-label="راهنمای نمونه">
              <IconHelp />
            </button>
          </Tooltip>
        </Cell>
      </Section>

      {/* ——— اعداد ——— */}
      <Section id="sec-numbers" title="اعداد: فارسی و لاتین" note="متن فارسی → Num (۱۲۳)؛ فرمول و ورودی → Math (123)." wide>
        <Cell caption="متن فارسی با ارقام فارسی" wide>
          <p>
            امروز <Num>123</Num> دانش‌آموز در <Num>4</Num> گروه تمرین کردند و میانگین{' '}
            <Num>87.5</Num> شد.
          </p>
        </Cell>
        <Cell caption="فرمول با ارقام لاتین و جهت ltr" wide>
          <p className={styles.formulaRow}>
            <Math>{"x² + 3x = 10"}</Math>
            {' · '}
            <Math>{"√2 ≈ 1.414"}</Math>
            {' · '}
            <Math>{"π ≈ 3.1416"}</Math>
          </p>
        </Cell>
        <Cell caption="ورودی با ارقام لاتین" wide>
          <p>
            در فیلد «ورودی فرمول» بالا مقدار <Math>3.14</Math> با جهت ltr نوشته می‌شود.
          </p>
        </Cell>
      </Section>

      {/* ——— اسکلت‌های داده ——— */}
      <Section id="sec-data" title="اسکلت‌های داده" note="بدون اتصال به داده؛ مقدارها نمونه‌اند." wide>
        <Cell caption="نوار تسلط (MasteryBar)" wide>
          <div className={styles.masteryGrid}>
            <MasteryBar label="مجموعه‌ها" value={72} />
            <MasteryBar label="عددهای حقیقی" value={35} tone="brand" />
          </div>
        </Cell>
        <Cell caption="کارت شاخص (StatCard)" wide>
          <div className={styles.statGrid}>
            <StatCard label="تمرین‌های انجام‌شده" value={8} hint="در هفتهٔ جاری" icon={<IconFlag />} />
            <StatCard label="دقت پاسخ‌ها" value="۹۲٪" hint="نمونهٔ بدون داده" icon={<IconFlag />} />
          </div>
        </Cell>
        <Cell caption="اسکلت کارت سؤال (QuestionCard) — فقط جای‌نگه‌دارنده" wide>
          <div className={styles.questionWrap}>
            <QuestionCard />
          </div>
        </Cell>
      </Section>
    </div>
  );
}

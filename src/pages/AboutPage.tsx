import { Badge } from '../components/Badge';
import { Breadcrumb } from '../components/Breadcrumb';
import { Num } from '../components/Num';
import styles from './Article.module.css';

export default function AboutPage() {
  return (
    <article className={styles.page}>
      <Breadcrumb items={[{ label: 'خانه', href: '/' }, { label: 'دربارهٔ پروژه' }]} />
      <h1 className={styles.title}>دربارهٔ پروژه</h1>
      <div className={styles.body}>
        <p>
          «ریاضی‌یار نهم» سامانه‌ای آموزشی برای ریاضی پایهٔ نهم است که برای مسابقهٔ نوجوان
          خوارزمی ساخته می‌شود. هدف این است که دانش‌آموز از «نمی‌دانم کجا را نمی‌فهمم» به
          «می‌دانم چه قدمی بردارم» برسد.
        </p>
        <p>
          حلقهٔ اصلی یادگیری: آزمون تشخیصی، شناسایی نوع خطا، درس مرتبط، تمرین هدفمند، آزمون
          دوباره، ثبت پیشرفت و قدم بعدی.
        </p>
        <ul className={styles.list}>
          <li>
            <Badge tone="info">فاز ۱</Badge>
            <span>
              فصل <Num>1</Num> (مجموعه‌ها) و فصل <Num>2</Num> (عددهای حقیقی)
            </span>
          </li>
          <li>
            <Badge tone="ok">تأیید محتوا</Badge>
            <span>محتوای درسی با همکاری دبیر ریاضی تأیید می‌شود</span>
          </li>
          <li>
            <Badge tone="neutral">بدون هوش مصنوعی</Badge>
            <span>در فاز <Num>1</Num> هیچ سرویس هوش مصنوعی وجود ندارد</span>
          </li>
        </ul>
        <p className={styles.muted}>
          بدون حساب کاربری، بدون سرور و بدون ردیابی؛ همهٔ داده‌ها روی همان دستگاه می‌مانند.
        </p>
      </div>
    </article>
  );
}

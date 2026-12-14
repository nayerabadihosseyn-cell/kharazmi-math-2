import { Breadcrumb } from '../components/Breadcrumb';
import styles from './Article.module.css';

export default function PrivacyPage() {
  return (
    <article className={styles.page}>
      <Breadcrumb items={[{ label: 'خانه', href: '/' }, { label: 'حریم خصوصی' }]} />
      <h1 className={styles.title}>حریم خصوصی</h1>
      <div className={styles.body}>
        <p>
          این سامانه در فاز فعلی هیچ اطلاعاتی را به سرور نمی‌فرستد؛ چون سروری در کار نیست.
        </p>
        <ul className={styles.bullets}>
          <li>بدون حساب کاربری، بدون ورود و بدون پروفایل.</li>
          <li>بدون کوکی تبلیغاتی و بدون ابزار ردیابی.</li>
          <li>
            فقط تنظیمات محلی مانند پوستهٔ روشن یا تیره روی همان دستگاه ذخیره می‌شود.
          </li>
          <li>فونت و همهٔ دارایی‌ها داخل خود برنامه‌اند؛ هیچ درخواستی به بیرون نمی‌رود.</li>
          <li>در فازهای بعد، پیشرفت یادگیری فقط روی دستگاه شما نگهداری می‌شود.</li>
        </ul>
        <p className={styles.muted}>
          اگر در آینده قابلیتی اضافه شد که داده‌ای را از دستگاه خارج می‌کند، پیش از فعال‌سازی
          همین صفحه به‌روز می‌شود.
        </p>
      </div>
    </article>
  );
}

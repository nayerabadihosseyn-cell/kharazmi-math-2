import { IconExternal } from '../components/icons';
import styles from './Footer.module.css';

const GITHUB_URL = 'https://github.com/nayerabadihosseyn-cell/kharazmi-math-2';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <span className={styles.name}>ریاضی‌یار نهم</span>
          <nav aria-label="پیوندهای پاورقی">
            <ul className={styles.links}>
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer noopener" className={styles.link}>
                  مخزن گیت‌هاب
                  <IconExternal size="sm" />
                  <span className="sr-only">(در پنجرهٔ جدید باز می‌شود)</span>
                </a>
              </li>
              <li>
                <a href="#/about" className={styles.link}>
                  دربارهٔ پروژه
                </a>
              </li>
              <li>
                <a href="#/privacy" className={styles.link}>
                  حریم خصوصی
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <p className={styles.privacyLine}>
          بدون حساب کاربری و بدون سرور؛ پیشرفت شما فقط روی همین دستگاه می‌ماند.
        </p>
      </div>
    </footer>
  );
}

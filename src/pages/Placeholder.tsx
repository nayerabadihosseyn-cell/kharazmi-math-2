import { Badge } from '../components/Badge';
import { Breadcrumb } from '../components/Breadcrumb';
import { Button } from '../components/Button';
import { IconClock, IconFlag } from '../components/icons';
import { navigate } from '../lib/router';
import styles from './Placeholder.module.css';

export interface PlaceholderProps {
  title: string;
  phase: 1 | 'later';
}

/**
 * صفحهٔ صادق برای مقصد ساخته‌نشده: برچسب وضعیت + شمارهٔ فاز + بدون پیوند شکسته.
 */
export function Placeholder({ title, phase }: PlaceholderProps) {
  const phaseText =
    phase === 1 ? 'این بخش در فاز ۱ ساخته می‌شود.' : 'این بخش در فازهای بعد ساخته می‌شود.';

  return (
    <div className={styles.page}>
      <Breadcrumb items={[{ label: 'خانه', href: '/' }, { label: title }]} />
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          {phase === 1 ? <IconFlag size="xl" /> : <IconClock size="xl" />}
        </span>
        <h1 className={styles.title}>{title}</h1>
        <Badge tone="warn">برنامه‌ریزی‌شده</Badge>
        <p className={styles.lead}>{phaseText}</p>
        <p className={styles.note}>
          {phase === 1
            ? 'محتوای این بخش پس از تأیید دبیر ریاضی همکار اضافه می‌شود.'
            : 'این بخش خارج از محدودهٔ فاز ۱ است و در آینده ساخته می‌شود.'}
        </p>
        <div className={styles.actions}>
          <Button variant="outline" onClick={() => navigate('/')}>
            بازگشت به خانه
          </Button>
          <Button variant="ghost" onClick={() => navigate('/design')}>
            مشاهدهٔ صفحهٔ طراحی
          </Button>
        </div>
      </div>
    </div>
  );
}

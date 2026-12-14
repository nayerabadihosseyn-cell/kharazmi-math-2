import { Num } from './Num';
import { Progress, type ProgressTone } from './Progress';
import styles from './MasteryBar.module.css';

export interface MasteryBarProps {
  /** نام مهارت یا موضوع */
  label: string;
  /** درصد تسلط ۰ تا ۱۰۰ */
  value: number;
  tone?: ProgressTone;
  className?: string;
}

/** نوار تسلط — بدون اتصال به داده؛ مقدار نمونه از بیرون داده می‌شود */
export function MasteryBar({ label, value, tone = 'accent', className }: MasteryBarProps) {
  const classes = [styles.root, className ?? ''].filter(Boolean).join(' ');
  const rounded = Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div className={classes}>
      <div className={styles.head}>
        <span className={styles.label}>{label}</span>
        <span className={styles.value}>
          <Num>{rounded}</Num>٪
        </span>
      </div>
      <Progress
        value={rounded}
        tone={tone}
        ariaLabel={`تسلط ${label}`}
        className={styles.progress}
      />
    </div>
  );
}

import { useId, useState } from 'react';
import { Badge } from './Badge';
import { Card } from './Card';
import { Num } from './Num';
import styles from './QuestionCard.module.css';

export interface QuestionCardProps {
  className?: string;
}

const SAMPLE_OPTIONS = ['گزینهٔ نخست', 'گزینهٔ دوم', 'گزینهٔ سوم', 'گزینهٔ چهارم'];

/**
 * اسکلت کارت سؤال — بدون اتصال به داده و بدون محتوای درسی؛
 * متن‌ها صرفاً جای‌نگه‌دارنده‌اند و در فاز ۱ با محتوای تأییدشده پر می‌شوند.
 */
export function QuestionCard({ className }: QuestionCardProps) {
  const [choice, setChoice] = useState<number | null>(null);
  const name = useId();
  const classes = [styles.card, className ?? ''].filter(Boolean).join(' ');

  return (
    <Card className={classes}>
      <div className={styles.top}>
        <Badge tone="neutral">اسکلت بدون داده</Badge>
        <span className={styles.counter}>
          سؤال <Num>1</Num> از <Num>10</Num>
        </span>
      </div>
      <fieldset className={styles.fieldset}>
        <legend className={styles.question}>متن نمونهٔ سؤال اینجا قرار می‌گیرد.</legend>
        <div className={styles.options}>
          {SAMPLE_OPTIONS.map((option, index) => (
            <label key={option} className={styles.option}>
              <input
                type="radio"
                name={name}
                className={styles.native}
                checked={choice === index}
                onChange={() => setChoice(index)}
              />
              <span className={styles.dot} aria-hidden="true" />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className={styles.note}>این کارت فقط اسکلت است؛ محتوای واقعی سؤال در فاز ۱ اضافه می‌شود.</p>
    </Card>
  );
}

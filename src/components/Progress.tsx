import { Num } from './Num';
import styles from './Progress.module.css';

export type ProgressVariant = 'linear' | 'ring';
export type ProgressTone = 'brand' | 'accent';

export interface ProgressProps {
  /** مقدار ۰ تا ۱۰۰ */
  value: number;
  variant?: ProgressVariant;
  tone?: ProgressTone;
  /** برچسب دیداری بالای نوار خطی */
  label?: string;
  /** نمایش درصد با ارقام فارسی */
  showValue?: boolean;
  /** نام دسترس‌پذیر؛ اگر نباشد از label استفاده می‌شود */
  ariaLabel?: string;
  className?: string;
}

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function Progress({
  value,
  variant = 'linear',
  tone = 'accent',
  label,
  showValue = false,
  ariaLabel,
  className,
}: ProgressProps) {
  const safeValue = clamp(value);
  const rounded = Math.round(safeValue);
  const accessibleName = ariaLabel ?? label ?? 'پیشرفت';

  if (variant === 'ring') {
    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - safeValue / 100);
    const ringClass = [styles.ring, className ?? ''].filter(Boolean).join(' ');

    return (
      <div className={ringClass}>
        <svg
          className={styles.ringSvg}
          viewBox="0 0 48 48"
          role="progressbar"
          aria-valuenow={rounded}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={accessibleName}
        >
          <circle className={styles.ringTrack} cx="24" cy="24" r={radius} />
          <circle
            className={tone === 'accent' ? styles.ringFillAccent : styles.ringFillBrand}
            cx="24"
            cy="24"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        {showValue && (
          <span className={styles.ringValue}>
            <Num>{rounded}</Num>٪
          </span>
        )}
      </div>
    );
  }

  const linearClass = [styles.linear, className ?? ''].filter(Boolean).join(' ');

  return (
    <div className={linearClass}>
      {(label || showValue) && (
        <div className={styles.head}>
          {label && <span className={styles.label}>{label}</span>}
          {showValue && (
            <span className={styles.value}>
              <Num>{rounded}</Num>٪
            </span>
          )}
        </div>
      )}
      <div
        className={styles.track}
        role="progressbar"
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={accessibleName}
      >
        <div
          className={tone === 'accent' ? styles.fillAccent : styles.fillBrand}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}

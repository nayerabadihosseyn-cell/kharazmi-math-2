import styles from './Skeleton.module.css';

export type SkeletonVariant = 'text' | 'block' | 'circle';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  /** تعداد خطوط حالت متنی */
  lines?: number;
  className?: string;
}

/** اسکلت بارگذاری — تزئینی است؛ حالت بارگذاری لیست با aria-busy اعلام می‌شود */
export function Skeleton({ variant = 'text', lines = 3, className }: SkeletonProps) {
  const classes = [styles.skeleton, styles[variant], className ?? ''].filter(Boolean).join(' ');

  if (variant === 'text') {
    return (
      <span className={classes} aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className={`${styles.line} ${styles.shine} ${index === lines - 1 && lines > 1 ? styles.short : ''}`}
          />
        ))}
      </span>
    );
  }

  return <span className={`${classes} ${styles.shine}`} aria-hidden="true" />;
}

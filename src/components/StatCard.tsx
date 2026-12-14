import type { ReactNode } from 'react';
import { Card } from './Card';
import { Num } from './Num';
import styles from './StatCard.module.css';

export interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

/** کارت شاخص — بدون اتصال به داده؛ مقدار نمونه از بیرون داده می‌شود */
export function StatCard({ label, value, hint, icon, className }: StatCardProps) {
  const classes = [styles.stat, className ?? ''].filter(Boolean).join(' ');
  const valueNode = typeof value === 'number' ? <Num>{value}</Num> : value;

  return (
    <Card className={classes}>
      <div className={styles.row}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <div className={styles.body}>
          <p className={styles.label}>{label}</p>
          <p className={styles.value}>{valueNode}</p>
          {hint && <p className={styles.hint}>{hint}</p>}
        </div>
      </div>
    </Card>
  );
}

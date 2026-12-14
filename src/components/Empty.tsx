import type { ReactNode } from 'react';
import { IconInbox } from './icons';
import styles from './Empty.module.css';

export interface EmptyProps {
  title: string;
  description?: string;
  /** اقدام کاربردی؛ دکمهٔ بی‌عملکرد مجاز نیست */
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function Empty({ title, description, action, icon, className }: EmptyProps) {
  const classes = [styles.empty, className ?? ''].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <IconInbox size="xl" />}
      </span>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

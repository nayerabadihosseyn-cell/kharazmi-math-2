import type { ReactNode } from 'react';
import { IconAlertTriangle, IconCheckCircle, IconDot, IconInfoCircle, IconXCircle } from './icons';
import type { IconProps } from './icons';
import styles from './Badge.module.css';

export type BadgeTone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  /** آیکون پیش‌فرض هر وضعیت؛ وضعیت هرگز فقط با رنگ بیان نمی‌شود */
  icon?: ReactNode;
  className?: string;
}

const TONE_ICONS: Record<BadgeTone, (props: IconProps) => ReactNode> = {
  ok: IconCheckCircle,
  warn: IconAlertTriangle,
  danger: IconXCircle,
  info: IconInfoCircle,
  neutral: IconDot,
};

const TONE_LABELS: Record<BadgeTone, string> = {
  ok: 'موفق',
  warn: 'هشدار',
  danger: 'خطر',
  info: 'اطلاع',
  neutral: 'خنثی',
};

export function Badge({ tone = 'neutral', children, icon, className }: BadgeProps) {
  const DefaultIcon = TONE_ICONS[tone];
  const classes = [styles.badge, styles[tone], className ?? ''].filter(Boolean).join(' ');

  return (
    <span className={classes}>
      <span className={styles.icon} aria-hidden="true">
        {icon ?? <DefaultIcon size="sm" />}
      </span>
      <span>
        <span className="sr-only">{TONE_LABELS[tone]}: </span>
        {children}
      </span>
    </span>
  );
}

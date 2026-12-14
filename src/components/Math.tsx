import styles from './Math.module.css';

export interface MathProps {
  children: string | number;
  className?: string;
}

/**
 * فرمول و ورودی → ارقام لاتین (123)، جهت ltr با جداسازی بایدی.
 * برای اعداد داخل متن فارسی از <Num> استفاده کنید.
 */
export function Math({ children, className }: MathProps) {
  const cls = className ? `${styles.math} ${className}` : styles.math;
  return <span className={cls}>{children}</span>;
}

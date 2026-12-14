import { toPersianDigits } from '../lib/digits';

export interface NumProps {
  children: number | string;
  className?: string;
}

/**
 * عدد داخل متن فارسی → ارقام فارسی (۱۲۳).
 * برای فرمول و ورودی از <Math> استفاده کنید.
 */
export function Num({ children, className }: NumProps) {
  return <span className={className}>{toPersianDigits(children)}</span>;
}

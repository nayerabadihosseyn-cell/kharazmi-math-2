import { cloneElement, useId, useState, type KeyboardEvent, type ReactElement } from 'react';
import styles from './Tooltip.module.css';

export interface TooltipProps {
  content: string;
  /** فرزند باید عنصر تعاملی باشد؛ aria-describedby خودکار اضافه می‌شود */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  className?: string;
}

/** راهنمای شناور: با hover و فوکوس صفحه‌کلید باز می‌شود، با Esc و خروج فوکوس می‌بندد */
export function Tooltip({ content, children, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const wrapClass = [styles.wrap, className ?? ''].filter(Boolean).join(' ');

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>): void => {
    if (event.key === 'Escape') setOpen(false);
  };

  return (
    <span
      className={wrapClass}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={onKeyDown}
    >
      {open && (
        <span role="tooltip" id={tooltipId} className={styles.tip}>
          {content}
        </span>
      )}
      {cloneElement(children, { 'aria-describedby': open ? tooltipId : undefined })}
    </span>
  );
}

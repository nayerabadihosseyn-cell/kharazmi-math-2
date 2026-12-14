import type { MouseEventHandler, ReactNode } from 'react';
import styles from './Card.module.css';

export interface CardProps {
  children: ReactNode;
  /** کارت قابل‌کلیک: کل کارت دکمه می‌شود (صفحه‌کلید کار می‌کند) */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** حالت انتخاب‌شده — با aria-pressed به صفحه‌خوان اعلام می‌شود */
  selected?: boolean;
  className?: string;
}

export function Card({ children, onClick, selected = false, className }: CardProps) {
  const base = styles.card;
  const classes = [base, onClick ? styles.clickable : '', selected ? styles.selected : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  if (onClick) {
    return (
      <button type="button" className={classes} aria-pressed={selected} onClick={onClick}>
        {children}
      </button>
    );
  }

  return (
    <div className={classes} data-selected={selected || undefined}>
      {children}
    </div>
  );
}

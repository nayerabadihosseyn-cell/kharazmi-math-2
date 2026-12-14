import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { IconCheck, IconXCircle } from './icons';
import styles from './Choice.module.css';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange'> {
  label: ReactNode;
  hint?: string;
  error?: string;
  /** با مقدار جدید فراخوانی می‌شود (نه رویداد خام) */
  onChange?: (checked: boolean) => void;
}

export function Checkbox({
  label,
  hint,
  error,
  id,
  className,
  onChange,
  ...rest
}: CheckboxProps) {
  const autoId = useId();
  const boxId = id ?? autoId;
  const hintId = `${boxId}-hint`;
  const errorId = `${boxId}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;
  const rowClass = [styles.row, className ?? ''].filter(Boolean).join(' ');

  return (
    <div className={rowClass} data-error={error ? 'true' : undefined}>
      <label className={styles.label} htmlFor={boxId}>
        <span className={styles.boxWrap}>
          <input
            type="checkbox"
            id={boxId}
            className={styles.native}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange?.(event.target.checked)}
            {...rest}
          />
          <span className={`${styles.box} ${styles.checkboxBox}`} aria-hidden="true">
            <IconCheck size="sm" />
          </span>
        </span>
        <span className={styles.text}>{label}</span>
      </label>
      {hint && !error && (
        <p className={styles.hint} id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} id={errorId}>
          <IconXCircle size="sm" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

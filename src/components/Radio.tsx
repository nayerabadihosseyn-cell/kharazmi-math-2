import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { IconXCircle } from './icons';
import styles from './Choice.module.css';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode;
  hint?: string;
  error?: string;
}

export function Radio({ label, hint, error, id, className, ...rest }: RadioProps) {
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
            type="radio"
            id={boxId}
            className={styles.native}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            {...rest}
          />
          <span className={`${styles.box} ${styles.radioBox}`} aria-hidden="true">
            <span className={styles.radioDot} />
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

export interface RadioGroupProps {
  legend: string;
  children: ReactNode;
  className?: string;
}

/** دستهٔ رادیو با fieldset/legend برای دسترس‌پذیری */
export function RadioGroup({ legend, children, className }: RadioGroupProps) {
  const groupClass = [styles.group, className ?? ''].filter(Boolean).join(' ');
  return (
    <fieldset className={groupClass}>
      <legend className={styles.groupLegend}>{legend}</legend>
      {children}
    </fieldset>
  );
}

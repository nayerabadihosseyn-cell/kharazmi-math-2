import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import { IconXCircle } from './icons';
import styles from './Field.module.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, required, id, className, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;
  const controlClass = [styles.control, error ? styles.invalid : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
        {required && (
          <>
            <span className={styles.required} aria-hidden="true">
              *
            </span>
            <span className="sr-only">(الزامی)</span>
          </>
        )}
      </label>
      <input
        id={inputId}
        className={controlClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        required={required}
        {...rest}
      />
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

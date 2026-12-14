import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

type Common = {
  label: ReactNode
  hint?: ReactNode
  error?: string | null
  required?: boolean
}

function FieldShell({ id, label, hint, error, required, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {required && (
          <span className="field__req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="field__msg field__msg--error" id={`${id}-msg`} role="alert">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      ) : hint ? (
        <p className="field__msg" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function TextInput({
  label,
  hint,
  error,
  required,
  id,
  ltr,
  ...rest
}: Common & { ltr?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
      <input
        {...rest}
        id={fid}
        className={`input${ltr ? ' input--ltr' : ''}${error ? ' input--invalid' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        required={required}
      />
    </FieldShell>
  )
}

export function TextArea({
  label,
  hint,
  error,
  required,
  id,
  ltr,
  ...rest
}: Common & { ltr?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
      <textarea
        {...rest}
        id={fid}
        className={`input input--area${ltr ? ' input--ltr' : ''}${error ? ' input--invalid' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        required={required}
      />
    </FieldShell>
  )
}

export function Select({
  label,
  hint,
  error,
  required,
  id,
  children,
  ...rest
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} required={required}>
      <div className="select-wrap">
        <select
          {...rest}
          id={fid}
          className={`input input--select${error ? ' input--invalid' : ''}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${fid}-msg` : undefined}
          required={required}
        >
          {children}
        </select>
        <span className="select-wrap__caret" aria-hidden="true">
          ▾
        </span>
      </div>
    </FieldShell>
  )
}

export function Checkbox({
  label,
  hint,
  error,
  id,
  ...rest
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <div className={`check${error ? ' check--error' : ''}`}>
      <input {...rest} type="checkbox" id={fid} className="check__input" aria-invalid={error ? true : undefined} />
      <div>
        <label className="check__label" htmlFor={fid}>
          {label}
        </label>
        {hint && <p className="field__msg">{hint}</p>}
        {error && (
          <p className="field__msg field__msg--error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

export function Radio({
  label,
  hint,
  error,
  id,
  ...rest
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <div className={`check${error ? ' check--error' : ''}`}>
      <input
        {...rest}
        type="radio"
        id={fid}
        className="check__input check__input--radio"
        aria-invalid={error ? true : undefined}
      />
      <div>
        <label className="check__label" htmlFor={fid}>
          {label}
        </label>
        {hint && <p className="field__msg">{hint}</p>}
        {error && (
          <p className="field__msg field__msg--error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

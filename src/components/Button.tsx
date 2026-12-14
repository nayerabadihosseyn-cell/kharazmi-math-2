import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

type BaseProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  loading?: boolean
  iconOnly?: boolean
  leading?: ReactNode
  trailing?: ReactNode
  children?: ReactNode
}

const cls = ({ variant = 'primary', size = 'md', block, loading, iconOnly }: BaseProps) =>
  [
    'btn',
    `btn--${variant}`,
    `btn--${size}`,
    block ? 'btn--block' : '',
    loading ? 'btn--loading' : '',
    iconOnly ? 'btn--icon' : '',
  ]
    .filter(Boolean)
    .join(' ')

export function Button({
  variant,
  size,
  block,
  loading = false,
  iconOnly,
  leading,
  trailing,
  children,
  disabled,
  ...rest
}: BaseProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  const isDisabled = disabled || loading
  return (
    <button
      type="button"
      {...rest}
      className={cls({ variant, size, block, loading, iconOnly })}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      {!loading && leading && (
        <span className="btn__icon" aria-hidden="true">
          {leading}
        </span>
      )}
      {children && <span className="btn__label">{children}</span>}
      {!loading && trailing && (
        <span className="btn__icon" aria-hidden="true">
          {trailing}
        </span>
      )}
    </button>
  )
}

export function ButtonLink({
  to,
  external,
  variant,
  size,
  block,
  leading,
  trailing,
  children,
  ...rest
}: BaseProps & { to: string; external?: boolean } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const className = cls({ variant, size, block })
  const inner = (
    <>
      {leading && (
        <span className="btn__icon" aria-hidden="true">
          {leading}
        </span>
      )}
      {children && <span className="btn__label">{children}</span>}
      {trailing && (
        <span className="btn__icon" aria-hidden="true">
          {trailing}
        </span>
      )}
    </>
  )
  if (external) {
    return (
      <a {...rest} className={className} href={to} target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    )
  }
  return (
    <Link {...rest} className={className} to={to}>
      {inner}
    </Link>
  )
}

import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { toFaDigits } from './Num'

/* ───────────────────────────── کارت ───────────────────────────── */
export function Card({
  title,
  subtitle,
  actions,
  children,
  to,
  selected,
  className = '',
}: {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  to?: string
  selected?: boolean
  className?: string
}) {
  const body = (
    <>
      {(title || actions) && (
        <div className="card__head">
          <div className="card__titles">
            {title && <h3 className="card__title">{title}</h3>}
            {subtitle && <p className="card__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="card__actions">{actions}</div>}
        </div>
      )}
      {children && <div className="card__body">{children}</div>}
    </>
  )
  const klass = `card${to ? ' card--link' : ''}${selected ? ' card--selected' : ''} ${className}`.trim()
  if (to) {
    return (
      <Link to={to} className={klass} data-tilt="">
        {body}
      </Link>
    )
  }
  return (
    <div className={klass} data-tilt="">
      {body}
    </div>
  )
}

/* ──────────────────────────── نشان وضعیت ────────────────────── */
export type BadgeTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' | 'info'

export function Badge({
  tone = 'neutral',
  children,
  icon,
}: {
  tone?: BadgeTone
  children: ReactNode
  icon?: ReactNode
}) {
  return (
    <span className={`badge badge--${tone}`}>
      {icon && (
        <span className="badge__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}

/* ─────────────────────────── پیشرفت ──────────────────────────── */
export function ProgressBar({
  value,
  label,
  showValue = true,
  tone = 'brand',
}: {
  value: number
  label?: ReactNode
  showValue?: boolean
  tone?: 'brand' | 'ok' | 'warn' | 'danger'
}) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  return (
    <div className="progress-wrap">
      {(label || showValue) && (
        <div className="progress-head">
          {label && <span className="text-sm text-muted">{label}</span>}
          {showValue && <span className="progress-value">{toFaDigits(Math.round(v))}٪</span>}
        </div>
      )}
      <div
        className={`progress progress--${tone}`}
        role="progressbar"
        aria-valuenow={Math.round(v)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={typeof label === 'string' ? label : 'پیشرفت'}
      >
        <span className="progress__fill" style={{ width: `${v}%` }} />
      </div>
    </div>
  )
}

export function ProgressRing({ value, size = 108, label }: { value: number; size?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value))
  const stroke = 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div
      className="ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ?? 'پیشرفت'}: ${toFaDigits(Math.round(v))} درصد`}
    >
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--brand-600)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring__text">{toFaDigits(Math.round(v))}٪</span>
    </div>
  )
}

/* ──────────────────────────── تب‌ها ──────────────────────────── */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  panelId,
}: {
  tabs: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  panelId?: string
}) {
  /**
   * الگوی دسترس‌پذیری «تب‌ها»: فقط تب فعال در ترتیب Tab است و کلید جهت
   * هم تب را عوض می‌کند و هم فوکوس را به همان تب تازه می‌برد. بدون این،
   * کاربر کیبورد بعد از عوض‌شدن تب هنوز روی تب قبلی گیر می‌کند.
   */
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const moveTo = (i: number) => {
    onChange(tabs[i].id)
    refs.current[i]?.focus()
  }
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[i] = el
          }}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          aria-controls={panelId ? `${panelId}-${t.id}` : undefined}
          id={panelId ? `${panelId}-tab-${t.id}` : undefined}
          tabIndex={value === t.id ? 0 : -1}
          className={`tab${value === t.id ? ' tab--active' : ''}`}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            // جهت‌ها برای چیدمان راست‌به‌چپ نوشته شده‌اند: چپ یعنی تب بعدی.
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              moveTo((i + 1) % tabs.length)
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              moveTo((i - 1 + tabs.length) % tabs.length)
            } else if (e.key === 'Home') {
              e.preventDefault()
              moveTo(0)
            } else if (e.key === 'End') {
              e.preventDefault()
              moveTo(tabs.length - 1)
            }
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

/* ─────────────────────────── حالت خالی ───────────────────────── */
export function Empty({
  icon = '📭',
  title,
  children,
  action,
}: {
  icon?: string
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty__icon" aria-hidden="true">
        {icon}
      </span>
      <p className="empty__title">{title}</p>
      {children && <p className="empty__body">{children}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  )
}

/* ─────────────────────────── اسکلتون ─────────────────────────── */
export function Skeleton({
  variant = 'text',
  width,
}: {
  variant?: 'text' | 'title' | 'card' | 'circle'
  width?: string
}) {
  return <span className={`skeleton skeleton--${variant}`} style={width ? { width } : undefined} aria-hidden="true" />
}

export function SkeletonCard() {
  return (
    <div className="card" aria-busy="true" aria-label="در حال بارگذاری">
      <Skeleton variant="title" width="45%" />
      <div className="stack-sm" style={{ marginTop: 'var(--sp-3)' }}>
        <Skeleton />
        <Skeleton width="85%" />
        <Skeleton width="60%" />
      </div>
    </div>
  )
}

/* ─────────────────────────── آمار ────────────────────────────── */
export function StatCard({
  value,
  label,
  hint,
  icon,
  tone = 'brand',
}: {
  value: ReactNode
  label: string
  hint?: string
  icon?: string
  tone?: 'brand' | 'ok' | 'warn' | 'danger'
}) {
  return (
    <div className={`stat stat--${tone}`} data-tilt="">
      {icon && (
        <span className="stat__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="stat__text">
        <span className="stat__value">{value}</span>
        <span className="stat__label">{label}</span>
        {hint && <span className="stat__hint">{hint}</span>}
      </div>
    </div>
  )
}

/* ───────────────────────── مسیر راهنما ───────────────────────── */
export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="breadcrumb" aria-label="مسیر">
      <ol className="breadcrumb__list">
        {items.map((it, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${it.label}-${i}`} className="breadcrumb__item">
              {it.to && !last ? (
                <Link to={it.to}>{it.label}</Link>
              ) : (
                <span aria-current={last ? 'page' : undefined}>{it.label}</span>
              )}
              {!last && (
                <span className="breadcrumb__sep" aria-hidden="true">
                  /
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* ──────────────────────────── راهنما ─────────────────────────── */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="tooltip">
      {children}
      <span className="tooltip__bubble" role="tooltip">
        {text}
      </span>
    </span>
  )
}

/* ───────────────────────── نوار تسلط ─────────────────────────── */
export function MasteryBar({ value, topic }: { value: number; topic: string }) {
  const tone = value >= 80 ? 'ok' : value >= 50 ? 'warn' : 'danger'
  return (
    <div className="mastery">
      <div className="mastery__head">
        <span className="mastery__topic">{topic}</span>
        <span className="mastery__value">{toFaDigits(Math.round(value))}٪</span>
      </div>
      <ProgressBar value={value} tone={tone} showValue={false} />
    </div>
  )
}

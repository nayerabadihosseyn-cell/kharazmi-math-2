import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/* ------------------------------ نشان وضعیت ------------------------------ */
export type FeatureStatus = 'فعال' | 'آزمایشی' | 'نیازمند اتصال پشتیبان' | 'آمادهٔ اجرای آزمایشی' | 'در انتظار تعریف'

const statusMeta: Record<FeatureStatus, { cls: string; icon: string; note: string }> = {
  'فعال': { cls: 'badge-ok', icon: '✓', note: 'کار می‌کند و آزمایش شده است.' },
  'آزمایشی': { cls: 'badge-warn', icon: '◐', note: 'کار می‌کند اما محدود است یا دادهٔ نمونه دارد.' },
  'نیازمند اتصال پشتیبان': { cls: 'badge-danger', icon: '⚑', note: 'برای استفادهٔ واقعی باید Supabase تنظیم شود.' },
  'آمادهٔ اجرای آزمایشی': { cls: 'badge-warn', icon: '◇', note: 'ساختار آماده است، اما هنوز کاربر یا همکار واقعی وجود ندارد.' },
  'در انتظار تعریف': { cls: '', icon: '…', note: 'این مورد در فهرست شما تعریف نشده بود.' },
}

export function Status({ value, title }: { value: FeatureStatus; title?: string }) {
  const m = statusMeta[value]
  return (
    <span className={`badge ${m.cls}`} title={title ?? m.note}>
      <span aria-hidden="true">{m.icon}</span> {value}
    </span>
  )
}

/* --------------------------------- کارت‌ها -------------------------------- */
export function Card({
  children,
  title,
  subtitle,
  actions,
  className = '',
  to,
}: {
  children?: ReactNode
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
  to?: string
}) {
  const inner = (
    <>
      {(title || actions) && (
        <div className="row-between" style={{ marginBottom: children ? 12 : 0 }}>
          <div style={{ minWidth: 0 }}>
            {title && <p className="card-title">{title}</p>}
            {subtitle && <p className="muted small" style={{ margin: 0 }}>{subtitle}</p>}
          </div>
          {actions && <div className="row">{actions}</div>}
        </div>
      )}
      {children}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={`card card-hover ${className}`} style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
        {inner}
      </Link>
    )
  }
  return <div className={`card ${className}`}>{inner}</div>
}

/* -------------------------------- بخش عنوان ------------------------------- */
export function PageHead({ title, desc, actions, badge }: { title: string; desc?: ReactNode; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <div className="row" style={{ marginBottom: 4 }}>
          <h1 style={{ margin: 0 }}>{title}</h1>
          {badge}
        </div>
        {desc && <p className="muted" style={{ margin: 0, maxWidth: '70ch' }}>{desc}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  )
}

/* ---------------------------------- خالی --------------------------------- */
export function Empty({ icon = '📭', title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <strong style={{ display: 'block', color: 'var(--text)', marginBottom: 4 }}>{title}</strong>
      {children && <p style={{ margin: '0 auto 12px', maxWidth: '46ch' }}>{children}</p>}
      {action}
    </div>
  )
}

/* --------------------------------- پیشرفت -------------------------------- */
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div>
      {label && (
        <div className="row-between small" style={{ marginBottom: 4 }}>
          <span className="muted">{label}</span>
          <strong>{Math.round(v)}٪</strong>
        </div>
      )}
      <div className="progress" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'پیشرفت'}>
        <i style={{ width: `${v}%` }} />
      </div>
    </div>
  )
}

/* ---------------------------------- بنر ---------------------------------- */
export function Banner({ kind = 'info', title, children }: { kind?: 'info' | 'ok' | 'warn'; title?: string; children: ReactNode }) {
  return (
    <div className={`banner ${kind === 'ok' ? 'banner-ok' : kind === 'warn' ? 'banner-warn' : ''}`} role={kind === 'warn' ? 'note' : undefined}>
      <span aria-hidden="true">{kind === 'ok' ? '✅' : kind === 'warn' ? '⚠️' : 'ℹ️'}</span>
      <div style={{ flex: 1 }}>
        {title && <strong>{title}</strong>}
        <div style={{ color: 'var(--text-muted)' }}>{children}</div>
      </div>
    </div>
  )
}

/* --------------------------------- تب‌ها --------------------------------- */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={`tab${value === t.id ? ' active' : ''}`} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

/* --------------------------------- مودال --------------------------------- */
export function Modal({ onClose, title, children, footer, wide }: { onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="modal-backdrop" onClick={onClose} style={{ alignItems: 'center' }}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="بستن">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

/* ------------------------------ نمایش عدد ------------------------------- */
export function Stat({ value, label, icon, tone }: { value: ReactNode; label: string; icon?: string; tone?: 'brand' | 'ok' | 'warn' }) {
  return (
    <div className={`stat stat-${tone ?? 'brand'}`}>
      {icon && <span className="stat-icon" aria-hidden="true">{icon}</span>}
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}

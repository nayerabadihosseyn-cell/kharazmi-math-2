import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

/* ──────────────────────────── مودال ──────────────────────────── */
/**
 * فوکوس تله می‌شود، Esc می‌بندد، و فوکوس پس از بستن به عنصر
 * فراخواننده برمی‌گردد.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const node = ref.current
    const focusables = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      )
    focusables()[0]?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prev?.focus()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div
        ref={ref}
        className={`modal modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal__head">
          <h2 className="modal__title" id={titleId}>
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="بستن">
            ✕
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>
  )
}

/* ──────────────────────────── اعلان ──────────────────────────── */
export type ToastTone = 'ok' | 'danger' | 'info'

export function Toast({
  tone = 'info',
  title,
  children,
  onClose,
}: {
  tone?: ToastTone
  title: string
  children?: ReactNode
  onClose: () => void
}) {
  useEffect(() => {
    const t = window.setTimeout(onClose, 6000)
    return () => window.clearTimeout(t)
  }, [onClose])

  const icon = tone === 'ok' ? '✓' : tone === 'danger' ? '!' : 'ℹ'
  return (
    <div className={`toast toast--${tone}`} role="status" aria-live="polite">
      <span className={`toast__icon toast__icon--${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div className="toast__text">
        <strong>{title}</strong>
        {children && <div>{children}</div>}
      </div>
      <button type="button" className="icon-btn icon-btn--sm" onClick={onClose} aria-label="بستن اعلان">
        ✕
      </button>
    </div>
  )
}

export function ToastStack({ children }: { children: ReactNode }) {
  return (
    <div className="toast-stack" aria-live="polite">
      {children}
    </div>
  )
}

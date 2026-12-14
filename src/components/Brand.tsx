/** نام پروژه در یک نقطه — برای تغییر آسان. */
export const PROJECT_NAME = 'ریاضی‌یار نهم'

export function Brand() {
  return (
    <span className="brand">
      <svg className="brand__mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <rect x="0" y="0" width="32" height="32" rx="9" fill="var(--brand-600)" />
        <path d="M16 7 L25.5 24.5 H6.5 Z" fill="none" stroke="var(--n-0)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="16" cy="18.5" r="3.2" fill="none" stroke="var(--accent-500)" strokeWidth="1.8" />
        <circle cx="16" cy="18.5" r="1.1" fill="var(--accent-500)" />
      </svg>
      <span className="brand__text">
        <span className="brand__name">{PROJECT_NAME}</span>
        <span className="brand__tag">ریاضی · پایهٔ نهم</span>
      </span>
    </span>
  )
}

import { useApp } from '../state'

/** نام پروژه از تنظیمات خوانده می‌شود تا تغییر آن آسان باشد. */
export const PROJECT_NAME = 'ریاضی‌یار نهم'

export function Brand() {
  const { state } = useApp()
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="30" height="30" role="img">
          <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6366f1" />
              <stop offset="1" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#bg)" />
          <path d="M9 22.5 15 9.5h2l6 13h-3l-1.2-2.8h-5.6L12 22.5z" fill="#fff" opacity="0.95" />
          <circle cx="16" cy="16" r="1.8" fill="#14b8a6" stroke="#fff" strokeWidth="1" />
        </svg>
      </span>
      <span className="brand-text">
        <strong>{PROJECT_NAME}</strong>
        <small>{state.profile.role === 'بازدیدکننده' ? 'حالت نمایشی' : state.profile.role}</small>
      </span>
    </span>
  )
}

import { useState } from 'react'
import { useApp } from '../state'
import type { Role } from '../state'
import { ROLE_LIST, roleHome, roleLabel, roleAccess } from '../lib/roles'

export function RoleSwitcher() {
  const { state, setState } = useApp()
  const [open, setOpen] = useState(false)
  const current = state.profile.role

  return (
    <div className="role-wrap">
      <button
        className="role-btn"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        title="تغییر نقش (حالت نمایشی)"
      >
        <span aria-hidden="true">{roleAccess[current].icon}</span>
        <span className="role-btn-text">{roleLabel[current]}</span>
        <span aria-hidden="true" className="caret">
          ▾
        </span>
      </button>
      {open && (
        <>
          <div className="popover-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="popover role-popover" role="menu" aria-label="انتخاب نقش">
            <p className="more-title">نقش خود را برای نمایش انتخاب کن</p>
            {ROLE_LIST.map((r: Role) => (
              <button
                key={r}
                role="menuitemradio"
                aria-checked={r === current}
                className={`role-item${r === current ? ' active' : ''}`}
                onClick={() => {
                  setState((s) => ({ ...s, profile: { ...s.profile, role: r } }))
                  setOpen(false)
                }}
              >
                <span aria-hidden="true">{roleAccess[r].icon}</span>
                <span>
                  {roleLabel[r]}
                  <small>{roleAccess[r].summary}</small>
                </span>
              </button>
            ))}
            <div className="role-foot">
              <p className="hint" style={{ margin: 0 }}>
                این تغییر فقط نمایشی است. در حالت واقعی، نقش را مدیر سامانه تعیین می‌کند.
              </p>
              <a className="btn btn-outline btn-sm btn-block" href={`#${roleHome(current)}`} onClick={() => setOpen(false)}>
                رفتن به پنل نقش
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { faDateTime } from '../lib/format'

export function NotificationBell({ unread }: { unread: number }) {
  const { state, markAllRead } = useApp()
  const [open, setOpen] = useState(false)

  return (
    <div className="bell-wrap">
      <button
        className="icon-btn"
        aria-label={`اعلان‌ها${unread ? ` — ${unread} خوانده‌نشده` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">🔔</span>
        {unread > 0 && <span className="bell-dot" aria-hidden="true" />}
      </button>
      {open && (
        <>
          <div className="popover-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="popover bell-popover" role="dialog" aria-label="اعلان‌ها">
            <div className="row-between" style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
              <strong>اعلان‌ها</strong>
              <button className="btn btn-ghost btn-sm" onClick={markAllRead} disabled={unread === 0}>
                خواندن همه
              </button>
            </div>
            <ul className="bell-list">
              {state.notifications.length === 0 && <li className="search-empty">اعلانی نداری.</li>}
              {state.notifications.slice(0, 8).map((n) => (
                <li key={n.id} className={n.read ? '' : 'unread'}>
                  <span className="badge">{n.kind}</span>
                  <strong>{n.title}</strong>
                  <p className="small muted" style={{ margin: '2px 0' }}>
                    {n.body}
                  </p>
                  <time className="small muted">{faDateTime(n.at)}</time>
                </li>
              ))}
            </ul>
            <div style={{ padding: 10, borderTop: '1px solid var(--border)' }}>
              <Link to="/calendar" className="btn btn-outline btn-sm btn-block" onClick={() => setOpen(false)}>
                تقویم و یادآورها
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../state'
import { allTopics, chapters } from '../data/curriculum'
import { toFa } from '../lib/format'
import { Brand } from './Brand'
import { GlobalSearch } from './GlobalSearch'
import { NotificationBell } from './NotificationBell'
import { RoleSwitcher } from './RoleSwitcher'

const nav = [
  { to: '/', label: 'خانه', icon: '🏠' },
  { to: '/learn', label: 'آموزش', icon: '📘' },
  { to: '/lab', label: 'آزمایشگاه', icon: '🔬' },
  { to: '/practice', label: 'تمرین', icon: '✏️' },
  { to: '/exam', label: 'آزمون', icon: '📝' },
  { to: '/progress', label: 'پیشرفت', icon: '📈' },
]

export function Layout() {
  const { state } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setMenuOpen(false)
    setMoreOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setMoreOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const unread = state.notifications.filter((n) => !n.read).length

  return (
    <>
      <a href="#main" className="skip-link">
        پرش به محتوای اصلی
      </a>
      <header className="app-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" aria-label="ریاضی‌یار نهم — خانه">
            <Brand />
          </Link>

          <nav className="desktop-nav" aria-label="ناوبری اصلی">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                {n.label}
              </NavLink>
            ))}
            <div className="more-wrap">
              <button
                className={`nav-link more-btn${moreOpen ? ' active' : ''}`}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                onClick={() => setMoreOpen((v) => !v)}
              >
                بیشتر
                <span aria-hidden="true" className="caret">
                  ▾
                </span>
              </button>
              {moreOpen && (
                <>
                  <div className="popover-backdrop" onClick={() => setMoreOpen(false)} aria-hidden="true" />
                  <div className="popover more-popover" role="menu">
                    <MoreLinks />
                  </div>
                </>
              )}
            </div>
          </nav>

          <div className="header-actions">
            <GlobalSearch />
            <NotificationBell unread={unread} />
            <RoleSwitcher />
            <button
              className="icon-btn mobile-only"
              aria-label="باز و بستن منو"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <nav aria-label="ناوبری موبایل" className="container">
              <div className="mobile-nav-grid">
                {[...nav, ...moreLinksForMobile].map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.to === '/'}
                    className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
                  >
                    <span aria-hidden="true">{n.icon}</span>
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main" ref={mainRef} className="page" tabIndex={-1}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <div>
            <strong>ریاضی‌یار نهم</strong>
            <p className="muted small" style={{ margin: '4px 0 0' }}>
              سامانهٔ آموزش و تمرین ریاضی پایهٔ نهم — نسخهٔ نمایشی، داده‌ها روی همین دستگاه ذخیره می‌شوند.
            </p>
          </div>
          <div className="row">
            <Link to="/about" className="footer-link">
              درباره و وضعیت قابلیت‌ها
            </Link>
            <Link to="/help" className="footer-link">
              راهنما
            </Link>
            <Link to="/admin" className="footer-link">
              پنل مدیریت
            </Link>
            <Link to="/settings" className="footer-link">
              تنظیمات
            </Link>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            {toFa(new Date().getFullYear())} · ساخته‌شده برای مسابقهٔ نوجوان خوارزمی
          </p>
        </div>
      </footer>
    </>
  )
}

function MoreLinks() {
  return (
    <>
      {moreLinks.map((g) => (
        <div key={g.title} className="more-group">
          <p className="more-title">{g.title}</p>
          {g.items.map((i) => (
            <Link key={i.to} to={i.to} className="more-item" role="menuitem">
              <span aria-hidden="true">{i.icon}</span>
              <span>
                {i.label}
                <small>{i.desc}</small>
              </span>
            </Link>
          ))}
        </div>
      ))}
    </>
  )
}

const moreLinks = [
  {
    title: 'یادگیری و تمرین',
    items: [
      { to: '/diagnostic', label: 'آزمون تشخیصی', icon: '🧭', desc: 'نقطهٔ شروع پیشنهادی' },
      { to: '/bank', label: 'بانک سؤال', icon: '🗂️', desc: 'فیلتر بر اساس فصل و مهارت' },
      { to: '/chat', label: 'چت‌یار ریاضی', icon: '💬', desc: 'راهنمای مرحله‌به‌مرحله' },
      { to: '/calculators', label: 'محاسبه‌گرها', icon: '🧮', desc: 'همراه با مراحل حل' },
      { to: '/games', label: 'بازی‌های آموزشی', icon: '🎮', desc: 'تمرین در قالب بازی' },
      { to: '/elite', label: 'باشگاه نخبگان', icon: '🏅', desc: 'مسئله‌های سطح سمپاد' },
    ],
  },
  {
    title: 'محتوا و مرجع',
    items: [
      { to: '/videos', label: 'ویدئوهای آموزشی', icon: '🎬', desc: 'با ذکر سازنده و منبع' },
      { to: '/didyouknow', label: 'آیا می‌دانید؟', icon: '💡', desc: 'دانستنی‌های ریاضی' },
      { to: '/history', label: 'تاریخ ریاضیات', icon: '🏛️', desc: 'خط زمانی و ریاضی‌دانان' },
      { to: '/library', label: 'کتابخانه', icon: '📚', desc: 'کتاب و کتاب صوتی مجاز' },
      { to: '/textbooks', label: 'کتاب‌های درسی', icon: '📘', desc: 'پیوند رسمی' },
      { to: '/exams-archive', label: 'مخزن آزمون‌ها', icon: '🗃️', desc: 'آزمون‌های مرجع' },
      { to: '/articles', label: 'مرکز مقاله', icon: '📝', desc: 'با بررسی علمی' },
      { to: '/monthly', label: 'ماه‌نامه', icon: '📰', desc: 'شمارهٔ ماه' },
    ],
  },
  {
    title: 'ابزار و اجتماع',
    items: [
      { to: '/pdf', label: 'پی‌دی‌اف‌خوان آموزشی', icon: '📄', desc: 'هایلایت و یادداشت' },
      { to: '/notes', label: 'دفترچهٔ نکته', icon: '🗒️', desc: 'آفلاین و جست‌وجوپذیر' },
      { to: '/study', label: 'ابزار مطالعه', icon: '⏱️', desc: 'تایمر و تمرکز' },
      { to: '/planner', label: 'برنامه‌ریز درسی', icon: '🗓️', desc: 'بر اساس هدف و تسلط' },
      { to: '/calendar', label: 'تقویم', icon: '📅', desc: 'تکلیف، آزمون، یادآور' },
      { to: '/messenger', label: 'پیام‌رسان آموزشی', icon: '✉️', desc: 'نظارت‌شده' },
      { to: '/teams', label: 'تیم‌های درسی', icon: '👥', desc: 'تا چهار نفر' },
      { to: '/compete', label: 'رقابت و لیگ', icon: '🏆', desc: 'رتبه‌بندی منصفانه' },
      { to: '/global', label: 'چالش بین‌المللی', icon: '🌍', desc: 'آمادهٔ اجرای آزمایشی' },
      { to: '/contribute', label: 'ارسال آموزش', icon: '🎓', desc: 'تأیید توسط معلم' },
      { to: '/certificates', label: 'گواهی مهارت', icon: '🎖️', desc: 'با اعتبارسنجی' },
    ],
  },
  {
    title: 'پنل‌ها',
    items: [
      { to: '/teacher', label: 'پنل معلم', icon: '👩‍🏫', desc: 'کلاس و تکلیف' },
      { to: '/school', label: 'پنل مدرسه', icon: '🏫', desc: 'اطلاعیه و پیگیری' },
      { to: '/parent', label: 'پنل والد', icon: '👨‍👩‍👧', desc: 'پیشرفت فرزند' },
      { to: '/moderator', label: 'ناظر محتوا', icon: '🛡️', desc: 'صف بررسی' },
      { to: '/admin', label: 'مدیریت', icon: '⚙️', desc: 'کاربران، محتوا، حسابرسی' },
      { to: '/wellbeing', label: 'انگیزه و سلامت روان', icon: '🌱', desc: 'محتوای حمایتی' },
      { to: '/careers', label: 'انتخاب رشته', icon: '🧭', desc: 'ریاضی‌فیزیک' },
    ],
  },
]

const moreLinksForMobile = moreLinks.flatMap((g) => g.items.map((i) => ({ to: i.to, label: i.label, icon: i.icon })))

export const chapterOptions = chapters.map((c) => ({ value: c.id, label: c.title }))
export const topicOptions = allTopics.map((t) => ({ value: t.id, label: t.title }))

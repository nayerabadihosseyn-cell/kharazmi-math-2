import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { useTheme } from './theme'
import { chapterOne } from '../data/curriculum'
import { toFaDigits } from '../components/Num'

const curriculumTopics = chapterOne.topics

const navItems = [
  { to: '/', label: 'خانه', end: true },
  { to: '/learn', label: 'آموزش' },
  { to: '/practice', label: 'تمرین' },
  { to: '/exam', label: 'آزمون' },
  { to: '/progress', label: 'پیشرفت' },
  { to: '/notes', label: 'دفترچه' },
  { to: '/calculators', label: 'محاسبه‌گر' },
]

export function Shell() {
  const [drawer, setDrawer] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()

  useEffect(() => setDrawer(false), [location.pathname])

  // با مسیریابی هش‌محور، مرورگر خودش به بالای صفحه نمی‌رود.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    const titles: Record<string, string> = {
      '/': 'خانه',
      '/design': 'سیستم طراحی',
      '/help': 'راهنما',
      '/settings': 'تنظیمات',
      '/learn': 'آموزش',
      '/practice': 'تمرین',
      '/exam': 'آزمون',
      '/progress': 'پیشرفت',
      '/notes': 'دفترچه',
      '/calculators': 'محاسبه‌گر',
      '/about': 'درباره و وضعیت',
    }
    // مسیرهای تودرتو (مثل /learn/sets-ops) عنوان را از والدشان می‌گیرند،
    // و برای صفحهٔ مبحث، عنوان خودِ مبحث از داده خوانده می‌شود.
    const path = location.pathname
    const topicId = path.startsWith('/learn/') ? path.slice('/learn/'.length) : null
    const topic = topicId ? curriculumTopics.find((t) => t.id === topicId) : undefined
    const parent = path.slice(0, path.lastIndexOf('/')) || '/'
    const name = topic ? `مبحث ${toFaDigits(topic.number)}: ${topic.title}` : (titles[path] ?? titles[parent])
    document.title = name ? `${name} — ریاضی‌یار نهم` : 'صفحه پیدا نشد — ریاضی‌یار نهم'
  }, [location.pathname])

  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [drawer])

  return (
    <>
      {/* با HashRouter مقدار href="#main" مسیر را عوض می‌کند؛ به‌جای آن فوکوس دستی می‌دهیم. */}
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          const main = document.getElementById('main')
          main?.focus()
          main?.scrollIntoView({ block: 'start' })
        }}
      >
        پرش به محتوای اصلی
      </a>

      <header className="header">
        <div className="header__inner container">
          <NavLink to="/" className="header__brand" aria-label="ریاضی‌یار نهم — خانه">
            <Brand />
          </NavLink>

          <nav className="header__nav" aria-label="ناوبری اصلی">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => `navlink${isActive ? ' navlink--active' : ''}`}
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="header__tools">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'تغییر به پوستهٔ روشن' : 'تغییر به پوستهٔ تیره'}
              title={theme === 'dark' ? 'پوستهٔ روشن' : 'پوستهٔ تیره'}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            </button>
            <button
              type="button"
              className="icon-btn header__burger"
              onClick={() => setDrawer((v) => !v)}
              aria-expanded={drawer}
              aria-controls="mobile-drawer"
              aria-label={drawer ? 'بستن منو' : 'باز کردن منو'}
            >
              <span aria-hidden="true">{drawer ? '✕' : '☰'}</span>
            </button>
          </div>
        </div>

        {drawer && (
          <div className="drawer" id="mobile-drawer">
            <nav className="container drawer__inner" aria-label="ناوبری موبایل">
              {navItems.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) => `drawer__link${isActive ? ' drawer__link--active' : ''}`}
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main id="main" className="main" tabIndex={-1}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <div className="footer__inner container">
          <div className="footer__brand">
            <strong>ریاضی‌یار نهم</strong>
            <p className="text-sm text-muted">سامانهٔ آموزش و تمرین ریاضی پایهٔ نهم — فاز ۱: هر دو فصل آماده</p>
          </div>
          <nav className="footer__links" aria-label="پیوندهای پانویس">
            <NavLink to="/about">درباره و وضعیت</NavLink>
            <NavLink to="/help">راهنما</NavLink>
            <NavLink to="/settings">تنظیمات</NavLink>
          </nav>
          <p className="text-xs text-muted footer__privacy">
            داده‌های شما روی همین دستگاه می‌ماند و به هیچ سروری فرستاده نمی‌شود.
          </p>
        </div>
      </footer>
    </>
  )
}

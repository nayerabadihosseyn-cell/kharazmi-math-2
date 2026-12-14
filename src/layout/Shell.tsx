import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { useTheme } from './theme'
import { allTopics } from '../data/curriculum'
import { toFaDigits } from '../components/Num'
import { MODULES, ROLE_LABEL, STATUS_LABEL, GROUP_LABEL, searchModules } from '../data/modules'

/**
 * ناوبری از رجیستری ساخته می‌شود، نه از یک فهرست دستی جدا.
 * هر گروه یک ستون در منو دارد و شمارش وضعیت از همان داده می‌آید.
 */
const navGroups: { label: string; items: { to: string; label: string; end?: boolean }[] }[] = [
  {
    label: 'یادگیری',
    items: [
      { to: '/', label: 'خانه', end: true },
      { to: '/learn', label: 'آموزش' },
      { to: '/lab', label: 'آزمایشگاه', end: true },
      { to: '/lab/studio', label: 'استودیوی هندسه', end: true },
      { to: '/tutor', label: 'یار راهنما' },
      { to: '/assistant', label: 'دستیار هوشمند' },
    ],
  },
  {
    label: 'تمرین و سنجش',
    items: [
      { to: '/practice', label: 'تمرین' },
      { to: '/exam', label: 'آزمون' },
      { to: '/bank', label: 'بانک سؤال' },
      { to: '/progress', label: 'پیشرفت' },
      { to: '/games', label: 'بازی و لیگ' },
    ],
  },
  {
    label: 'ابزارها',
    items: [
      { to: '/study', label: 'مطالعه و برنامه' },
      { to: '/notes', label: 'دفترچه' },
      { to: '/calculators', label: 'محاسبه‌گر' },
      { to: '/reader', label: 'پی‌دی‌اف‌خوان' },
    ],
  },
  {
    label: 'محتوا و جامعه',
    items: [
      { to: '/magazine', label: 'مجله' },
      { to: '/library', label: 'کتابخانه' },
      { to: '/community', label: 'جامعه' },
      { to: '/submit', label: 'سهم من' },
    ],
  },
  {
    label: 'نقش‌ها و سامانه',
    items: [
      { to: '/career', label: 'مسیر و رشته' },
      { to: '/school', label: 'مدرسه و خانواده' },
      { to: '/account', label: 'حساب من' },
      { to: '/admin', label: 'مدیریت' },
      { to: '/modules', label: 'نقشهٔ سامانه' },
    ],
  },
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
      '/lab': 'آزمایشگاه',
      '/lab/studio': 'استودیوی هندسه',
      '/lab/api': 'مرجع API هندسه',
      '/tutor': 'یار راهنما',
      '/practice': 'تمرین',
      '/exam': 'آزمون',
      '/bank': 'بانک سؤال',
      '/progress': 'پیشرفت',
      '/games': 'بازی و لیگ',
      '/study': 'مطالعه و برنامه',
      '/notes': 'دفترچه',
      '/calculators': 'محاسبه‌گر',
      '/planner': 'برنامه‌ریز',
      '/videos': 'ویدئوها',
      '/reader': 'پی‌دی‌اف‌خوان',
      '/magazine': 'مجله',
      '/library': 'کتابخانه',
      '/community': 'جامعه',
      '/submit': 'سهم من',
      '/career': 'مسیر و رشته',
      '/school': 'مدرسه و خانواده',
      '/account': 'حساب من',
      '/admin': 'مدیریت',
      '/modules': 'نقشهٔ سامانه',
      '/about': 'درباره و وضعیت',
    }
    // مسیرهای تودرتو (مثل /learn/sets-ops) عنوان را از والدشان می‌گیرند،
    // و برای صفحهٔ مبحث، عنوان خودِ مبحث از داده خوانده می‌شود.
    const path = location.pathname
    const topicId = path.startsWith('/learn/') ? path.slice('/learn/'.length) : null
    const topic = topicId ? allTopics.find((t) => t.id === topicId) : undefined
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
            {navGroups.map((g) => (
              <div key={g.label} className="header__group">
                <span className="header__group-label">{g.label}</span>
                {g.items.slice(0, g.label === 'یادگیری' ? 4 : 3).map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) => `navlink${isActive ? ' navlink--active' : ''}`}
                  >
                    {n.label}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="header__tools">
            <SearchBox />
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
              {navGroups.map((g) => (
                <div key={g.label} className="drawer__group">
                  <p className="drawer__group-label">{g.label}</p>
                  {g.items.map((n) => (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      end={n.end}
                      className={({ isActive }) => `drawer__link${isActive ? ' drawer__link--active' : ''}`}
                    >
                      {n.label}
                    </NavLink>
                  ))}
                </div>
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
            <p className="text-sm text-muted">
              سامانهٔ آموزش و تمرین ریاضی پایهٔ نهم — سه فصل آماده، پلتفرم کامل در حال گسترش
            </p>
          </div>
          <nav className="footer__links" aria-label="پیوندهای پانویس">
            <NavLink to="/modules">نقشهٔ سامانه</NavLink>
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

/**
 * ─────────────────── جست‌وجوی سراسری ───────────────────
 * همان رجیستری ماژول‌ها و فهرست مبحث‌ها را جست‌وجو می‌کند؛ فهرست جدا
 * ندارد، پس هر بخش تازه خودبه‌خود پیدا می‌شود.
 * با «/» باز می‌شود و با Escape بسته.
 */
function SearchBox() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const term = q.trim()
    if (!term) return { mods: [], topics: [] }
    return {
      mods: searchModules(term).slice(0, 5),
      topics: allTopics.filter((t) => t.title.includes(term)).slice(0, 5),
    }
  }, [q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        setOpen(true)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function go(to: string) {
    setOpen(false)
    setQ('')
    navigate(to)
  }

  const count = results.mods.length + results.topics.length

  return (
    <div className="search">
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen(true)}
        aria-label="جست‌وجو در سایت (کلید /)"
        title="جست‌وجو (/)"
        aria-expanded={open}
      >
        <span aria-hidden="true">⌕</span>
      </button>

      {open && (
        <div className="search__panel" role="dialog" aria-label="جست‌وجوی سراسری">
          <input
            ref={inputRef}
            className="input search__input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="مبحث یا بخش را بنویس…"
            aria-label="متن جست‌وجو"
          />
          {q.trim() && (
            <div className="search__results">
              {count === 0 && <p className="text-sm text-muted">چیزی پیدا نشد. از «نقشهٔ سامانه» همهٔ بخش‌ها را ببین.</p>}
              {results.topics.length > 0 && (
                <>
                  <p className="search__head">مبحث‌ها</p>
                  {results.topics.map((t) => (
                    <button key={t.id} type="button" className="search__row" onClick={() => go(`/learn/${t.id}`)}>
                      <span>{t.title}</span>
                      <span className="text-xs text-muted">درس‌نامه</span>
                    </button>
                  ))}
                </>
              )}
              {results.mods.length > 0 && (
                <>
                  <p className="search__head">بخش‌های سامانه</p>
                  {results.mods.map((m) => (
                    <button
                      key={m.slug}
                      type="button"
                      className="search__row"
                      onClick={() => go(m.to ?? '/modules')}
                      disabled={!m.to}
                    >
                      <span>{m.title}</span>
                      <span className="text-xs text-muted">
                        {m.to ? `${GROUP_LABEL[m.group]} · ${STATUS_LABEL[m.status].text}` : 'جایگاه ثبت‌شده'}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** شمارش ماژول‌ها برای صفحهٔ راهنما و وضعیت. */
export const MODULE_TOTAL = MODULES.length
export const ROLE_NAMES = Object.values(ROLE_LABEL)
export const FA_COUNT = toFaDigits(MODULES.length)

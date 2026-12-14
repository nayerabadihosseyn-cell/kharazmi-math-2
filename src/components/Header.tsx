import { useTheme } from '../lib/theme';
import { NAV_ROUTES } from '../lib/router';
import { IconClose, IconMenu, IconMoon, IconSun, NavIcon } from './icons';
import styles from './Header.module.css';

export interface HeaderProps {
  path: string;
  menuOpen: boolean;
  onToggleMenu: () => void;
}

/**
 * هدر چسبان: برند (راست)، ناوبری (میانه)، تغییر پوسته و منو (چپ).
 * زیر ۹۰۰px ناوبری پنهان و دکمهٔ منو ظاهر می‌شود.
 */
export function Header({ path, menuOpen, onToggleMenu }: HeaderProps) {
  const [theme, toggleTheme] = useTheme();
  const themeLabel = theme === 'dark' ? 'تغییر پوسته به روشن' : 'تغییر پوسته به تیره';

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="#/" className={styles.brand}>
          <svg
            className={styles.mark}
            viewBox="0 0 32 32"
            aria-hidden="true"
            focusable="false"
          >
            <rect width="32" height="32" rx="8" fill="var(--brand-fill)" />
            <text
              x="16"
              y="23"
              textAnchor="middle"
              fontSize="18"
              fontWeight="700"
              fill="var(--on-brand)"
              fontFamily="inherit"
            >
              ۹
            </text>
          </svg>
          <span className={styles.brandName}>ریاضی‌یار نهم</span>
        </a>

        <nav aria-label="ناوبری اصلی" className={styles.nav}>
          <ul className={styles.navList}>
            {NAV_ROUTES.map((route) => {
              const active = path === route.path;
              return (
                <li key={route.path}>
                  <a
                    href={`#${route.path}`}
                    className={styles.navLink}
                    aria-current={active ? 'page' : undefined}
                  >
                    <NavIcon name={route.icon} size="sm" />
                    <span>{route.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={toggleTheme}
            aria-label={themeLabel}
          >
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
          <button
            type="button"
            className={styles.menuButton}
            data-menu-toggle=""
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'}
          >
            {menuOpen ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>
    </header>
  );
}

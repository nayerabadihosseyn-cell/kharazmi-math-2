import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Header } from '../components/Header';
import { Footer } from './Footer';
import { NavDrawer } from './NavDrawer';
import styles from './AppShell.module.css';

export interface AppShellProps {
  path: string;
  children: ReactNode;
}

/**
 * پوستهٔ برنامه: پیوند پرش به محتوا، هدر چسبان، محتوای اصلی و فوتر.
 * زیر ۹۰۰px ناوبری به کشوی تمام‌صفحه تبدیل می‌شود.
 */
export function AppShell({ path, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // با هر تغییر مسیر، فوکوس به محتوای اصلی برمی‌گردد (صفحه‌کلید)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
    mainRef.current?.scrollIntoView?.();
  }, [path]);

  // بستن کشو با تغییر مسیر
  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  // اگر عرض به بالای ۹۰۰px برگشت، کشو بسته می‌شود
  useEffect(() => {
    const query = window.matchMedia('(min-width: 901px)');
    const onChange = (): void => {
      if (query.matches) setMenuOpen(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main-content">
        پرش به محتوای اصلی
      </a>
      <Header path={path} menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} />
      <main id="main-content" ref={mainRef} tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <Footer />
      <NavDrawer open={menuOpen} onClose={() => setMenuOpen(false)} path={path} />
    </>
  );
}

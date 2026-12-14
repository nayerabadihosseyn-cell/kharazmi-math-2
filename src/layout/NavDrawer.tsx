import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NAV_ROUTES } from '../lib/router';
import { useFocusTrap } from '../lib/useFocusTrap';
import { Badge } from '../components/Badge';
import { IconClose, NavIcon } from '../components/icons';
import styles from './NavDrawer.module.css';

export interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  path: string;
}

/** کشوی تمام‌صفحه زیر ۹۰۰px: بستن با Esc، کلیک بیرون و انتخاب مقصد */
export function NavDrawer({ open, onClose, path }: NavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, open, onClose);

  // کلیک بیرون از کشو (ناحیهٔ هدر، به‌جز دکمهٔ منو) می‌بندد
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: Event): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('#app-menu') !== null) return;
      if (target.closest('[data-menu-toggle]') !== null) return;
      if (target.closest('header') !== null) onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label="منوی اصلی"
        id="app-menu"
        tabIndex={-1}
      >
        <div className={styles.head}>
          <span className={styles.title}>منو</span>
          <button type="button" className={styles.close} aria-label="بستن منو" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <nav aria-label="ناوبری در منو">
          <ul className={styles.list}>
            {NAV_ROUTES.map((route) => {
              const active = path === route.path;
              return (
                <li key={route.path}>
                  <a
                    href={`#${route.path}`}
                    className={styles.link}
                    aria-current={active ? 'page' : undefined}
                    onClick={onClose}
                  >
                    <NavIcon name={route.icon} size="lg" />
                    <span className={styles.linkLabel}>{route.label}</span>
                    {route.phase === 'later' && (
                      <Badge tone="neutral" className={styles.phaseBadge}>
                        فازهای بعد
                      </Badge>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>,
    document.body,
  );
}

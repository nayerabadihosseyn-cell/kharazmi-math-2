import { useEffect, useState } from 'react';
import type { NavIconName } from '../components/icons';

export interface RouteDef {
  path: string;
  label: string;
  icon: NavIconName;
  /** شمارهٔ فازی که این بخش در آن ساخته می‌شود */
  phase: 1 | 'later';
}

/** هفت مقصد ناوبری اصلی */
export const NAV_ROUTES: readonly RouteDef[] = [
  { path: '/', label: 'خانه', icon: 'home', phase: 1 },
  { path: '/learn', label: 'آموزش', icon: 'learn', phase: 1 },
  { path: '/practice', label: 'تمرین', icon: 'practice', phase: 1 },
  { path: '/quiz', label: 'آزمون', icon: 'quiz', phase: 1 },
  { path: '/progress', label: 'پیشرفت', icon: 'progress', phase: 1 },
  { path: '/notebook', label: 'دفترچه', icon: 'notebook', phase: 'later' },
  { path: '/calculator', label: 'محاسبه‌گر', icon: 'calculator', phase: 'later' },
];

/** همهٔ مسیرهای شناخته‌شدهٔ اپ */
export const KNOWN_PATHS: ReadonlySet<string> = new Set([
  ...NAV_ROUTES.map((route) => route.path),
  '/design',
  '/about',
  '/privacy',
]);

function pathFromHash(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  return hash.slice(1) || '/';
}

/** مسیر جاری از هش؛ هش ناشناخته با replace به خانه برمی‌گردد (پیوند شکسته ممنوع) */
function normalizePath(): string {
  const path = pathFromHash(window.location.hash);
  if (path === null) return '/';
  if (!KNOWN_PATHS.has(path)) {
    window.history.replaceState(null, '', '#/');
    return '/';
  }
  return path;
}

/** مسیریابی هش‌محور (#/learn) — برای کارکرد روی GitHub Pages */
export function useHashRoute(): string {
  const [path, setPath] = useState<string>(() => pathFromHash(window.location.hash) ?? '/');

  useEffect(() => {
    const onHashChange = (): void => setPath(normalizePath());
    // نرمال‌سازی در بارگذاری اولیه (هش ناشناخته یا خالی)
    onHashChange();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return path;
}

export function navigate(path: string): void {
  window.location.hash = `#${path}`;
}

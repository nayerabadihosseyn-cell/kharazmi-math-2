/**
 * ─────────────────── خواندن متن فایل‌های هندسه ───────────────────
 * متن خودِ ماژول‌های `src/lib/geo/*.ts` را در زمان ساخت جمع می‌کند تا
 * صفحهٔ مرجع همیشه با کد واقعی بخواند.
 *
 * چرا `import.meta.glob` و نه `fs`؟
 *   در مرورگر `fs` نیست. vite این الگو را در زمان ساخت به فهرست
 *   ایستا تبدیل می‌کند، پس هم در مرورگر و هم در `geocheck` (که با
 *   vite بارگذاری می‌شود) یکسان کار می‌کند و هیچ درخواست شبکه‌ای
 *   در کار نیست.
 * ────────────────────────────────────────────────────────────────
 */

import type { ApiSourceFile } from './apidocs'

const raw = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** فهرست فایل‌های لایه با متن کاملشان، به‌ترتیب نام. */
export function geometrySources(): ApiSourceFile[] {
  return Object.entries(raw)
    .filter(([k]) => !/\/(apidocs|apiSource)\.ts$/.test(k))
    .map(([key, source]) => ({
      file: key.split('/').pop() ?? key,
      path: `src/lib/geo/${key.split('/').pop() ?? key}`,
      source,
    }))
    .sort((a, b) => a.file.localeCompare(b.file))
}

/** شمار فایل‌ها و خطوط، بدون تجزیهٔ کامل — برای نشان سریع. */
export function sourceTotals(): { files: number; lines: number } {
  let lines = 0
  const files = geometrySources()
  for (const f of files) lines += f.source.split('\n').length
  return { files: files.length, lines }
}

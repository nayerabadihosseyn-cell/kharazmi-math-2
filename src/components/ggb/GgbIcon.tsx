import type { CSSProperties } from 'react'

/**
 * ─────────────────── آیکون‌های خطی استودیو ───────────────────
 * مجموعهٔ کوچک SVG (۲۴×۲۴، خط ۱٫۸) برای ریل‌ها، نوار بالا و نوار ابزار.
 * چرا خودمان و نه کتابخانه؟ چون وزن و حجم مهم است و همین آیکون‌ها کل
 * نیاز پوسته را برمی‌دارند؛ بدون افزودن بستهٔ تازه.
 */

type Name =
  | 'algebra'
  | 'tools'
  | 'table'
  | 'sheet'
  | 'edit'
  | 'geo'
  | 'print'
  | 'download'
  | 'help'
  | 'undo'
  | 'redo'
  | 'menu'
  | 'close'
  | 'check'
  | 'plus'
  | 'trash'
  | 'eye'
  | 'eyeOff'
  | 'home'
  | 'settings'
  | 'play'
  | 'zoomIn'
  | 'zoomOut'
  | 'fullscreen'
  | 'image'
  | 'text'
  | 'sliders'
  | 'search'

const PATHS: Record<Name, string> = {
  algebra: 'M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM8 7h8M8 11h8M8 15h5',
  tools: 'M5 5l4 4M15 15l4 4M9 5a2 2 0 00-2 2M19 9a2 2 0 00-2-2M5 15a4 4 0 104 4M15 9l4.5-4.5M19 9V5h-4M9 15l-4.5 4.5',
  table: 'M4 6h16v12H4zM4 10h16M4 14h16M10 6v12M15 6v12',
  sheet: 'M4 4h16v16H4zM4 9h16M4 14h16M9 4v16M14 4v16',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  geo: 'M12 3l9 9-9 9-9-9zM12 8l4 4-4 4-4-4z',
  print: 'M7 8V4h10v4M7 17H5a1 1 0 01-1-1v-6a1 1 0 011-1h14a1 1 0 011 1v6a1 1 0 01-1 1h-2M7 14h10v6H7z',
  download: 'M12 4v11M7.5 11.5L12 16l4.5-4.5M5 20h14',
  help: 'M12 20a8 8 0 100-16 8 8 0 000 16zM9.5 9.5a2.5 2.5 0 014.5 1.5c0 1.5-2 2-2 3.5M12 17h.01',
  undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2',
  redo: 'M15 7l5 5-5 5M20 12H10a5 5 0 000 10h2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12M10 11v5M14 11v5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  eyeOff:
    'M3 3l18 18M10.5 6.2A9.6 9.6 0 0112 6c6 0 9.5 6 9.5 6a15 15 0 01-3.3 3.9M6.2 8.4C4 10 2.5 12 2.5 12S6 18 12 18c1.5 0 2.8-.3 4-.9',
  home: 'M4 11l8-7 8 7M6 9.5V20h5v-5h2v5h5V9.5',
  settings:
    'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6',
  play: 'M8 5l11 7-11 7V5z',
  zoomIn: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5M8 11h6M11 8v6',
  zoomOut: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5M8 11h6',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  image: 'M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17M9 9h.01',
  text: 'M5 6h14M12 6v13M9 19h6',
  sliders: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5',
}

const FILLED: Pick<Partial<Record<Name, true>>, Name> = { play: true }

/** آیکون خطی؛ اندازه با CSS یا `size` کنترل می‌شود. */
export function GgbIcon({ name, size = 18, style }: { name: Name; size?: number; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      <path d={PATHS[name]} fill={FILLED[name] ? 'currentColor' : 'none'} />
    </svg>
  )
}

/** نام‌های در دسترس؛ برای آزمون و مستندسازی. */
export const GGB_ICON_NAMES = Object.keys(PATHS) as Name[]

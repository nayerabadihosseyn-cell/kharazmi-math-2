/**
 * ─────────────────── صفحه‌کلید و میان‌بر ───────────────────
 * یک جدول واحد برای همهٔ کلیدهای کارگاه.
 *
 * چرا جدول داده و نه `if`های پراکنده؟
 *   چون هم راهنمای صفحه‌کلید روی صفحه از همان جدول ساخته می‌شود و هم
 *   تشخیص کلید؛ اگر یکی از قلم بیفتد، آزمون خودکار می‌گیرد. ضمناً
 *   کاربر عربی/فارسی‌زبان ممکن است کلید لاتین را در حالت فارسی بزند،
 *   پس هر میان‌بر با هر دو چیدمان پذیرفته می‌شود.
 * ────────────────────────────────────────────────────────────────
 */

/** کنش‌هایی که صفحه‌کلید می‌تواند راه بیندازد. */
export type KeyAction =
  | { kind: 'tool'; tool: string }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'delete' }
  | { kind: 'clearSelection' }
  | { kind: 'escape' }
  | { kind: 'toggle'; what: 'grid' | 'axes' | 'labels' }
  | { kind: 'zoom'; dir: 'in' | 'out' | 'reset' }
  | { kind: 'pan'; dx: number; dy: number }
  | { kind: 'fit' }
  | { kind: 'help' }
  | { kind: 'export' }
  | { kind: 'play' }

/** یک ردیف جدول میان‌بر. */
export type KeyBinding = {
  /** کلید اصلی، با حرف کوچک لاتین یا نام کلید DOM */
  key: string
  /** کلیدهای کمکی لازم */
  mod?: boolean
  shift?: boolean
  action: KeyAction
  /** توضیح فارسی، برای راهنما */
  label: string
  /** گروه، برای دسته‌بندی راهنما */
  group: 'ابزار' | 'ویرایش' | 'نما' | 'فایل'
}

/**
 * جدول میان‌برها.
 *
 * ترتیب مهم است: اولین تطابق برنده است. میان‌برهای با `mod` پیش از
 * بی‌mod آمده‌اند تا Ctrl+Z با کلید Z ابزار جابه‌جایی اشتباه نشود.
 */
export const KEY_BINDINGS: KeyBinding[] = [
  /* ── ویرایش ── */
  { key: 'z', mod: true, action: { kind: 'undo' }, label: 'واگرد', group: 'ویرایش' },
  { key: 'y', mod: true, action: { kind: 'redo' }, label: 'ازنو', group: 'ویرایش' },
  { key: 'z', mod: true, shift: true, action: { kind: 'redo' }, label: 'ازنو', group: 'ویرایش' },
  { key: 'Delete', action: { kind: 'delete' }, label: 'حذف شیء انتخاب‌شده', group: 'ویرایش' },
  { key: 'Backspace', action: { kind: 'delete' }, label: 'حذف شیء انتخاب‌شده', group: 'ویرایش' },
  { key: 'Escape', action: { kind: 'escape' }, label: 'لغو ابزار و انتخاب', group: 'ویرایش' },
  { key: 's', mod: true, action: { kind: 'export' }, label: 'خروجی SVG', group: 'فایل' },

  /* ── ابزارها ── */
  { key: 'v', action: { kind: 'tool', tool: 'move' }, label: 'ابزار جابه‌جایی', group: 'ابزار' },
  { key: 'p', action: { kind: 'tool', tool: 'point' }, label: 'ابزار نقطه', group: 'ابزار' },
  { key: 'l', action: { kind: 'tool', tool: 'line' }, label: 'ابزار خط', group: 'ابزار' },
  { key: 's', action: { kind: 'tool', tool: 'segment' }, label: 'ابزار پاره‌خط', group: 'ابزار' },
  { key: 'c', action: { kind: 'tool', tool: 'circle' }, label: 'ابزار دایره', group: 'ابزار' },
  { key: 'g', action: { kind: 'tool', tool: 'polygon' }, label: 'ابزار چندضلعی', group: 'ابزار' },
  { key: 'm', action: { kind: 'tool', tool: 'midpoint' }, label: 'ابزار وسط', group: 'ابزار' },
  { key: 'i', action: { kind: 'tool', tool: 'intersect' }, label: 'ابزار تقاطع', group: 'ابزار' },
  { key: 'n', action: { kind: 'tool', tool: 'perpendicular' }, label: 'ابزار عمود', group: 'ابزار' },
  { key: 'a', action: { kind: 'tool', tool: 'angle' }, label: 'ابزار زاویه', group: 'ابزار' },
  { key: 'r', action: { kind: 'tool', tool: 'reflect' }, label: 'ابزار تقارن', group: 'ابزار' },
  { key: 't', action: { kind: 'tool', tool: 'rotate' }, label: 'ابزار دوران', group: 'ابزار' },
  { key: 'd', action: { kind: 'tool', tool: 'delete' }, label: 'ابزار حذف', group: 'ابزار' },

  /* ── نما ── */
  { key: 'g', shift: true, action: { kind: 'toggle', what: 'grid' }, label: 'نمایش/پنهان شبکه', group: 'نما' },
  { key: 'a', shift: true, action: { kind: 'toggle', what: 'axes' }, label: 'نمایش/پنهان محور', group: 'نما' },
  { key: 'l', shift: true, action: { kind: 'toggle', what: 'labels' }, label: 'نمایش/پنهان برچسب', group: 'نما' },
  { key: '+', action: { kind: 'zoom', dir: 'in' }, label: 'بزرگ‌نمایی', group: 'نما' },
  { key: '=', action: { kind: 'zoom', dir: 'in' }, label: 'بزرگ‌نمایی', group: 'نما' },
  { key: '-', action: { kind: 'zoom', dir: 'out' }, label: 'کوچک‌نمایی', group: 'نما' },
  { key: '0', action: { kind: 'zoom', dir: 'reset' }, label: 'بازنشانی نما', group: 'نما' },
  { key: 'f', action: { kind: 'fit' }, label: 'برازش شکل در بوم', group: 'نما' },
  { key: 'ArrowLeft', action: { kind: 'pan', dx: 1, dy: 0 }, label: 'جابه‌جایی نما به چپ', group: 'نما' },
  { key: 'ArrowRight', action: { kind: 'pan', dx: -1, dy: 0 }, label: 'جابه‌جایی نما به راست', group: 'نما' },
  { key: 'ArrowUp', action: { kind: 'pan', dx: 0, dy: 1 }, label: 'جابه‌جایی نما به بالا', group: 'نما' },
  { key: 'ArrowDown', action: { kind: 'pan', dx: 0, dy: -1 }, label: 'جابه‌جایی نما به پایین', group: 'نما' },
  { key: 'Space', action: { kind: 'play' }, label: 'پویانمایی اسلایدر', group: 'نما' },
  { key: '?', action: { kind: 'help' }, label: 'راهنمای کلیدها', group: 'نما' },
]

/**
 * تبدیل حرف کلید فیزیکی به حرف لاتین.
 *
 * چرا لازم است؟ در چیدمان فارسی، فشردن کلید «v» حرف «ر» تولید می‌کند
 * و میان‌بر از کار می‌افتد. `event.code` مستقل از چیدمان است، پس از
 * آن استفاده می‌کنیم و به `key` فقط برای کلیدهای ویژه تکیه می‌کنیم.
 */
export function latinFromCode(code: string): string | null {
  const m = /^Key([A-Z])$/.exec(code)
  if (m) return m[1].toLowerCase()
  const d = /^Digit([0-9])$/.exec(code)
  if (d) return d[1]
  const n = /^Numpad([0-9])$/.exec(code)
  if (n) return n[1]
  if (code === 'Space') return 'Space'
  if (code === 'Escape') return 'Escape'
  if (code === 'Backspace') return 'Backspace'
  if (code === 'Delete') return 'Delete'
  if (code === 'Equal') return '='
  if (code === 'Minus') return '-'
  if (code === 'Slash') return '?'
  if (code.startsWith('Arrow')) return code
  return null
}

/** صورت کلید برای مقایسه، با پشتیبانی از هر دو چیدمان. */
export type KeyInfo = {
  /** کلید مستقل از چیدمان */
  code: string
  /** کلید بر اساس چیدمان فعلی */
  key: string
  mod: boolean
  shift: boolean
}

/** آیا رویداد در یک ورودی متنی رخ داده؟ (میان‌بر نباید آنجا کار کند) */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName ?? ''
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return true
  if (el.isContentEditable) return true
  return false
}

/** کلید لاتین مؤثر رویداد. */
export function effectiveKey(e: KeyInfo): string {
  return latinFromCode(e.code) ?? e.key
}

/**
 * یافتن کنش متناظر با یک رویداد کلید.
 *
 * قاعده: نخست تطابق دقیق (کلید + نام کد)، بعد تطابق بر اساس `key`.
 * اگر میان‌بر `mod` دارد و رویداد mod ندارد (یا برعکس)، رد می‌شود.
 */
export function resolveKey(e: KeyInfo): KeyAction | null {
  const candidates = [latinFromCode(e.code), e.key.toLowerCase(), e.key].filter((x): x is string => Boolean(x))
  for (const b of KEY_BINDINGS) {
    if (Boolean(b.mod) !== e.mod) continue
    if (Boolean(b.shift) !== e.shift) continue
    if (candidates.includes(b.key) || candidates.includes(b.key.toLowerCase())) return b.action
  }
  return null
}

/** میان‌برهای یک گروه، برای ساخت راهنمای روی صفحه. */
export function bindingsOf(group: KeyBinding['group']): KeyBinding[] {
  return KEY_BINDINGS.filter((b) => b.group === group)
}

/** نمایش خوانا برای یک میان‌بر، مثلاً «Ctrl+Z». */
export function formatBinding(b: KeyBinding): string {
  const parts: string[] = []
  if (b.mod) parts.push('Ctrl')
  if (b.shift) parts.push('Shift')
  parts.push(b.key === 'Space' ? 'Space' : b.key)
  return parts.join('+')
}

/** فهرست گروه‌ها به ترتیبی که در راهنما می‌آید. */
export const KEY_GROUPS: KeyBinding['group'][] = ['ابزار', 'ویرایش', 'نما', 'فایل']

/** آیا این ابزار میان‌بر حرفی دارد؟ برای نشان دادن روی دکمهٔ ابزار. */
export function shortcutOfTool(tool: string): string | null {
  const b = KEY_BINDINGS.find((x) => x.action.kind === 'tool' && x.action.tool === tool && !x.mod && !x.shift)
  return b ? b.key.toUpperCase() : null
}

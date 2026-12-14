import type { ReactNode } from 'react'
import { Formula } from './Num'

/**
 * ───────────────────────── رندر متن با فرمول ─────────────────────────
 * متن درس‌نامه به‌صورت رشتهٔ ساده ذخیره می‌شود و بخش‌های بین $…$ به‌عنوان
 * فرمول (ارقام لاتین، LTR) رندر می‌شوند. بقیهٔ متن فارسی می‌ماند.
 *
 * چرا این‌طور؟ چون نویسندهٔ محتوا نباید JSX بنویسد؛ در `src/data` فقط متن
 * است و در این‌جا یک‌جا تبدیل می‌شود.
 * ─────────────────────────────────────────────────────────────────────
 */

const MATH = /\$([^$]+)\$/g

export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  MATH.lastIndex = 0

  while ((m = MATH.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(<Formula key={`m-${m.index}`}>{m[1].trim()}</Formula>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))

  return <>{parts}</>
}

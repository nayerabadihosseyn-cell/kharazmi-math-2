/**
 * ─────────────── گروه گزینه‌های تک‌انتخابی با کیبورد ───────────────
 * `role="radiogroup"` به‌تنهایی کافی نیست: صفحه‌خوان و کیبورد انتظار دارند
 * کل گروه یک مقصد Tab باشد و با کلیدهای جهت انتخاب عوض شود. اگر هر گزینه
 * جدا Tab بخواهد، کاربر با ۴ بار Tab از میان گزینه‌ها رد می‌شود و کلید
 * جهت هم کاری نمی‌کند.
 *
 * رفتار پیاده‌شده (WAI-ARIA radio group):
 *   ← / ↑  گزینهٔ بعدی در جهت راست‌به‌چپ (یعنی قبلی در DOM)
 *   → / ↓  گزینهٔ بعدی
 *   Home / End  اولین/آخرین
 *   Space / Enter  انتخاب (روی دکمه‌ها پیش‌فرض مرورگر است)
 * ─────────────────────────────────────────────────────────────────
 */

import { useRef } from 'react'
import type { KeyboardEvent } from 'react'

export function useRadioKeys(count: number, disabled: boolean) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (disabled) return
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(e.key)) return
    e.preventDefault()

    // در چیدمان راست‌به‌چپ، ArrowLeft معادل «بعدی» است.
    const forward = e.key === 'ArrowDown' || e.key === 'ArrowLeft'
    let next = index
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = count - 1
    else next = (index + (forward ? 1 : -1) + count) % count

    refs.current[next]?.focus()
  }

  const setRef = (index: number) => (el: HTMLButtonElement | null) => {
    refs.current[index] = el
  }

  return { onKeyDown, setRef }
}

/**
 * نسخهٔ مناسب چند گروه در یک صفحه (مثل خودآزمایی با سه پرسش).
 * هر گروه refهای خودش را دارد، پس فوکوس بین گروه‌ها قاطی نمی‌شود.
 */
export function useRadioGroupKeys(
  count: number,
  disabled: boolean,
): {
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>, index: number) => void
  setRef: (index: number) => (el: HTMLButtonElement | null) => void
} {
  return useRadioKeys(count, disabled)
}

/** گزینه‌ای که انتخاب شده (یا اولین گزینه) تنها مقصد Tab است. */
export function tabIndexFor(index: number, selected: number | null): 0 | -1 {
  if (selected === null) return index === 0 ? 0 : -1
  return index === selected ? 0 : -1
}

/**
 * تیلت سه‌بعدی سطح‌ها — قلب «انقلاب عمق».
 *
 * یک شنوندهٔ سراسری روی window؛ هیچ refای در کامپوننت‌ها لازم نیست:
 * هر عنصر با `data-tilt` خودش هدف است. زاویه از توکنِ CSS خوانده می‌شود
 * (`--tilt-max`) تا منبع واحد مقادیر حفظ شود.
 *
 * قواعد ایمنی:
 *  - فقط با اشارهگر ظریف (ماوس/ترک‌پد) فعال می‌شود؛ لمسی دست‌نخورده می‌ماند.
 *  - با «ترجیح کاهش حرکت» کلاً خاموش است.
 *  - در SSR هیچ کاری نمی‌کند.
 */

const TILT_FALLBACK_MAX = 7

let installed = false
let current: HTMLElement | null = null
const maxCache = new WeakMap<HTMLElement, number>()

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function finePointer(): boolean {
  return window.matchMedia('(pointer: fine)').matches
}

/** بیشینهٔ زاویه از `--tilt-max` عنصر؛ یک بار محاسبه و کش می‌شود. */
function tiltMaxOf(el: HTMLElement): number {
  const cached = maxCache.get(el)
  if (cached !== undefined) return cached
  const raw = Number.parseFloat(window.getComputedStyle(el).getPropertyValue('--tilt-max'))
  const max = Number.isFinite(raw) && raw > 0 ? raw : TILT_FALLBACK_MAX
  maxCache.set(el, max)
  return max
}

function targetOf(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null
  return node.closest<HTMLElement>('[data-tilt]')
}

function applyTilt(el: HTMLElement, e: PointerEvent): void {
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0) return
  const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
  const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
  const max = tiltMaxOf(el)
  // لبهٔ نزدیک به اشارهگر به بیننده نزدیک می‌شود: بال ← rotateX منفی، راست ← rotateY منفی.
  const rotX = (py - 0.5) * 2 * max
  const rotY = (0.5 - px) * 2 * max
  el.style.setProperty('--tilt-x', `${rotX.toFixed(2)}deg`)
  el.style.setProperty('--tilt-y', `${rotY.toFixed(2)}deg`)
  el.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`)
  el.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`)
  el.style.setProperty('--tilt-on', '1')
}

function resetTilt(el: HTMLElement): void {
  el.style.setProperty('--tilt-x', '0deg')
  el.style.setProperty('--tilt-y', '0deg')
  el.style.setProperty('--tilt-on', '0')
}

function onPointerMove(e: PointerEvent): void {
  const el = targetOf(e.target)
  if (el !== current) {
    if (current) resetTilt(current)
    current = el
  }
  if (el) applyTilt(el, e)
}

function onPointerOut(e: PointerEvent): void {
  const el = targetOf(e.target)
  if (!el) return
  // جابه‌جایی به فرزندِ داخل همان هدف نباید تیلت را صفر کند.
  const to = e.relatedTarget
  if (to instanceof Node && el.contains(to)) return
  resetTilt(el)
  if (current === el) current = null
}

/**
 * نصب سراسری عمق: تیلتِ اشارهگر و کلاس `has-depth` برای ورودی صحنه‌ها.
 * یک بار صدا زده می‌شود (main.tsx)؛ در برابر فراخوانی دوباره ایمن است.
 */
export function installDepth(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  if (prefersReducedMotion()) return
  if (typeof IntersectionObserver !== 'undefined') {
    document.documentElement.classList.add('has-depth')
  }
  if (finePointer()) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerout', onPointerOut, { passive: true })
  }
}

/**
 * ─────────────────── پویانمایی ───────────────────
 * محرک اسلایدرها: یک «ساعت» کوچک که مقدار اسلایدر را بین کمینه و
 * بیشینه می‌برد، و ابزارهایی برای ساختن داستان از یک شکل.
 *
 * چرا اینجا و نه در کامپوننت؟
 *   زمان‌بندی باید قابل آزمودن باشد. اینجا هیچ `setInterval`ای نیست؛
 *   تابع `advance(state, dt)` خالص است و کامپوننت فقط هر فریم صدایش
 *   می‌زند. پس می‌توان کل یک دور پویانمایی را در آزمون اجرا کرد.
 * ────────────────────────────────────────────────────────────────
 */

import type { Scene, Slider } from './scene'
import { moveSlider } from './scene'

/* ───────────────────── گام ───────────────────── */

/** چگونگی حرکت یک اسلایدر در طول زمان. */
export type Motion = {
  /** نام اسلایدر */
  name: string
  /** کمینه و بیشینهٔ حرکت؛ اگر داده نشود از خود اسلایدر خوانده می‌شود */
  from?: number
  to?: number
  /** یک دور کامل چند میلی‌ثانیه */
  periodMs: number
  /** فاز آغازین، ۰ تا ۱ */
  phase?: number
  /** برگشتی (رفت و برگشت) یا تک‌جهته با پرش */
  bounce?: boolean
}

/** وضعیت پویانمایی: آیا در جریان است و از چه زمانی. */
export type AnimState = {
  playing: boolean
  /** زمان انباشته بر حسب میلی‌ثانیه */
  elapsed: number
  motions: Motion[]
  /** آیـا از کمینه به بیشینه برویم یا برعکس */
  speed: number
}

export function idle(motions: Motion[] = []): AnimState {
  return { playing: false, elapsed: 0, motions, speed: 1 }
}

/** همهٔ اسلایدرهای صحنه را به حرکت‌های پیش‌فرض تبدیل کن. */
export function motionsFromScene(scene: Scene, periodMs = 4000): Motion[] {
  return Object.entries(scene.sliders).map(([name, s], i) => ({
    name,
    from: s.min,
    to: s.max,
    periodMs: periodMs + i * 300,
    phase: i * 0.17,
    bounce: true,
  }))
}

/* ───────────────────── پیشروی ───────────────────── */

/**
 * یک گام زمانی.
 *
 * مقدار هر اسلایدر با یک منحنی نرم (کسینوسی) بین دو سر می‌رود. چرا
 * کسینوس و نه خط؟ چون حرکت خطی در دو سر «پرش» دارد و چشم آن را
 * می‌بیند؛ کسینوس در دو سر سرعت صفر دارد و حرکت طبیعی‌تر است.
 */
export function advance(scene: Scene, state: AnimState, dtMs: number): { scene: Scene; state: AnimState } {
  if (!state.playing || state.motions.length === 0) return { scene, state }
  const elapsed = state.elapsed + dtMs * state.speed
  let next = scene
  for (const m of state.motions) {
    const s = scene.sliders[m.name]
    if (!s) continue
    const from = m.from ?? s.min
    const to = m.to ?? s.max
    const t = phaseOf(elapsed, m)
    const eased = m.bounce === false ? t : (1 - Math.cos(t * Math.PI * 2)) / 2
    const value = from + (to - from) * eased
    next = moveSlider(next, m.name, snapTo(value, s))
  }
  return { scene: next, state: { ...state, elapsed } }
}

/** فاز ۰ تا ۱ با احتساب دوره و فاز آغازین. */
export function phaseOf(elapsed: number, m: Motion): number {
  const period = Math.max(120, m.periodMs)
  const raw = (((elapsed / period + (m.phase ?? 0)) % 1) + 1) % 1
  return raw
}

/** گردکردن به گام اسلایدر، برای اینکه مقدارها زیبا بمانند. */
export function snapTo(value: number, s: Slider): number {
  const step = s.step > 0 ? s.step : 0.01
  const snapped = Math.round(value / step) * step
  const clamped = Math.min(s.max, Math.max(s.min, snapped))
  /* حذف خطای شناور: ۰٫۳۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۴ → ۰٫۳ */
  return Number(clamped.toFixed(6))
}

/** شروع/توقف. */
export function toggle(state: AnimState): AnimState {
  return { ...state, playing: !state.playing }
}

/** بازنشانی به آغاز. */
export function reset(state: AnimState): AnimState {
  return { ...state, playing: false, elapsed: 0 }
}

/** تغییر سرعت پویانمایی. */
export function setSpeed(state: AnimState, speed: number): AnimState {
  return { ...state, speed: Math.min(4, Math.max(0.1, speed)) }
}

/**
 * اجرای کامل یک دور پویانمایی، برای آزمون.
 * همان `advance` را پشت سر هم صدا می‌زند و مسیر مقدارها را برمی‌گرداند.
 */
export function simulate(scene: Scene, motions: Motion[], steps = 40, dtMs = 100): Scene[] {
  let state: AnimState = { playing: true, elapsed: 0, motions, speed: 1 }
  let cur = scene
  const out: Scene[] = []
  for (let i = 0; i < steps; i++) {
    const r = advance(cur, state, dtMs)
    cur = r.scene
    state = r.state
    out.push(cur)
  }
  return out
}

/* ───────────────────── تایم‌لاین ───────────────────── */

/**
 * یک «داستان» ساده: چند صحنه با عنوان، که با کلید بعد/قبل مرور می‌شود.
 * برای درس‌نامه‌های گام‌به‌گام آزمایشگاه استفاده می‌شود.
 */
export type Chapter = { title: string; note: string; scene: Scene }

export function chapterAt(chapters: Chapter[], index: number): Chapter | null {
  if (index < 0 || index >= chapters.length) return null
  return chapters[index]
}

/** فهرست عنوان‌ها، برای نوار تایم‌لاین. */
export function chapterTitles(chapters: Chapter[]): string[] {
  return chapters.map((c) => c.title)
}

/** رفتن به فصل بعد، با محدودیت در دو سر. */
export function nextChapter(index: number, total: number): number {
  return Math.min(total - 1, index + 1)
}

/** رفتن به فصل قبل. */
export function prevChapter(index: number): number {
  return Math.max(0, index - 1)
}

/* ───────────────────── مسیر حرکت ───────────────────── */

/**
 * نقطه‌ای که روی یک دایره می‌گردد، برای «نمایش زاویهٔ متغیر».
 * خروجی: نقطه و زاویه بر حسب درجه.
 */
export function orbit(
  center: { x: number; y: number },
  r: number,
  degrees: number,
): { at: { x: number; y: number }; deg: number } {
  const t = (degrees * Math.PI) / 180
  return { at: { x: center.x + r * Math.cos(t), y: center.y + r * Math.sin(t) }, deg: degrees }
}

/** فهرست نقطه‌های مدار، برای کشیدن مسیر. */
export function orbitPath(center: { x: number; y: number }, r: number, steps = 120): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  for (let i = 0; i <= steps; i++) out.push(orbit(center, r, (360 * i) / steps).at)
  return out
}

/** زمان‌بندی نرم برای حرکت بین دو صحنه (۰ تا ۱ → مقدار میانجی). */
export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
}

/** میانجی دو عدد با زمان‌بندی نرم. */
export function lerpEased(a: number, b: number, t: number): number {
  return a + (b - a) * easeInOut(t)
}

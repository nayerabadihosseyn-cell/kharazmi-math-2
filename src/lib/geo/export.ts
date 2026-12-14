/**
 * ─────────────────── برون‌بری و درون‌بری ───────────────────
 * ساخت SVG مستقل از صحنه، برای دانلود و چاپ.
 *
 * چرا SVG و نه PNG؟
 *   SVG برداری است، در Word و چاپ مدرسه بی‌افت می‌شود، حجمش کم است و
 *   با ابزار متن، قابل ویرایش است. تبدیلش به PNG در مرورگر با یک canvas
 *   انجام می‌شود و همان تابع کمکی را هم اینجا داریم.
 * ────────────────────────────────────────────────────────────────
 */

import type { Vec } from './vec'
import type { Entity, Scene } from './scene'
import { evaluateScene } from './scene'
import { screenOf, type Viewport } from './draw'

/* ───────────────────── رنگ ───────────────────── */

/**
 * رنگ‌های SVG مستقل.
 *
 * در خود صفحه از `var(--…)` استفاده می‌کنیم، ولی فایل بیرونی باید
 * رنگ صریح داشته باشد وگرنه در Word سیاه می‌شود. این جدول تنها جای
 * مجاز استفاده از کد رنگ در کل ماژول است.
 */
const INK: Record<string, string> = {
  brand: '#1565c0',
  accent: '#00838f',
  muted: '#616161',
  danger: '#c62828',
  ok: '#2e7d32',
  purple: '#6a1b9a',
  orange: '#ef6c00',
}

function ink(color: string | undefined): string {
  return INK[color ?? 'brand'] ?? INK.brand
}

/* ───────────────────── گزینه‌ها ───────────────────── */

export type ExportOptions = {
  width?: number
  height?: number
  /** رنگ پس‌زمینه؛ `null` یعنی شفاف */
  background?: string | null
  grid?: boolean
  axes?: boolean
  labels?: boolean
  /** عنوان زیر شکل */
  title?: string
  /** جاسازی فونت فارسی به‌صورت نام خانوادگی */
  fontFamily?: string
}

const DEFAULTS: Required<Omit<ExportOptions, 'title'>> = {
  width: 880,
  height: 640,
  background: '#ffffff',
  grid: true,
  axes: true,
  labels: true,
  fontFamily: 'Vazirmatn, Tahoma, sans-serif',
}

/* ───────────────────── ساخت SVG ───────────────────── */

/**
 * ساخت متن SVG از صحنه.
 *
 * عمداً به همان `evaluateScene` تکیه می‌کند که بوم استفاده می‌کند؛
 * اگر خروجی فایل با چیزی که کاربر می‌بیند یکی نباشد، فایل بی‌ارزش است.
 */
export function sceneToSvg(scene: Scene, options: ExportOptions = {}): string {
  const o = { ...DEFAULTS, ...options }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${o.width} ${o.height}" width="${o.width}" height="${o.height}" font-family="${o.fontFamily}">\n${svgBody(scene, options)}\n</svg>`
}

/**
 * محتوای SVG بدون پوشش بیرونی.
 * برای جا دادن در یک `<svg>` تازه (مثل برگهٔ چاپ) لازم است؛ ساختن
 * `svg` تودرتو در HTML نامعتبر است.
 */
export function svgBody(scene: Scene, options: ExportOptions = {}): string {
  const o = { ...DEFAULTS, ...options }
  const ev = evaluateScene(scene)
  const span = 16
  const scale = Math.min(o.width, o.height) / span
  const vp: Viewport = { w: o.width, h: o.height, scale, ox: 0, oy: 0 }
  const parts: string[] = []

  if (o.background) parts.push(`<rect width="${o.width}" height="${o.height}" fill="${o.background}"/>`)

  /* شبکه */
  if (o.grid) {
    const step = 1
    const halfW = o.width / 2 / scale
    const halfH = o.height / 2 / scale
    for (let x = Math.ceil(-halfW / step) * step; x <= halfW; x += step) {
      const s = screenOf(vp, { x, y: 0 })
      parts.push(`<line x1="${r(s.x)}" y1="0" x2="${r(s.x)}" y2="${o.height}" stroke="#e3e8ef" stroke-width="1"/>`)
    }
    for (let y = Math.ceil(-halfH / step) * step; y <= halfH; y += step) {
      const s = screenOf(vp, { x: 0, y })
      parts.push(`<line x1="0" y1="${r(s.y)}" x2="${o.width}" y2="${r(s.y)}" stroke="#e3e8ef" stroke-width="1"/>`)
    }
  }

  /* محور */
  if (o.axes) {
    const origin = screenOf(vp, { x: 0, y: 0 })
    parts.push(
      `<line x1="0" y1="${r(origin.y)}" x2="${o.width}" y2="${r(origin.y)}" stroke="#546e7a" stroke-width="1.4"/>`,
    )
    parts.push(
      `<line x1="${r(origin.x)}" y1="0" x2="${r(origin.x)}" y2="${o.height}" stroke="#546e7a" stroke-width="1.4"/>`,
    )
  }

  /* اشیا */
  for (const obj of ev.objects) {
    if (obj.style?.hidden) continue
    const color = ink(obj.style?.color)
    for (const path of obj.path) {
      if (path.length < 2) continue
      const d = path
        .map((p, i) => {
          const s = screenOf(vp, p)
          return `${i === 0 ? 'M' : 'L'}${r(s.x)},${r(s.y)}`
        })
        .join(' ')
      const closed = obj.spec.kind === 'polygon' || obj.spec.kind === 'circle' || obj.spec.kind === 'ellipse'
      parts.push(
        `<path d="${d}${closed ? ' Z' : ''}" fill="${closed && obj.spec.kind === 'polygon' ? color : 'none'}" fill-opacity="${closed && obj.spec.kind === 'polygon' ? 0.09 : 0}" stroke="${color}" stroke-width="${obj.style?.thickness ?? 2.2}" stroke-linejoin="round" stroke-linecap="round"${obj.style?.dashed ? ' stroke-dasharray="8 6"' : ''}/>`,
      )
    }
    if (o.labels && obj.value) {
      const at = screenOf(vp, obj.path[0]?.[0] ?? { x: 0, y: 0 })
      parts.push(
        `<text x="${r(at.x)}" y="${r(at.y - 9)}" font-size="11" font-weight="bold" fill="${color}" text-anchor="middle">${escapeXml(obj.value)}</text>`,
      )
    }
  }

  /* نقطه‌ها */
  for (const [id, p] of Object.entries(ev.points)) {
    const ent = scene.entities.find((e) => e.id === id)
    if (ent?.style?.hidden) continue
    const s = screenOf(vp, p.at)
    const color = ink(ent?.style?.color ?? (p.free ? 'brand' : 'orange'))
    parts.push(
      `<circle cx="${r(s.x)}" cy="${r(s.y)}" r="4.5" fill="${p.free ? color : '#ffffff'}" stroke="${color}" stroke-width="2.2"/>`,
    )
    if (o.labels) {
      parts.push(
        `<text x="${r(s.x + 8)}" y="${r(s.y - 8)}" font-size="13" font-weight="bold" fill="#1f2933">${escapeXml(p.label)}</text>`,
      )
    }
  }

  if (options.title) {
    parts.push(
      `<text x="${o.width / 2}" y="${o.height - 14}" font-size="13" fill="#616161" text-anchor="middle">${escapeXml(options.title)}</text>`,
    )
  }

  return parts.join('\n')
}

function r(x: number): string {
  return (Math.round(x * 100) / 100).toString()
}

/** فرار دادن کاراکترهای XML در متن برچسب. */
export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/* ───────────────────── دانلود در مرورگر ───────────────────── */

/** نام فایل امن، با پسوند. */
export function safeFileName(base: string, ext: string): string {
  const clean = base
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 60)
  return `${clean || 'shape'}.${ext}`
}

/** دانلود متن به‌عنوان فایل، در مرورگر. */
export function downloadText(text: string, filename: string, mime = 'image/svg+xml'): void {
  if (typeof document === 'undefined') return
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  /* در Safari باید کمی صبر کنیم، وگرنه دانلود لغو می‌شود */
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/** دانلود SVG صحنه. */
export function downloadSvg(scene: Scene, filename = 'shape.svg', options: ExportOptions = {}): void {
  downloadText(sceneToSvg(scene, options), safeFileName(filename.replace(/\.svg$/, ''), 'svg'))
}

/**
 * رهگیری مسیر رسم برای خروجی SVG دستی.
 * (برای وقتی که کاربر فقط «آنچه می‌بیند» را می‌خواهد، نه کل صحنه.)
 */
export type DrawRecord = { kind: 'line' | 'circle'; path: Vec[]; color?: string; width?: number }

export function recordsToSvg(records: DrawRecord[], width = 400, height = 300): string {
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
  ]
  for (const rec of records) {
    if (rec.kind === 'circle') {
      const c = rec.path[0]
      if (!c) continue
      parts.push(
        `<circle cx="${r(c.x)}" cy="${r(c.y)}" r="${r(rec.path[1]?.x ?? 10)}" fill="none" stroke="${ink(rec.color)}" stroke-width="${rec.width ?? 2}"/>`,
      )
      continue
    }
    const d = rec.path.map((p, i) => `${i === 0 ? 'M' : 'L'}${r(p.x)},${r(p.y)}`).join(' ')
    parts.push(
      `<path d="${d}" fill="none" stroke="${ink(rec.color)}" stroke-width="${rec.width ?? 2}" stroke-linecap="round"/>`,
    )
  }
  parts.push('</svg>')
  return parts.join('\n')
}

/* ───────────────────── گزارش متنی ───────────────────── */

/**
 * گزارش متنی صحنه: برای کپی کردن در کلاس یا دفتر.
 * فهرست اشیا با تعریف و مقدار، بدون هیچ نشانهٔ فنی.
 */
export function sceneToText(scene: Scene, title = 'شکل'): string {
  const ev = evaluateScene(scene)
  const lines: string[] = [title, '─'.repeat(24)]
  for (const e of scene.entities) {
    if (ev.errors[e.id]) {
      lines.push(`${e.label}: ساخته نشد`)
      continue
    }
    const p = ev.points[e.id]
    if (p) {
      lines.push(`${e.label} = (${num(p.at.x)}، ${num(p.at.y)})`)
      continue
    }
    const obj = ev.objects.find((o) => o.id === e.id)
    lines.push(`${e.label}: ${obj?.value ?? e.definition ?? '—'}`)
  }
  return lines.join('\n')
}

function num(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString('fa-IR', { maximumFractionDigits: 2 })
}

/**
 * ساخت درون‌بری (import) از SVG خودمان.
 * فقط دادهٔ صحنه معنا دارد؛ SVG ورودی از بیرون پذیرفته نمی‌شود تا
 * هیچ محتوای ناشناسی به صفحه راه نیابد.
 */
export function describeUnsupported(_svg: string): string {
  return 'این ابزار فقط شکل‌های ذخیره‌شدهٔ خود کارگاه را می‌خواند؛ SVG ورودی پذیرفته نمی‌شود.'
}

/** فهرست شیءها برای کپی در پنل، با نوعشان. */
export function entityKinds(scene: Scene): { label: string; kind: string }[] {
  const ev = evaluateScene(scene)
  return scene.entities.map((e: Entity) => {
    const obj = ev.objects.find((o) => o.id === e.id)
    return { label: e.label, kind: obj ? String(obj.kind) : e.point ? 'نقطه' : '—' }
  })
}

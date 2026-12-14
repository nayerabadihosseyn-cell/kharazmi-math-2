/**
 * ─────────────────── مفسر دستور هندسی ───────────────────
 * دانش‌آموز شکل را با متن می‌خواهد:
 *
 *   مثلث A B C
 *   نیمساز A به BC
 *   عمود از A به BC
 *   وسط BC را M بنام
 *   دایره O با شعاع 60
 *   وتر A B روی دایره O
 *
 * این فایل متن را به شکل (`Figure`) تبدیل می‌کند. قاعده‌های ثابت:
 *
 *   • هیچ `eval` و هیچ اجرای کد تولیدشده وجود ندارد؛ فقط یک گرامر
 *     دستی و بسته با چند الگوی مشخص.
 *   • خروجی همان نوع `Figure` است که کل سایت استفاده می‌کند، پس
 *     بازبین `npm run figcheck` روی خروجی هم اجرا می‌شود.
 *   • هر دستور ناشناخته با پیام فارسی برگردانده می‌شود، نه با سکوت.
 *   • نقاط با نام آزاد ساخته می‌شوند و مختصاتشان از یک چیدمان دایره‌ای
 *     ساده می‌آید، تا شکل همیشه معتبر و داخل تخته بماند.
 * ─────────────────────────────────────────────────────────
 */

import type { Figure, FigureShape, Point } from '../data/types'

export type ParseResult = {
  figure: Figure
  /** خط‌هایی که فهمیده شد — برای نمایش «چه چیزی رسم شد» */
  understood: string[]
  /** خط‌هایی که فهمیده نشد، با دلیل */
  errors: { line: number; text: string; message: string }[]
  /** نام نقطه‌ها به مختصات، برای توسعهٔ بعدی */
  points: Record<string, Point>
}

const BOARD = { width: 320, height: 220 }
const MARGIN = 26
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** ارقام فارسی را به لاتین برمی‌گرداند تا تحلیل عددی ساده بماند. */
function latinDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

/**
 * مختصات پیش‌فرض یک نقطهٔ تازه.
 * نقطه‌ها به ترتیب روی یک بیضی داخل تخته می‌نشینند؛ اولین نقطه بالا،
 * بعدی‌ها ساعت‌گرد. ساده، ولی همیشه معتبر و بدون برخورد.
 */
function placeNewPoint(index: number): Point {
  const cx = BOARD.width / 2
  const cy = BOARD.height / 2 + 6
  const rx = (BOARD.width - 2 * MARGIN) / 2
  const ry = (BOARD.height - 2 * MARGIN) / 2
  if (index === 0) return { x: cx, y: cy - ry }
  const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(3, index + 3)
  return { x: Math.round(cx + rx * Math.cos(angle)), y: Math.round(cy + ry * Math.sin(angle)) }
}

export function parseGeometry(source: string): ParseResult {
  const shapes: FigureShape[] = []
  const points: Record<string, Point> = {}
  const understood: string[] = []
  const errors: ParseResult['errors'] = []

  const ensure = (name: string): Point => {
    if (!points[name]) points[name] = placeNewPoint(Object.keys(points).length)
    return points[name]
  }

  const segment = (a: string, b: string, dashed = false, tone?: FigureShape extends { tone?: infer T } ? T : never) => {
    const pa = ensure(a)
    const pb = ensure(b)
    shapes.push({ kind: 'segment', from: pa, to: pb, dashed, tone })
  }

  const lines = source.split('\n')
  lines.forEach((raw, i) => {
    const text = raw.trim()
    if (!text || text.startsWith('#')) return
    const line = latinDigits(text)
    const ok = (msg: string) => understood.push(msg)

    /* مثلث A B C  |  مثلث ABC */
    let m = /^مثلث\s+([A-Z])\s*([A-Z])\s*([A-Z])$/.exec(line.replace(/\s+/g, ' '))
    if (!m) m = /^مثلث\s+([A-Z])([A-Z])([A-Z])$/.exec(line.replace(/\s+/g, ''))
    if (m) {
      const [, a, b, c] = m
      segment(a, b)
      segment(b, c)
      segment(c, a)
      ok(`مثلث ${a}${b}${c} رسم شد.`)
      return
    }

    /* چهارضلعی/مستطیل A B C D */
    m = /^(?:چهارضلعی|مربع|مستطیل)\s+([A-Z])\s*([A-Z])\s*([A-Z])\s*([A-Z])$/.exec(line.replace(/\s+/g, ' '))
    if (m) {
      const [, a, b, c, d] = m
      segment(a, b)
      segment(b, c)
      segment(c, d)
      segment(d, a)
      ok(`چهارضلعی ${a}${b}${c}${d} رسم شد.`)
      return
    }

    /* نیمساز A به BC — از رأس A به وسط BC، خط‌چین */
    m = /^نیمساز\s+([A-Z])\s*(?:به|روی)\s*([A-Z])\s*([A-Z])$/.exec(line)
    if (m) {
      const [, apex, b, c] = m
      const pb = ensure(b)
      const pc = ensure(c)
      const mid = { x: (pb.x + pc.x) / 2, y: (pb.y + pc.y) / 2 }
      shapes.push({ kind: 'segment', from: ensure(apex), to: mid, dashed: true, tone: 'accent' })
      shapes.push({ kind: 'point', at: mid })
      ok(`نیمساز از ${apex} به وسط ${b}${c} رسم شد (خط‌چین).`)
      return
    }

    /* عمود از A به BC — ارتفاع، با علامت قائمه */
    m = /^عمود\s+از\s+([A-Z])\s+(?:به|بر)\s+([A-Z])\s*([A-Z])$/.exec(line)
    if (m) {
      const [, apex, b, c] = m
      const pa = ensure(apex)
      const pb = ensure(b)
      const pc = ensure(c)
      // پای عمود: تصویر A روی خط BC
      const dx = pc.x - pb.x
      const dy = pc.y - pb.y
      const len2 = dx * dx + dy * dy || 1
      const t = ((pa.x - pb.x) * dx + (pa.y - pb.y) * dy) / len2
      const foot = { x: pb.x + t * dx, y: pb.y + t * dy }
      shapes.push({ kind: 'segment', from: pa, to: foot, dashed: true, tone: 'accent' })
      shapes.push({ kind: 'right-angle', at: foot, arm1: pa, arm2: pc.x === foot.x && pc.y === foot.y ? pb : pc })
      shapes.push({ kind: 'point', at: foot })
      ok(`ارتفاع از ${apex} بر ${b}${c} رسم شد.`)
      return
    }

    /* وسط BC را M بنام */
    m = /^وسط\s+([A-Z])\s*([A-Z])\s+را\s+([A-Z][′']?)\s+بنام$/.exec(line)
    if (m) {
      const [, b, c, name] = m
      const pb = ensure(b)
      const pc = ensure(c)
      const mid = { x: (pb.x + pc.x) / 2, y: (pb.y + pc.y) / 2 }
      points[name] = mid
      shapes.push({ kind: 'point', at: mid })
      ok(`وسط ${b}${c} نقطهٔ ${name} نام گرفت.`)
      return
    }

    /* دایره O با شعاع 60 */
    m = /^دایره\s+([A-Z])\s+با\s+شعاع\s+(\d{1,3})$/.exec(line)
    if (m) {
      const [, name, r] = m
      const radius = Math.min(Number(r), Math.floor(Math.min(BOARD.width, BOARD.height) / 2 - MARGIN))
      const center = points[name] ?? { x: BOARD.width / 2, y: BOARD.height / 2 }
      points[name] = center
      shapes.push({ kind: 'circle', center, radius })
      shapes.push({ kind: 'point', at: center })
      ok(`دایره به مرکز ${name} و شعاع ${radius} رسم شد.`)
      return
    }

    /* پاره‌خط AB */
    m = /^پاره\s*خط\s+([A-Z])\s*([A-Z])$/.exec(line.replace(/\s+/g, ' '))
    if (m) {
      const [, a, b] = m
      segment(a, b)
      ok(`پاره‌خط ${a}${b} رسم شد.`)
      return
    }

    /* نقطه A */
    m = /^نقطه\s+([A-Z][′']?)$/.exec(line)
    if (m) {
      const [, a] = m
      shapes.push({ kind: 'point', at: ensure(a) })
      ok(`نقطهٔ ${a} گذاشته شد.`)
      return
    }

    /* تیک برابری AB */
    m = /^تیک\s+([A-Z])\s*([A-Z])$/.exec(line.replace(/\s+/g, ' '))
    if (m) {
      const [, a, b] = m
      shapes.push({ kind: 'tick', from: ensure(a), to: ensure(b), count: 1 })
      ok(`علامت برابری روی ${a}${b} گذاشته شد.`)
      return
    }

    /* کمان زاویه در A بین B و C */
    m = /^زاویه\s+در\s+([A-Z])\s+بین\s+([A-Z])\s+و\s+([A-Z])$/.exec(line)
    if (m) {
      const [, at, a1, a2] = m
      shapes.push({ kind: 'angle-mark', at: ensure(at), from: ensure(a1), to: ensure(a2), count: 1 })
      ok(`کمان زاویه در ${at} رسم شد.`)
      return
    }

    errors.push({
      line: i + 1,
      text,
      message:
        'این دستور را نمی‌شناسم. راهنمای دستورها را ببین (مثلث، عمود، نیمساز، وسط، دایره، پاره‌خط، نقطه، تیک، زاویه).',
    })
  })

  /* برچسب هر نقطه، به‌جز مرکز دایره */
  for (const [name, at] of Object.entries(points)) {
    shapes.push({ kind: 'label', at, text: name, dx: 10, dy: -8 })
  }

  const figure: Figure = {
    alt: understood.length ? understood.join(' ') : 'شکل خالی',
    shapes,
  }
  return { figure, understood, errors, points }
}

/** متن راهنمای دستورها، برای صفحهٔ آزمایشگاه. */
export const SCRIPT_HELP: { syntax: string; meaning: string }[] = [
  { syntax: 'مثلث A B C', meaning: 'مثلث با سه رأس A و B و C' },
  { syntax: 'چهارضلعی A B C D', meaning: 'مربع/مستطیل/چهارضلعی با چهار رأس' },
  { syntax: 'پاره‌خط A B', meaning: 'پاره‌خط بین دو نقطه' },
  { syntax: 'نقطه A', meaning: 'گذاشتن نقطهٔ تنها' },
  { syntax: 'وسط B C را M بنام', meaning: 'نقطهٔ وسط دو نقطه را M نام‌گذاری می‌کند' },
  { syntax: 'عمود از A به B C', meaning: 'ارتفاع از A بر ضلع BC، با علامت قائمه' },
  { syntax: 'نیمساز A به B C', meaning: 'خط از رأس A به وسط ضلع BC (خط‌چین)' },
  { syntax: 'دایره O با شعاع 60', meaning: 'دایره به مرکز O و شعاع داده‌شده (حداکثر ۸۴)' },
  { syntax: 'تیک A B', meaning: 'علامت برابری روی پاره‌خط AB' },
  { syntax: 'زاویه در A بین B و C', meaning: 'کمان زاویه در رأس A' },
]

/** نمونه‌های آمادهٔ آزمایشگاه. */
export const LAB_PRESETS: { title: string; topic: string; script: string }[] = [
  {
    title: 'نیمساز در مثلث متساوی‌الساقین',
    topic: 'هم‌نهشتی',
    script: 'مثلث A B C\nوسط B C را D بنام\nپاره خط A D\nتیک A B\nتیک A C\nتیک B D\nتیک D C',
  },
  {
    title: 'ارتفاع و زاویهٔ قائمه',
    topic: 'اثبات',
    script: 'مثلث A B C\nعمود از A به B C',
  },
  {
    title: 'دایره و وتر',
    topic: 'حل مسئله',
    script: 'دایره O با شعاع 80\nنقطه A\nنقطه B\nپاره خط A B\nپاره خط O A\nپاره خط O B',
  },
  {
    title: 'قضیهٔ تالس روی دایره',
    topic: 'دایره',
    script: 'دایره O با شعاع 78\nمثلث A B C',
  },
]

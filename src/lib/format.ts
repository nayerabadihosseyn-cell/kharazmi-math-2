const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** اعداد لاتین را به فارسی تبدیل می‌کند (برای نمایش). */
export function toFa(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA[Number(d)])
}

/** ارقام فارسی/عربی را به لاتین برمی‌گرداند (برای مقایسه و محاسبه). */
export function toEn(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, '')
    .replace(/[−–—]/g, '-')
    .trim()
}

/** نرمال‌سازی پاسخ متنی: ارقام لاتین، حذف فاصله و ویرگول اضافی */
export function normalizeAnswer(input: string): string {
  return toEn(input)
    .replace(/[،,]/g, '')
    .replace(/\s+/g, '')
    .replace(/[×xX*]/g, '*')
    .toLowerCase()
}

export function numberFa(n: number, digits = 0): string {
  const fixed = Number.isFinite(n) ? n.toFixed(digits) : '—'
  const [i, d] = fixed.split('.')
  const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')
  return toFa(d === undefined ? grouped : `${grouped}.${d}`)
}

export function percentFa(n: number): string {
  return `${toFa(Math.round(n))}٪`
}

export function faDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(ts))
  } catch {
    return new Date(ts).toLocaleDateString()
  }
}

export function faDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(ts))
  } catch {
    return new Date(ts).toLocaleString()
  }
}

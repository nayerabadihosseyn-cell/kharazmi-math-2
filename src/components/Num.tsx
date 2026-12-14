const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** ارقام لاتین → فارسی، برای متن. */
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA[Number(d)])
}

/** ارقام فارسی/عربی → لاتین، برای محاسبه و مقایسه. */
export function toEnDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

/** نمایش عدد در متن فارسی — همیشه ارقام فارسی، با جداکنندهٔ هزارگان. */
export function Num({ value, digits = 0, grouped = true }: { value: number; digits?: number; grouped?: boolean }) {
  if (!Number.isFinite(value)) return <span>—</span>
  const fixed = value.toFixed(digits)
  const [int, dec] = fixed.split('.')
  const out = grouped ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '٬') : int
  return <span className="num-fa">{toFaDigits(dec === undefined ? out : `${out}.${dec}`)}</span>
}

/** فرمول یا عبارت — ارقام لاتین، جهت مستقل (LTR).
 *  نام Formula است تا با Math استاندارد جاوااسکریپت اشتباه نشود. */
export function Formula({ children }: { children: React.ReactNode }) {
  return <span className="math">{children}</span>
}

/** درصد فارسی */
export function Percent({ value }: { value: number }) {
  return <span className="num-fa">{toFaDigits(Math.round(value))}٪</span>
}

/** تبدیل تاریخ میلادی به شمسی کوتاه */
export function faDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(ts))
  } catch {
    return new Date(ts).toLocaleDateString()
  }
}

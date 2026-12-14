/**
 * ───────────────────────── نمودار ون ─────────────────────────
 * SVG دستی، بدون کتابخانه. رنگ‌ها از توکن‌های پروژه می‌آیند تا
 * پوستهٔ تیره خودکار کار کند.
 *
 * onlyA / both / onlyB — اعضای هر ناحیه به‌صورت متن (مثلاً «۲، ۴»).
 * اگر ناحیه‌ای خالی بماند، برچسب آن نمایش داده نمی‌شود.
 * ─────────────────────────────────────────────────────────────────
 */
type Props = {
  labelA?: string
  labelB?: string
  onlyA?: string
  both?: string
  onlyB?: string
  /** عنوان برای صفحه‌خوان */
  caption: string
}

export function VennDiagram({ labelA = 'A', labelB = 'B', onlyA, both, onlyB, caption }: Props) {
  return (
    <figure className="venn">
      <svg viewBox="0 0 320 180" role="img" aria-label={caption}>
        <defs>
          <clipPath id="venn-clip-a">
            <circle cx="125" cy="90" r="62" />
          </clipPath>
        </defs>

        <circle cx="125" cy="90" r="62" fill="var(--brand-50)" stroke="var(--brand-600)" strokeWidth="2" />
        <circle
          cx="195"
          cy="90"
          r="62"
          fill="var(--surface-sunken)"
          fillOpacity="0.65"
          stroke="var(--accent-600)"
          strokeWidth="2"
        />
        {/* ناحیهٔ مشترک با کلیپ، تا رنگ اشتراک جدا دیده شود */}
        <circle cx="195" cy="90" r="62" fill="var(--brand-200)" clipPath="url(#venn-clip-a)" />

        <text x="66" y="34" className="venn__label" textAnchor="middle">
          {labelA}
        </text>
        <text x="254" y="34" className="venn__label" textAnchor="middle">
          {labelB}
        </text>

        {onlyA && (
          <text x="92" y="96" className="venn__item" textAnchor="middle">
            {onlyA}
          </text>
        )}
        {both && (
          <text x="160" y="96" className="venn__item" textAnchor="middle">
            {both}
          </text>
        )}
        {onlyB && (
          <text x="228" y="96" className="venn__item" textAnchor="middle">
            {onlyB}
          </text>
        )}
      </svg>
      <figcaption className="venn__caption">{caption}</figcaption>
    </figure>
  )
}

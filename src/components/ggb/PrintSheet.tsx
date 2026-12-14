import type { Scene } from '../../lib/geo/scene'
import { evaluateScene } from '../../lib/geo/scene'
import { svgBody } from '../../lib/geo/export'
import { describeTriangle, fmtNum } from '../../lib/geo/measure'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── برگهٔ چاپ ───────────────────
 * شکل + فهرست اشیا + اندازه‌های اصلی، برای پرینت در کلاس.
 *
 * چرا SVG و نه بوم؟ چون بوم به اندازهٔ پنجره وابسته است، ولی برگهٔ چاپ
 * باید همیشه یکدست باشد. پس همان مولد SVG را می‌گیریم که برای دانلود
 * استفاده می‌شود — یک منبع حقیقت برای همهٔ خروجی‌ها.
 *
 * در چاپ، رنگ‌ها صریح‌اند و پس‌زمینه سفید است.
 */
export function PrintSheet({ scene, title }: { scene: Scene; title: string }) {
  const ev = evaluateScene(scene)
  const points = Object.entries(ev.points).filter(([, p]) => !p.missing)
  /* محتوای SVG بدون پوشش بیرونی، تا بتوان داخل یک svg بزرگ‌تر جا داد */
  const body = svgBody(scene, { width: 640, height: 440, title })

  const triangle = points.length >= 3 ? describeTriangle(points[0][1].at, points[1][1].at, points[2][1].at) : null

  return (
    <div className="ggb-print">
      <header className="ggb-print__head">
        <h2>{title}</h2>
        <p>ریاضی‌یار نهم — آزمایشگاه هندسه</p>
      </header>

      <svg
        className="ggb-print__figure"
        viewBox="0 0 640 440"
        role="img"
        aria-label={`شکل ${title}`}
        /* محتوا از مولد خودمان می‌آید و همهٔ متن‌ها فرار داده شده‌اند */
        dangerouslySetInnerHTML={{ __html: body }}
      />

      <section className="ggb-print__rows">
        <h3>اشیای شکل</h3>
        <ul>
          {scene.entities.map((e) => {
            const p = ev.points[e.id]
            const obj = ev.objects.find((o) => o.id === e.id)
            return (
              <li key={e.id}>
                <span className="ggb-print__name math">{e.label}</span>
                <span>
                  {ev.errors[e.id]
                    ? 'ساخته نشد'
                    : p
                      ? `(${fmtNum(p.at.x)}، ${fmtNum(p.at.y)})`
                      : (obj?.value ?? e.definition ?? '—')}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {triangle && (
        <p className="ggb-print__note">
          مثلث ABC: {triangle} · {toFaDigits(points.length)} نقطه · {toFaDigits(ev.objects.length)} شیء
        </p>
      )}

      <footer className="ggb-print__foot">
        <span>نام: ...............................</span>
        <span>تاریخ: ...............................</span>
      </footer>
    </div>
  )
}

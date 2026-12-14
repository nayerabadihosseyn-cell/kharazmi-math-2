import { useMemo, useState } from 'react'
import {
  claimsOf,
  constructAngleBisector,
  constructCircumcircle,
  constructDivideSegment,
  constructEquilateral,
  constructIncircle,
  constructPerpendicularBisector,
  constructTangents,
  type Step,
} from '../../lib/geo/ruler'
import { ScenePreview } from './ScenePreview'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل ساخت گام‌به‌گام ───────────────────
 * ساخت‌های کلاسیک خط‌کش و پرگار با *دلیل* هر گام.
 *
 * این پنل عمداً از بوم جدا است: ساخت را با مختصات نمونه نشان می‌دهد و
 * کاربر می‌تواند گام‌ها را یکی‌یکی ببیند. هدف، یاد دادن *روش* است، نه
 * صرفاً ساختن نتیجه — که همان کاری است که در کلاس با خط‌کش و پرگار
 * انجام می‌شود.
 */

type Construction = {
  id: string
  title: string
  why: string
  steps: Step[]
}

const SAMPLES: { id: string; title: string; run: () => Step[] }[] = [
  {
    id: 'perpendicularBisector',
    title: 'عمودمنصف',
    run: () => constructPerpendicularBisector({ x: -3, y: -1 }, { x: 3, y: -1 }),
  },
  {
    id: 'angleBisector',
    title: 'نیمساز زاویه',
    run: () => constructAngleBisector({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 2.4, y: 3 }),
  },
  {
    id: 'equilateral',
    title: 'مثلث متساوی‌الاضلاع',
    run: () => constructEquilateral({ x: -3, y: -2 }, { x: 3, y: -2 }),
  },
  {
    id: 'circumcircle',
    title: 'دایرهٔ محیطی',
    run: () => constructCircumcircle({ x: -3, y: -2 }, { x: 3, y: -2 }, { x: 0, y: 3 }),
  },
  {
    id: 'incircle',
    title: 'دایرهٔ محاطی',
    run: () => constructIncircle({ x: -3, y: -2 }, { x: 3, y: -2 }, { x: 0, y: 3 }),
  },
  {
    id: 'tangents',
    title: 'مماس از نقطهٔ بیرونی',
    run: () => constructTangents({ x: 5, y: 0 }, { x: 0, y: 0 }, 3),
  },
  {
    id: 'divide',
    title: 'تقسیم پاره به n قسمت',
    run: () => constructDivideSegment({ x: -4, y: -2 }, { x: 4, y: -2 }, 5),
  },
]

export function ConstructionPanel() {
  const [pick, setPick] = useState(0)
  const [upto, setUpto] = useState(99)
  const constructions = useMemo<Construction[]>(
    () => SAMPLES.map((s) => ({ id: s.id, title: s.title, why: claimsOf(s.id).join(' · '), steps: s.run() })),
    [],
  )
  const current = constructions[pick]
  const shown = current.steps.slice(0, upto)
  const allPoints = shown.flatMap((s) => s.points)
  const allCurves = shown.flatMap((s) => s.curves)

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>ساخت گام‌به‌گام</h2>
        <span className="text-xs text-muted">{toFaDigits(current.steps.length)} گام</span>
      </div>

      <div className="ggb-chiprow" role="group" aria-label="نوع ساخت">
        {constructions.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className={`ggb-mini${i === pick ? ' ggb-mini--on' : ''}`}
            aria-pressed={i === pick}
            onClick={() => {
              setPick(i)
              setUpto(99)
            }}
          >
            {c.title}
          </button>
        ))}
      </div>

      <ScenePreview
        points={allPoints}
        curves={allCurves}
        height={210}
        caption={`${current.title} — ${toFaDigits(shown.length)} از ${toFaDigits(current.steps.length)} گام`}
      />

      <ol className="ggb-steps">
        {current.steps.map((s, i) => (
          <li key={s.title + i} className={i < shown.length ? 'ggb-step ggb-step--on' : 'ggb-step'}>
            <button
              type="button"
              className="ggb-step__btn"
              onClick={() => setUpto(i + 1)}
              aria-label={`گام ${i + 1}: ${s.title}`}
            >
              <span className="ggb-step__num">{toFaDigits(i + 1)}</span>
              <span>
                <span className="ggb-step__title">{s.title}</span>
                <span className="ggb-step__detail">{s.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      {current.why && (
        <p className="ggb-step__why">
          <strong>چرا درست است؟</strong> {current.why}
        </p>
      )}
    </div>
  )
}

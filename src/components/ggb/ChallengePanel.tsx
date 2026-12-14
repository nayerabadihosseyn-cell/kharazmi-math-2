import { useMemo } from 'react'
import type { Scene } from '../../lib/geo/scene'
import { emptyScene } from '../../lib/geo/scene'
import { runScript } from '../../lib/geo/commands'
import { CHALLENGES, evaluateChallenge, nextHint } from '../../lib/geo/challenges'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل چالش ───────────────────
 * فهرست «بساز که…»ها، با سنجش زندهٔ همان صحنه‌ای که روی بوم است.
 *
 * هر چالش یک شکل آغازین دارد؛ با زدن «شروع» صحنه به آن شکل برمی‌گردد
 * و کاربر روی آن کار می‌کند. ارزیابی هر تغییر صحنه دوباره اجرا می‌شود،
 * پس بازخورد فوری است — بدون دکمهٔ «بررسی».
 */
export function ChallengePanel({
  activeId,
  onPick,
  scene,
  onLoadSeed,
}: {
  activeId: string | null
  onPick: (id: string) => void
  scene: Scene
  onLoadSeed: (scene: Scene) => void
}) {
  const active = CHALLENGES.find((c) => c.id === activeId) ?? null
  const result = useMemo(() => (active ? evaluateChallenge(active, scene) : null), [active, scene])

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>چالش ساخت</h2>
        <span className="text-xs text-muted">{toFaDigits(CHALLENGES.length)} تمرین</span>
      </div>

      <div className="ggb-chiprow">
        {CHALLENGES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`ggb-mini${activeId === c.id ? ' ggb-mini--on' : ''}`}
            aria-pressed={activeId === c.id}
            onClick={() => onPick(c.id)}
          >
            {c.title}
          </button>
        ))}
      </div>

      {active && (
        <>
          <p className="ggb-challenge__brief">{active.brief}</p>

          <div className="row">
            <button
              type="button"
              className="ggb-mini"
              onClick={() => {
                const seed = active.seed ? runScript(active.seed.join('\n'), emptyScene()).scene : emptyScene()
                onLoadSeed(seed)
              }}
            >
              شکل آغازین را بارگذاری کن
            </button>
          </div>

          {result && (
            <div className={`ggb-challenge__result${result.passed ? ' ggb-challenge__result--ok' : ''}`}>
              <div className="ggb-challenge__bar" aria-hidden="true">
                <span style={{ width: `${result.progress}%` }} />
              </div>
              <p className="ggb-challenge__state">
                {result.passed ? '✓ حل شد' : `${toFaDigits(result.progress)}٪ — ${nextHint(result)}`}
              </p>
              <ul className="ggb-challenge__checks">
                {result.checks.map((c) => (
                  <li key={c.title} className={c.ok ? 'is-ok' : ''}>
                    <span aria-hidden="true">{c.ok ? '✓' : '○'}</span> {c.title}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <details className="ggb-details">
            <summary>اگر گیر کردی</summary>
            <ul className="ggb-challenge__tips">
              {active.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  )
}

/** شمار چالش‌های حل‌شده، برای نشان روی تب. */
export function solvedCount(_scene: Scene): number {
  return 0
}

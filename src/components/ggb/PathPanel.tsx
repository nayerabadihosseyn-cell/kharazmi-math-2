import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { Scene } from '../../lib/geo/scene'
import {
  LEARNING_PATH,
  nextStage,
  prerequisitesOf,
  probeStage,
  stageById,
  statusOf,
  summarizePath,
  type PathProgress,
  type PathStage,
} from '../../lib/geo/learning'
import { TOPIC_LABEL } from '../../data/types'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل مسیر یادگیری ───────────────────
 * چالش‌های کارگاه را به مبحث‌های درس‌نامه وصل می‌کند و نشان می‌دهد
 * کدام ایستگاه حل شده، کدام باز است و کدام منتظر پیش‌نیاز است.
 *
 * چرا ایستگاه و نه فهرست چالش؟
 *   کاربر باید بداند «الان کجا هستم» و «قدم بعدی چیست». فهرست چالش
 *   این را نمی‌گوید؛ ترتیب و قفل پیش‌نیاز می‌گوید.
 */
export function PathPanel({
  progress,
  scene,
  onPickStage,
  onResetStage,
}: {
  progress: PathProgress
  scene: Scene
  onPickStage: (stage: PathStage) => void
  onResetStage: (stage: PathStage) => void
}) {
  const summary = useMemo(() => summarizePath(progress), [progress])
  const next = useMemo(() => nextStage(progress), [progress])

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>مسیر یادگیری</h2>
        <span className="text-xs text-muted">
          {toFaDigits(summary.solved)} از {toFaDigits(summary.total)} ایستگاه
        </span>
      </div>

      <div className="ggb-pathbar" aria-hidden="true">
        <span style={{ width: `${summary.percent}%` }} />
      </div>

      {next ? (
        <div className="ggb-pathnext">
          <p className="ggb-pathnext__title">
            قدم بعدی: ایستگاه {toFaDigits(next.order)} — {next.title}
          </p>
          <p className="text-xs text-muted">{next.goal}</p>
          {statusOf(next, progress) === 'locked' && next.needs && (
            <p className="ggb-pathnext__lock">اول باید «{stageById(next.needs)?.title ?? next.needs}» را حل کنی.</p>
          )}
          <div className="row">
            <button type="button" className="ggb-mini ggb-mini--primary" onClick={() => onPickStage(next)}>
              رفتن به این ایستگاه
            </button>
            <Link className="ggb-mini" to={`/learn/${next.topic}`} id="ggb-path-lesson">
              مرور درس‌نامه
            </Link>
          </div>
        </div>
      ) : (
        <p className="ggb-pathnext__title">همهٔ ایستگاه‌ها حل شد — می‌توانی دوباره از اول امتحان کنی.</p>
      )}

      {summary.inProgress.length > 0 && (
        <div className="ggb-pathprogress">
          <p className="ggb-panel__sub">در جریان</p>
          <ul>
            {summary.inProgress.map(({ stage, best }) => (
              <li key={stage.id}>
                <span>{stage.title}</span>
                <span className="text-xs text-muted">{toFaDigits(best)}٪</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ol className="ggb-pathlist">
        {LEARNING_PATH.map((s) => {
          const st = statusOf(s, progress)
          const probe = st !== 'locked' ? probeStage(s, scene) : null
          const prereq = prerequisitesOf(s.id)
          return (
            <li key={s.id} className={`ggb-pathitem ggb-pathitem--${st}`}>
              <div className="ggb-pathitem__head">
                <span className="ggb-pathitem__mark" aria-hidden="true">
                  {st === 'solved' ? '✓' : st === 'open' ? '○' : '🔒'}
                </span>
                <span className="ggb-pathitem__order">{toFaDigits(s.order)}</span>
                <span className="ggb-pathitem__title">{s.title}</span>
                <span className={`ggb-pathitem__badge ggb-pathitem__badge--${st}`}>
                  {st === 'solved' ? 'حل شد' : st === 'open' ? 'باز' : 'قفل'}
                </span>
              </div>
              <p className="ggb-pathitem__goal">{s.goal}</p>
              <p className="ggb-pathitem__meta">
                مبحث: {TOPIC_LABEL[s.topic]}
                {prereq.length > 0 && <> · پیش‌نیاز: {prereq.map((id) => stageById(id)?.title ?? id).join(' ← ')}</>}
              </p>
              {s.link && <p className="ggb-pathitem__link">{s.link}</p>}
              {probe && probe.percent > 0 && !probe.passed && (
                <p className="ggb-pathitem__probe">
                  الان روی بوم: {toFaDigits(probe.percent)}٪ — {probe.hint}
                </p>
              )}
              <div className="row">
                <button type="button" className="ggb-mini" disabled={st === 'locked'} onClick={() => onPickStage(s)}>
                  {st === 'solved' ? 'دوباره بساز' : 'بدون شکل آغازین'}
                </button>
                <Link className="ggb-mini" to={`/learn/${s.topic}`}>
                  درس‌نامه
                </Link>
                <button
                  type="button"
                  className="ggb-mini"
                  disabled={st !== 'solved'}
                  onClick={() => onResetStage(s)}
                  aria-label={`پاک‌کردن حل‌شدن ${s.title}`}
                >
                  دوباره از اول
                </button>
              </div>
              {st === 'open' && s.reviewWhen && <p className="ggb-pathitem__tip">{s.reviewWhen}</p>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** یادداشت مشترک برای هر ایستگاه در چالش — موتور و رابط یکسان. */
export function stageTitleOf(challengeId: string): string | null {
  const s = LEARNING_PATH.find((x) => x.challengeId === challengeId)
  return s ? `ایستگاه ${toFaDigits(s.order)} — ${s.title}` : null
}

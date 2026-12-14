import type { Block, CommonMistake, Level, Topic, WorkedExample } from '../data/types'
import { LEVEL_HINT, LEVEL_LABEL } from '../data/types'
import { levelCounts } from '../data/curriculum'
import { RichText } from './RichText'
import { FigureView } from './Figure'
import { Badge } from './Surfaces'
import { toFaDigits } from './Num'

/* ───────────────────────── سطح محتوا ───────────────────────── */

const LEVEL_TONE: Record<Level, 'neutral' | 'info' | 'warn'> = {
  basic: 'neutral',
  mid: 'info',
  advanced: 'warn',
}

/** نشان سطح؛ در تیتر هر بخش و کنار هر خودآزمایی. */
export function LevelBadge({ level, prefix }: { level: Level; prefix?: string }) {
  return (
    <Badge tone={LEVEL_TONE[level]}>
      {prefix ? `${prefix}: ` : ''}
      {LEVEL_LABEL[level]}
    </Badge>
  )
}

/**
 * راهنمای سه سطح، بالای درس‌نامه.
 * عددهای هر سطح از خود داده می‌آید، نه نوشتهٔ ثابت.
 */
export function LevelGuide({ topic }: { topic: Topic }) {
  const counts = levelCounts(topic)
  return (
    <section className="levelguide" aria-labelledby="levelguide-title">
      <h3 id="levelguide-title" className="levelguide__title">
        این مبحث سه سطح دارد
      </h3>
      <div className="levelguide__grid">
        {(['basic', 'mid', 'advanced'] as Level[]).map((level) => (
          <div key={level} className={`levelguide__card levelguide__card--${level}`}>
            <div className="levelguide__head">
              <LevelBadge level={level} />
              <span className="text-xs text-muted">{toFaDigits(counts[level])} بخش</span>
            </div>
            <p className="levelguide__hint">{LEVEL_HINT[level]}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── بلوک‌های محتوا ───────────────────────── */

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'p':
            return (
              <p key={i} className="lesson__p">
                <RichText text={b.text} />
              </p>
            )
          case 'formula':
            return (
              <figure key={i} className="lesson__formula">
                <div className="math lesson__formula-body">
                  <RichText text={`$${b.tex}$`} />
                </div>
                {b.caption && (
                  <figcaption className="lesson__formula-caption">
                    <RichText text={b.caption} />
                  </figcaption>
                )}
              </figure>
            )
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul'
            return (
              <Tag key={i} className="lesson__list">
                {b.items.map((it, j) => (
                  <li key={j}>
                    <RichText text={it} />
                  </li>
                ))}
              </Tag>
            )
          }
          case 'note':
            return (
              <aside key={i} className={`lesson__note lesson__note--${b.tone}`} role="note">
                <p className="lesson__note-title">
                  <span aria-hidden="true">{b.tone === 'warn' ? '⚠' : b.tone === 'tip' ? '✦' : 'ℹ'}</span> {b.title}
                </p>
                <p className="lesson__note-text">
                  <RichText text={b.text} />
                </p>
              </aside>
            )
          case 'figure':
            return <FigureView key={i} figure={b.figure} />
          default:
            return null
        }
      })}
    </>
  )
}

/* ───────────────────────── نمونهٔ حل‌شده ───────────────────────── */

export function WorkedExampleCard({ example, index }: { example: WorkedExample; index: number }) {
  return (
    <article className="wexample">
      <header className="wexample__head">
        <Badge tone="brand">نمونهٔ حل‌شده {toFaDigits(index + 1)}</Badge>
        <h4 className="wexample__title">{example.title}</h4>
      </header>

      <p className="wexample__problem">
        <RichText text={example.problem} />
      </p>
      {example.figure && <FigureView figure={example.figure} />}

      <ol className="wexample__steps">
        {example.steps.map((s, i) => (
          <li key={i} className="wexample__step">
            <span className="wexample__step-n" aria-hidden="true">
              {toFaDigits(i + 1)}
            </span>
            <div>
              <p className="wexample__step-text">
                <RichText text={s.text} />
              </p>
              {s.why && (
                <p className="wexample__why">
                  <span className="wexample__why-tag">چرا؟</span> <RichText text={s.why} />
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <p className="wexample__answer">
        <span className="wexample__answer-tag">پاسخ</span>
        <RichText text={example.answer} />
      </p>
    </article>
  )
}

/* ───────────────────────── خطاهای رایج ───────────────────────── */

export function MistakeList({ mistakes }: { mistakes: CommonMistake[] }) {
  return (
    <ul className="mistakes">
      {mistakes.map((m, i) => (
        <li key={i} className="mistake">
          <div className="mistake__rows">
            <p className="mistake__row mistake__row--wrong">
              <span className="mistake__tag">✕ خطا</span>
              <span>
                <RichText text={m.wrong} />
              </span>
            </p>
            <p className="mistake__row mistake__row--right">
              <span className="mistake__tag">✓ درست</span>
              <span>
                <RichText text={m.right} />
              </span>
            </p>
          </div>
          <p className="mistake__why">
            <span className="mistake__why-tag">چرا؟</span> <RichText text={m.why} />
          </p>
        </li>
      ))}
    </ul>
  )
}

/* ───────────────────────── فهرست مبحث ───────────────────────── */

export function TopicMeta({ topic }: { topic: Topic }) {
  return (
    <div className="topic-meta">
      <div className="topic-meta__row">
        <Badge>مبحث {toFaDigits(topic.number)}</Badge>
        <Badge tone="info">≈ {toFaDigits(topic.minutes)} دقیقه</Badge>
        <Badge tone="ok">{toFaDigits(topic.sections.length)} بخش</Badge>
        <Badge tone="warn">{toFaDigits(topic.examples.length)} نمونه</Badge>
        <Badge>{toFaDigits(topic.checks.length)} چک</Badge>
      </div>
    </div>
  )
}

export function Goals({ goals }: { goals: string[] }) {
  return (
    <section className="goals" aria-labelledby="goals-title">
      <h3 id="goals-title" className="goals__title">
        بعد از این مبحث باید بتوانی…
      </h3>
      <ul className="goals__list">
        {goals.map((g, i) => (
          <li key={i}>
            <span className="goals__check" aria-hidden="true">
              ✓
            </span>
            <RichText text={g} />
          </li>
        ))}
      </ul>
    </section>
  )
}

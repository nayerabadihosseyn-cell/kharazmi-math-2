import { useEffect, useMemo, useRef, useState } from 'react'
import type { SelfCheckItem } from '../data/types'
import { toFaDigits } from './Num'
import { RichText } from './RichText'
import { FigureView } from './Figure'
import { tabIndexFor, useRadioGroupKeys } from './ChoiceGroup'
import { Badge } from './Surfaces'
import { LevelBadge } from './Lesson'
import { Button } from './Button'

/**
 * ───────────────────── چک خودآزمایی ─────────────────────
 * سه پرسش کوتاه در پایان هر مبحث. نتیجه فقط روی همین دستگاه در
 * localStorage ذخیره می‌شود (کلید: ryn:checks:v1) و به هیچ سروری نمی‌رود.
 * ──────────────────────────────────────────────────────────
 */

const KEY = 'ryn:checks:v1'

type Answers = Record<string, number>

function readAnswers(): Answers {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: Answers = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number') out[k] = v
    }
    return out
  } catch {
    return {}
  }
}

/** یک پرسش خودآزمایی — کامپوننت جدا تا هر گروه کلیدهای خودش را داشته باشد. */
function SelfCheckChoices({
  item,
  picked,
  isRevealed,
  onChoose,
}: {
  item: SelfCheckItem
  picked: number | undefined
  isRevealed: boolean
  onChoose: (index: number) => void
}) {
  const radio = useRadioGroupKeys(item.choices.length, isRevealed)
  return (
    <div className="selfcheck__choices" role="radiogroup" aria-label={item.question.replace(/\$[^$]*\$/g, '')}>
      {item.choices.map((c, ci) => {
        const state = !isRevealed
          ? picked === ci
            ? 'picked'
            : 'idle'
          : ci === item.correct
            ? 'correct'
            : picked === ci
              ? 'wrong'
              : 'idle'
        return (
          <button
            key={ci}
            ref={radio.setRef(ci)}
            type="button"
            role="radio"
            aria-checked={picked === ci}
            tabIndex={tabIndexFor(ci, picked ?? null)}
            disabled={isRevealed}
            className={`schoice schoice--${state}`}
            onClick={() => onChoose(ci)}
            onKeyDown={(e) => radio.onKeyDown(e, ci)}
          >
            <span className="schoice__key" aria-hidden="true">
              {['الف', 'ب', 'ج', 'د'][ci] ?? toFaDigits(ci + 1)}
            </span>
            <span className="schoice__text">
              <RichText text={c} />
            </span>
            {isRevealed && ci === item.correct && (
              <span className="schoice__mark" aria-hidden="true">
                ✓
              </span>
            )}
            {isRevealed && state === 'wrong' && (
              <span className="schoice__mark" aria-hidden="true">
                ✕
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function SelfCheck({ items, topicTitle }: { items: SelfCheckItem[]; topicTitle: string }) {
  const [answers, setAnswers] = useState<Answers>(readAnswers)
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [announce, setAnnounce] = useState('')
  const liveRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(answers))
    } catch {
      /* حافظه پر است — بی‌صدا رد شو */
    }
  }, [answers])

  useEffect(() => {
    if (announce && liveRef.current) liveRef.current.textContent = announce
  }, [announce])

  const answeredCount = items.filter((i) => answers[i.id] !== undefined).length
  const correctCount = items.filter((i) => answers[i.id] === i.correct).length
  const allAnswered = answeredCount === items.length

  const summary = useMemo(() => {
    if (!allAnswered) return null
    if (correctCount === items.length) return { tone: 'ok' as const, text: 'هر سه درست — می‌توانی به مبحث بعد بروی.' }
    if (correctCount === 0)
      return { tone: 'danger' as const, text: 'هیچ‌کدام درست نبود — درس‌نامه را یک بار دیگر بخوان.' }
    return { tone: 'warn' as const, text: 'بخشی را گرفته‌ای؛ توضیح پرسش‌های نادرست را ببین.' }
  }, [allAnswered, correctCount, items.length])

  function choose(item: SelfCheckItem, index: number) {
    if (revealed[item.id]) return
    setAnswers((a) => ({ ...a, [item.id]: index }))
    setRevealed((r) => ({ ...r, [item.id]: true }))
    setAnnounce(index === item.correct ? 'پاسخ درست بود' : 'پاسخ نادرست بود؛ توضیح نمایش داده شد')
  }

  function reset() {
    const next = { ...answers }
    for (const i of items) delete next[i.id]
    setAnswers(next)
    setRevealed({})
    setAnnounce('پرسش‌ها بازنشانی شدند')
  }

  return (
    <section className="selfcheck" aria-labelledby="selfcheck-title">
      <header className="selfcheck__head">
        <div>
          <h3 id="selfcheck-title" className="selfcheck__title">
            چک خودآزمایی — {topicTitle}
          </h3>
          <p className="text-sm text-muted selfcheck__hint">
            بدون نمره، فقط برای خودت. پاسخ درست پس از انتخاب نشان داده می‌شود. پرسش‌های علامت‌دار از سطح پایه سخت‌ترند —
            اگر یکی را نزدی، نگران نباش.
          </p>
        </div>
        <Badge tone={allAnswered ? (correctCount === items.length ? 'ok' : 'warn') : 'neutral'}>
          {toFaDigits(answeredCount)} از {toFaDigits(items.length)}
        </Badge>
      </header>

      <ol className="selfcheck__list">
        {items.map((item, qi) => {
          const picked = answers[item.id]
          const isRevealed = Boolean(revealed[item.id])
          const ok = picked === item.correct
          return (
            <li key={item.id} className="selfcheck__item">
              <p className="selfcheck__q">
                <span className="selfcheck__n" aria-hidden="true">
                  {toFaDigits(qi + 1)}
                </span>
                <RichText text={item.question} />
                {item.level && item.level !== 'basic' && (
                  <span className="selfcheck__level">
                    <LevelBadge level={item.level} prefix="سطح" />
                  </span>
                )}
              </p>
              {item.figure && <FigureView figure={item.figure} />}

              <SelfCheckChoices
                item={item}
                picked={picked}
                isRevealed={isRevealed}
                onChoose={(ci) => choose(item, ci)}
              />

              {isRevealed && (
                <p className={`selfcheck__explain ${ok ? 'selfcheck__explain--ok' : 'selfcheck__explain--bad'}`}>
                  <strong>{ok ? 'درست: ' : 'نادرست: '}</strong>
                  <RichText text={item.explain} />
                </p>
              )}
            </li>
          )
        })}
      </ol>

      {summary && (
        <p className={`selfcheck__summary selfcheck__summary--${summary.tone}`}>
          {toFaDigits(correctCount)} از {toFaDigits(items.length)} درست — {summary.text}
        </p>
      )}

      <div className="selfcheck__foot">
        <Button variant="ghost" size="sm" onClick={reset} disabled={answeredCount === 0}>
          شروع دوباره
        </Button>
      </div>

      <p ref={liveRef} className="sr-only" role="status" aria-live="polite" />
    </section>
  )
}

import type { ReactNode } from 'react'
import { Badge } from './Surfaces'
import { toFaDigits } from './Num'
import { RichText } from './RichText'
import { tabIndexFor, useRadioKeys } from './ChoiceGroup'
import { Button } from './Button'

/**
 * کارت سؤال، مشترک بین گالری طراحی و حالت‌های بازبینی.
 * مسیر واقعی تمرین و آزمون کارت خودش را دارد (`pchoice`) چون
 * برچسب خطا و فوکوس پس از پاسخ را هم نشان می‌دهد؛ این کارت
 * همان ساختار را برای بازبینی بصری و مستندسازی دارد.
 */
export type QuestionCardProps = {
  prompt: ReactNode
  choices?: string[]
  selected?: number | null
  onSelect?: (i: number) => void
  revealed?: boolean
  correctIndex?: number
  /** پاسخ تشریحی؛ در حالت بازبینی زیر گزینه‌ها نشان داده می‌شود. */
  solution?: string
  /** دلیل اختصاصی هر گزینهٔ نادرست، به ترتیب گزینه‌ها (خالی‌ها رد می‌شوند). */
  wrongNotes?: string[]
  meta?: { topic?: string; difficulty?: string; index?: { current: number; total: number } }
  footer?: ReactNode
}

export function QuestionCard({
  prompt,
  choices,
  selected = null,
  onSelect,
  revealed = false,
  correctIndex,
  solution,
  wrongNotes,
  meta,
  footer,
}: QuestionCardProps) {
  const radio = useRadioKeys(choices?.length ?? 0, revealed)
  return (
    <article className="qcard" data-tilt="">
      <header className="qcard__head">
        <div className="row">
          {meta?.index && (
            <Badge tone="brand">
              سؤال {toFaDigits(meta.index.current)} از {toFaDigits(meta.index.total)}
            </Badge>
          )}
          {meta?.topic && <Badge>{meta.topic}</Badge>}
          {meta?.difficulty && <Badge tone="warn">{meta.difficulty}</Badge>}
        </div>
      </header>

      <p className="qcard__prompt">{prompt}</p>

      {choices && (
        <div className="qcard__choices" role="radiogroup" aria-label="گزینه‌ها">
          {choices.map((c, i) => {
            const isSelected = selected === i
            const isCorrect = revealed && correctIndex === i
            const isWrong = revealed && isSelected && correctIndex !== i
            const klass = [
              'qchoice',
              isSelected ? 'qchoice--selected' : '',
              isCorrect ? 'qchoice--correct' : '',
              isWrong ? 'qchoice--wrong' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={i}
                ref={radio.setRef(i)}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={tabIndexFor(i, selected ?? null)}
                className={klass}
                disabled={revealed}
                onKeyDown={(e) => radio.onKeyDown(e, i)}
                onClick={() => onSelect?.(i)}
              >
                <span className="qchoice__key" aria-hidden="true">
                  {['الف', 'ب', 'ج', 'د'][i] ?? toFaDigits(i + 1)}
                </span>
                <span className="qchoice__text">{c}</span>
                {revealed && (isCorrect || isWrong) && (
                  <span className="qchoice__mark" aria-hidden="true">
                    {isCorrect ? '✓' : '✕'}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {footer && <footer className="qcard__foot">{footer}</footer>}

      {revealed && solution && (
        <div className="qcard__solution">
          <p className="qcard__solution-title">پاسخ تشریحی</p>
          <p className="text-sm">
            <RichText text={solution} />
          </p>
          {selected !== null && selected !== correctIndex && wrongNotes?.[selected] && (
            <p className="text-sm text-muted">
              چرا گزینهٔ تو غلط بود: <RichText text={wrongNotes[selected]} />
            </p>
          )}
        </div>
      )}
    </article>
  )
}

export function QuestionCardDemo() {
  return (
    <QuestionCard
      prompt="مجموعهٔ اعداد طبیعی یک‌رقمی زوج را با روش فهرست کدام است؟"
      choices={['{۲،۴،۶،۸}', '{۰،۲،۴،۶،۸}', '{۱،۳،۵،۷،۹}', '{۲،۴،۶،۸،۱۰}']}
      selected={0}
      meta={{ topic: 'معرفی مجموعه', difficulty: 'آسان', index: { current: 1, total: 5 } }}
      footer={<Button size="sm">ثبت پاسخ</Button>}
    />
  )
}

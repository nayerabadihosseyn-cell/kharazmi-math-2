import type { ReactNode } from 'react'
import { Badge } from './Surfaces'
import { toFaDigits } from './Num'
import { tabIndexFor, useRadioKeys } from './ChoiceGroup'
import { Button } from './Button'

/**
 * اسکلت کارت سؤال — بدون اتصال به داده یا منطق.
 * منطق آزمون در T-104 روی این اسکلت سوار می‌شود.
 */
export type QuestionCardProps = {
  prompt: ReactNode
  choices?: string[]
  selected?: number | null
  onSelect?: (i: number) => void
  revealed?: boolean
  correctIndex?: number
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
  meta,
  footer,
}: QuestionCardProps) {
  const radio = useRadioKeys(choices?.length ?? 0, revealed)
  return (
    <article className="qcard">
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

      {revealed && (
        <div className="qcard__solution">
          <p className="qcard__solution-title">پاسخ تشریحی</p>
          <p className="text-sm text-muted">منطق آزمون در تسک T-104 اینجا اتصال می‌یابد.</p>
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

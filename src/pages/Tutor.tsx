import { useState } from 'react'
import { Badge, Breadcrumb, Card, Empty } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { TextInput } from '../components/Field'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { TUTOR_TOPICS, replyTo } from '../lib/tutor'
import type { TutorReply } from '../lib/tutor'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * چت‌یار ریاضی.
 * صادقانه: در این نسخه «هوش مصنوعی» نیست. یک راهنمای قاعده‌محور
 * آفلاین است که اول سرنخ می‌دهد، بعد راه، و در آخر جواب.
 * وقتی تابع امن سمت سرور وصل شد، همین صفحه به آن وصل می‌شود.
 */

type Message = { id: string; role: 'user' | 'tutor'; text: string; steps: string[]; lesson?: string; matched?: boolean }

export function Tutor() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useStored<Message[]>(STORAGE.tutor, [])
  const [revealed, setRevealed] = useState(false)

  function send(text: string) {
    const q = text.trim()
    if (!q) return
    const reply: TutorReply = replyTo(q, false)
    setRevealed(false)
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: q, steps: [] },
      {
        id: `t-${Date.now() + 1}`,
        role: 'tutor',
        text: reply.text,
        steps: reply.steps,
        lesson: reply.lesson,
        matched: reply.matched,
      },
    ])
    setInput('')
  }

  function reveal() {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')
    if (!lastUser) return
    const reply = replyTo(lastUser.text, true)
    setRevealed(true)
    setMessages((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        role: 'tutor',
        text: reply.text,
        steps: reply.steps,
        lesson: reply.lesson,
        matched: reply.matched,
      },
    ])
  }

  function reset() {
    setMessages([])
    setRevealed(false)
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'یار راهنما' }]} />
      <div className="page-head">
        <div>
          <h1>یار راهنما</h1>
          <p>
            برای هر موضوع، اول یک سرنخ می‌گیری، بعد گام‌ها، و اگر خواستی جواب کامل. این نسخه قاعده‌محور است و آفلاین کار
            می‌کند: به مدل زبانی وصل نیست، پس هیچ پاسخ ساختگی به نام هوش مصنوعی نمی‌بینی.
          </p>
        </div>
        <div className="row">
          <Badge tone={STATUS_LABEL.local.tone} icon={STATUS_LABEL.local.icon}>
            {STATUS_LABEL.local.text}
          </Badge>
          <ButtonLink to="/assistant" variant="outline" size="sm">
            دستیار هوشمند
          </ButtonLink>
        </div>
      </div>

      <div className="lab-grid">
        <Card title="گفت‌وگو">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <TextInput
              label="سؤالت"
              placeholder="مثلاً: چرا √48 می‌شود 4√3؟"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" variant="primary" size="sm" disabled={!input.trim()}>
              بپرس
            </Button>
          </form>

          <div className="row" style={{ marginTop: 'var(--sp-3)' }}>
            <Button variant="outline" size="sm" onClick={reveal} disabled={revealed || !messages.length}>
              جواب کامل را نشان بده
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} disabled={!messages.length}>
              گفت‌وگوی تازه
            </Button>
          </div>

          <div className="tutor-log" aria-live="polite">
            {messages.length === 0 && (
              <Empty icon="💬" title="هنوز سؤالی نپرسیدی">
                یکی از موضوع‌های زیر را امتحان کن. هر گفت‌وگو روی همین دستگاه می‌ماند.
              </Empty>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`tutor-msg tutor-msg--${m.role}`}>
                <span className="tutor-msg__who">{m.role === 'user' ? 'تو' : 'یار راهنما'}</span>
                <p className="tutor-msg__text">
                  <RichText text={m.text} />
                </p>
                {m.steps.length > 0 && (
                  <ol className="tutor-msg__steps">
                    {m.steps.map((s, i) => (
                      <li key={i}>
                        <RichText text={s} />
                      </li>
                    ))}
                  </ol>
                )}
                {m.lesson && (
                  <ButtonLink to={m.lesson} variant="ghost" size="sm">
                    دیدن درس‌نامهٔ مرتبط
                  </ButtonLink>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title="موضوع‌هایی که می‌شناسم" subtitle={`${toFaDigits(TUTOR_TOPICS.length)} موضوع`}>
          <ul className="tutor-topics">
            {TUTOR_TOPICS.map((t) => (
              <li key={t.id}>
                <button type="button" className="chip" onClick={() => send(t.title)}>
                  {t.title}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            اگر موضوعی نبود، صادقانه می‌گویم نمی‌شناسم و به درس‌نامه می‌فرستم — به‌جای ساختن پاسخ.
          </p>
        </Card>
      </div>
    </div>
  )
}

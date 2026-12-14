import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { tutorReply, findTopicByText, type TutorMessage } from '../lib/tutor'
import { findTopic } from '../data/curriculum'
import { Banner, Card, PageHead, Status } from '../components/ui'
import { AI_ENABLED, AI_PROVIDER_LABEL } from '../lib/ai'

const starters = ['رادیکال ۷۲ را چطور ساده کنم؟', 'اتحاد مربع دوجمله‌ای را توضیح بده', 'شیب خط چیست؟', 'دستگاه معادلات را از کجا شروع کنم؟']

export default function Chat() {
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'm0',
      role: 'tutor',
      text: 'سلام 👋 من راهنمای ریاضی‌یار هستم. مبحث را بگو تا با سؤال و سرنخ کمک کنم خودت به جواب برسی. اگر جواب نهایی را بخواهی، اول روش را با هم مرور می‌کنیم.',
      kind: 'info',
    },
  ])
  const [input, setInput] = useState('')
  const [allowFinal, setAllowFinal] = useState(false)
  const [thinking, setThinking] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  const send = (text: string) => {
    const t = text.trim()
    if (!t) return
    const userMsg: TutorMessage = { id: `u-${Date.now()}`, role: 'user', text: t }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setThinking(true)
    window.setTimeout(() => {
      const reply = tutorReply(t, { allowFinal })
      setMessages((m) => [...m, reply])
      setThinking(false)
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }))
    }, 380)
  }

  const detected = findTopicByText(input)

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        title="چت‌یار ریاضی"
        desc="راهنما با سرنخ و توضیح مرحله‌ای — عمداً پاسخ نهایی را فوری نمی‌دهد."
        badge={<Status value="آزمایشی" title={AI_ENABLED ? 'مدل زبانی متصل است.' : 'بدون مدل زبانی: قاعده‌محور و محلی.'} />}
        actions={
          <Link to="/learn" className="btn btn-outline btn-sm">
            درس‌نامه‌ها
          </Link>
        }
      />

      <Banner kind="warn" title={AI_ENABLED ? `اتصال AI: ${AI_PROVIDER_LABEL}` : 'اتصال هوش مصنوعی فعال نیست'}>
        {AI_ENABLED
          ? 'پاسخ‌ها از سرویس امن سمت سرور می‌آید. با این حال ممکن است اشتباه باشد؛ پاسخ نهایی را با درس‌نامه و منبع معتبر بررسی کن.'
          : 'این چت‌یار با قواعد و دانش محلی پروژه کار می‌کند و پاسخ‌ها ساختگی نیستند، اما «هوش مصنوعی واقعی» هم نیستند. برای فعال‌سازی مدل زبانی، تابع امن سمت سرور را تنظیم کن (راهنما در README).'}
      </Banner>

      <div className="chat-shell">
        <div className="chat-list" ref={listRef} aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`msg ${m.role}`}>
              <span className="msg-avatar" aria-hidden="true">
                {m.role === 'user' ? '🙂' : '🦉'}
              </span>
              <div className={`msg-bubble ${m.kind ?? ''}`}>
                {m.text.split('\n').map((line, i) => (
                  <p key={i} style={{ margin: '0 0 6px' }}>
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="msg tutor">
              <span className="msg-avatar" aria-hidden="true">
                🦉
              </span>
              <div className="msg-bubble typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <div className="chat-compose">
          <div className="row" style={{ gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            {starters.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
          {detected && (
            <p className="small muted" style={{ margin: '0 0 6px' }}>
              مبحث شناسایی‌شده: <Link to={`/learn/${detected}`}>{findTopic(detected)?.title}</Link>
            </p>
          )}
          <form
            className="row"
            style={{ gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <input
              className="input"
              style={{ flex: 1 }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="سؤالت را بنویس…"
              aria-label="پیام به چت‌یار"
            />
            <button className="btn btn-primary" type="submit" disabled={!input.trim() || thinking}>
              ارسال
            </button>
          </form>
          <label className="row small" style={{ marginTop: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={allowFinal} onChange={(e) => setAllowFinal(e.target.checked)} />
            <span>پاسخ نهایی را هم نشان بده (توصیه نمی‌شود؛ اول خودت تلاش کن)</span>
          </label>
        </div>
      </div>

      <Card title="سیاست این بخش">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>پاسخ‌ها بر پایهٔ دانش محلی پروژه و منابع تأییدشده ساخته می‌شوند، نه حافظهٔ یک مدل.</li>
          <li>هیچ پاسخ ساختگی به‌عنوان خروجی هوش مصنوعی معرفی نمی‌شود.</li>
          <li>گفت‌وگوهای این صفحه ذخیره نمی‌شوند (در حالت نمایشی، فقط در حافظهٔ همین تب).</li>
        </ul>
      </Card>
    </div>
  )
}

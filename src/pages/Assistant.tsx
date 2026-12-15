import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Breadcrumb, Card } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Checkbox, Select, TextInput } from '../components/Field'
import { Reveal3D } from '../components/depth'
import { ask, CORPUS_STATS, INTENT_LABEL, searchCorpus, STARTERS } from '../lib/ai/brain'
import type { AssistantReply, ReplyKind, ScoreBar, SourceChip } from '../lib/ai/brain'
import { TRAINING_SIZE } from '../lib/ai/classifier'
import {
  buildLlmMessages,
  EMPTY_LLM,
  isLlmReady,
  LLM_PROVIDERS,
  llmChat,
  llmEngineLabel,
  llmErrorMessage,
  llmTest,
  providerById,
  sanitizeLlmConfig,
} from '../lib/ai/llm'
import type { LlmConfig, LlmMessage, LlmProviderId } from '../lib/ai/llm'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import { toFaDigits } from '../components/Num'
import './assistant.css'

/**
 * دستیار هوشمند — گفت‌وگو با هستهٔ AI آفلاین.
 *
 * صادقانه: جواب‌ها از خود سایت درمی‌آیند (BM25 روی پیکرهٔ واقعی)،
 * نیت با Naive Bayes حدس زده می‌شود و عبارت‌های حسابی با مفسر امن
 * حل می‌شوند. بدون سرور، بدون کلید، بدون بستهٔ تازه — و اگر چیزی
 * پیدا نشود، صریح می‌گوید.
 */

type AiMessage = {
  id: string
  role: 'user' | 'ai'
  text: string
  engine?: string
  intent?: ReplyKind
  sources?: SourceChip[]
  scores?: ScoreBar[]
  suggest?: string[]
}

function uid(): string {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function msgFromReply(r: AssistantReply): AiMessage {
  return {
    id: uid(),
    role: 'ai',
    text: r.text,
    engine: r.engine,
    intent: r.kind,
    sources: r.sources,
    scores: r.scores,
    suggest: r.suggest,
  }
}

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** پیام خوش‌آمد، یک بار از خود مغز ساخته می‌شود. */
const WELCOME: AiMessage = msgFromReply(ask('سلام'))

export function Assistant() {
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [messages, setMessages] = useStored<AiMessage[]>(STORAGE.assistant, [WELCOME])
  const [rawLlm, setRawLlm] = useStored<Record<string, unknown>>(STORAGE.llm, EMPTY_LLM)
  const llmCfg = sanitizeLlmConfig(rawLlm)
  const [draft, setDraft] = useState<LlmConfig>(() => sanitizeLlmConfig(rawLlm))
  const [testState, setTestState] = useState<{ busy: boolean; ok: boolean; msg: string } | null>(null)
  const session = useRef(0)
  const timer = useRef<number | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, thinking])

  function send(text: string) {
    const q = text.trim()
    if (!q || thinking) return
    setInput('')
    const prior = messages
    setMessages((prev) => [...prev, { id: uid(), role: 'user', text: q }])
    setThinking(true)
    void respond(q, prior)
  }

  /**
   * اگر مدل زبانی وصل باشد اول از او می‌پرسد (با زمینهٔ نزدیک‌ترین
   * قطعه‌های محتوای سایت از BM25)؛ وگرنه یا بعد از شکست اتصال،
   * جواب را از مغز محلی همین صفحه می‌گیرد — هرگز بدون پاسخ نمی‌ماند.
   */
  async function respond(q: string, prior: AiMessage[]) {
    const my = session.current
    if (isLlmReady(llmCfg)) {
      try {
        const hits = searchCorpus(q, 3)
        const history: LlmMessage[] = prior
          .slice(-10)
          .map((m): LlmMessage => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }))
        const answer = await llmChat(
          llmCfg,
          buildLlmMessages(
            [...history, { role: 'user', content: q }],
            hits.map((h) => ({ label: h.doc.title, text: h.doc.text })),
          ),
        )
        if (session.current !== my) return
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'ai',
            text: answer,
            engine: llmEngineLabel(llmCfg),
            sources: hits.map((h) => ({ label: h.doc.title, to: h.doc.to || '/bank' })),
          },
        ])
        setThinking(false)
        return
      } catch (err) {
        if (session.current !== my) return
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'ai',
            text: `اتصال مدل زبانی نشد (${llmErrorMessage(err)})؛ جواب را از مغز محلی می‌گیرم.`,
            engine: 'مغز محلی (جایگزین)',
          },
        ])
      }
    }
    const delay = prefersReduced() ? 0 : 340
    timer.current = window.setTimeout(() => {
      if (session.current !== my) return
      const reply = ask(q)
      setMessages((prev) => [...prev, msgFromReply(reply)])
      setThinking(false)
      timer.current = null
    }, delay)
  }

  async function testLlm() {
    setTestState({ busy: true, ok: false, msg: 'در حال آزمایش اتصال…' })
    try {
      const answer = await llmTest(draft)
      setTestState({ busy: false, ok: true, msg: `اتصال برقرار شد — مدل گفت: ${answer.slice(0, 60)}` })
    } catch (err) {
      setTestState({ busy: false, ok: false, msg: llmErrorMessage(err) })
    }
  }

  function saveLlm(e: FormEvent) {
    e.preventDefault()
    setRawLlm(draft)
    setTestState({ busy: false, ok: true, msg: 'ذخیره شد.' })
  }

  function reset() {
    session.current += 1
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    setThinking(false)
    setMessages([WELCOME])
  }

  const lastAi = [...messages].reverse().find((m) => m.role === 'ai')
  const chips = lastAi?.suggest && lastAi.suggest.length ? lastAi.suggest : STARTERS.slice(0, 4)

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'دستیار هوشمند' }]} />

      <div className="page-head">
        <div>
          <h1>دستیار هوشمند</h1>
          <p>
            بپرس تا در درس‌نامه‌ها، بانک سؤال و برچسب‌های خطای خود سایت دنبالت بگردم. پیش‌فرض، مغز آفلاین همین‌جاست:
            بدون سرور و بدون کلیدِ سایت. اگر بخواهی، کلید مدل زبانی خودت را وصل می‌کنی — فقط روی همین دستگاه می‌ماند و
            مستقیم به همان شرکت می‌رود. اگر چیزی پیدا نکنم، صریح می‌گویم — پاسخ ساختگی نمی‌سازم.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <div className="lab-grid">
        <Card
          title="گفت‌وگو"
          subtitle="پاسخ‌ها با الگوریتم واقعی ساخته می‌شوند؛ پشت هر پاسخ، موتورش را نوشته‌ام"
          actions={
            <Button variant="ghost" size="sm" onClick={reset} disabled={messages.length <= 1}>
              پاک کردن
            </Button>
          }
        >
          <div className="ai-log" ref={logRef} role="log" aria-live="polite" aria-label="گفت‌وگو با دستیار">
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="ai-msg ai-msg--user">
                  <p className="ai-text">{m.text}</p>
                </div>
              ) : (
                <div key={m.id} className="ai-msg ai-msg--ai">
                  <div className="ai-msg__meta">
                    <Badge tone="brand" icon="◆">
                      {m.intent ? INTENT_LABEL[m.intent] : 'دستیار'}
                    </Badge>
                    {m.engine && <span className="ai-msg__engine">{m.engine}</span>}
                  </div>
                  <p className="ai-text">{m.text}</p>
                  {m.scores && m.scores.length > 0 && (
                    <details className="ai-why">
                      <summary>چرا این پاسخ؟ (امتیاز بازیابی)</summary>
                      <div className="ai-scores" aria-hidden="true">
                        {m.scores.map((s) => (
                          <div key={s.label} className="ai-score">
                            <span className="ai-score__label">{s.label}</span>
                            <span className="ai-score__track">
                              <span className="ai-score__fill" style={{ width: `${Math.round(s.value * 100)}%` }} />
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                  {m.sources && m.sources.length > 0 && (
                    <div className="ai-sources">
                      {m.sources.map((s) => (
                        <Link key={s.to} to={s.to} className="ai-chip">
                          {s.label}
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.suggest && m.suggest.length > 0 && (
                    <div className="ai-suggest no-print">
                      {m.suggest.map((s) => (
                        <button key={s} type="button" className="ai-suggest__btn" onClick={() => send(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {thinking && (
              <div className="ai-msg ai-msg--ai ai-typing" aria-label="در حال تحلیل">
                <span className="ai-typing__dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                در حال تحلیل…
              </div>
            )}
          </div>

          <form
            className="ai-composer no-print"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <TextInput
              label="پیام تو"
              placeholder="مثلاً: اصل شمول را توضیح بده"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button type="submit" variant="primary" disabled={!input.trim() || thinking}>
              بفرست
            </Button>
          </form>

          <div className="ai-quick no-print" aria-label="پیشنهادها">
            {chips.map((s) => (
              <button key={s} type="button" className="ai-suggest__btn" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        </Card>

        <div className="stack">
          <Card
            title="اتصال مدل زبانی (اختیاری)"
            subtitle="کلید خودت، فقط روی دستگاه خودت — بدون سرور واسط"
            actions={
              isLlmReady(llmCfg) ? (
                <Badge tone="ok" icon="◆">{`متصل · ${llmCfg.model}`}</Badge>
              ) : llmCfg.enabled ? (
                <Badge tone="warn" icon="!">
                  کلید ندارد
                </Badge>
              ) : (
                <Badge tone="neutral" icon="○">
                  مغز محلی (پیش‌فرض)
                </Badge>
              )
            }
          >
            <form className="ai-llm no-print" onSubmit={saveLlm}>
              <Checkbox
                label="فعال — جواب‌ها را از مدل زبانی بگیر"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              />
              <Select
                label="ارائه‌دهنده"
                value={draft.provider}
                onChange={(e) => {
                  const p = providerById(e.target.value as LlmProviderId)
                  setDraft({ ...draft, provider: p.id, baseUrl: p.baseUrl, model: p.models[0] })
                  setTestState(null)
                }}
              >
                {LLM_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </Select>
              <TextInput
                label="مدل"
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
              />
              <TextInput
                label="آدرس سرور (baseUrl)"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
              />
              <TextInput
                label="کلید API"
                type="password"
                value={draft.apiKey}
                placeholder="کلید فقط همین‌جا و فقط روی دستگاه تو می‌ماند"
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
              />
              <p className="text-sm text-muted">
                {providerById(draft.provider).keyHint} —{' '}
                <a href={providerById(draft.provider).keyUrl} target="_blank" rel="noreferrer">
                  گرفتن کلید
                </a>
              </p>
              <div className="row">
                <Button type="submit" variant="primary" size="sm" disabled={!draft.enabled}>
                  ذخیره
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void testLlm()}
                  disabled={testState?.busy || !isLlmReady(draft)}
                >
                  آزمایش اتصال
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const cleared = { ...draft, apiKey: '', enabled: false }
                    setDraft(cleared)
                    setRawLlm(cleared)
                    setTestState(null)
                  }}
                >
                  حذف کلید
                </Button>
              </div>
              {testState && (
                <p className={testState.ok ? 'text-sm ai-llm__ok' : 'text-sm ai-llm__err'} role="status">
                  {testState.msg}
                </p>
              )}
              <p className="text-sm text-muted">
                بدون کلید، پیش‌فرض همیشه مغز آفلاین همین صفحه است؛ و اگر اتصال مدل زبانی شکست بخورد، پاسخ از مغز محلی
                می‌آید.
              </p>
            </form>
          </Card>

          <Reveal3D>
            <Card title="چطور کار می‌کند؟" subtitle="همهٔ الگوریتم‌ها همین‌جا و بدون بستهٔ تازه اجرا می‌شوند">
              <ul className="ai-howto">
                <li>
                  <strong>نرمال‌سازی فارسی</strong> — ي به ی، ك به ک، ارقام فارسی به لاتین، حذف نیم‌فاصلهٔ اضافه و
                  پسوندهایی مثل «ها» و «تر».
                </li>
                <li>
                  <strong>طبقه‌بند Naive Bayes</strong> — با {toFaDigits(TRAINING_SIZE)} جملهٔ نمونهٔ فارسی آموزش دیده و
                  نیت پیام (توضیح، تمرین، تشخیص خطا، مسیریابی، حساب، …) را با احتمال حدس می‌زند.
                </li>
                <li>
                  <strong>بازیابی BM25</strong> — روی {toFaDigits(CORPUS_STATS.total)} سند واقعی سایت:{' '}
                  {toFaDigits(CORPUS_STATS.lessons)} درس‌نامه، {toFaDigits(CORPUS_STATS.questions)} سؤال،{' '}
                  {toFaDigits(CORPUS_STATS.errors)} برچسب خطا و {toFaDigits(CORPUS_STATS.modules)} ماژول.
                </li>
                <li>
                  <strong>تشخیص برچسب خطا</strong> — پاسخ اشتباهت را با برچسب‌های واقعی درس‌نامه‌ها تطبیق می‌دهد و نشان
                  می‌دهد کجا لغزیده‌ای.
                </li>
                <li>
                  <strong>مفسر عبارت امن</strong> — عبارت‌های حسابی را بدون eval و بدون سرور حل می‌کند.
                </li>
                <li>
                  <strong>اتصال مدل زبانی (اختیاری)</strong> — کلید خودت را که وصل کنی، پاسخ‌های بلندتر از Groq یا
                  Gemini یا هر آدرس OpenAI-compatible می‌آید؛ بدون کلید و بدون اینترنت، همین مغز محلی کافی است.
                </li>
              </ul>
              <p className="text-sm text-muted ai-honesty">
                صداقت: پیش‌فرض، پاسخ از پیکرهٔ خود سایت ساخته می‌شود؛ اگر چیزی پیدا نکنم می‌گویم پیدا نکرده‌ام. اگر کلید
                مدل زبانی خودت را وصل کنی، درخواست مستقیم از مرورگر به همان شرکت می‌رود — کلید فقط روی دستگاه تو ذخیره
                است، نه در سرور سایت. و اگر اتصال نشد، باز هم مغز محلی پاسخ می‌دهد.
              </p>
              <div className="row">
                <ButtonLink to="/tutor" variant="outline" size="sm">
                  یار راهنما (سرنخ قدم‌به‌قدم)
                </ButtonLink>
                <ButtonLink to="/modules" variant="ghost" size="sm">
                  نقشهٔ سامانه
                </ButtonLink>
              </div>
            </Card>
          </Reveal3D>
        </div>
      </div>
    </div>
  )
}
